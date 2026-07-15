import { ConvexError, v } from "convex/values";
import { mutation, query, MutationCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { ehGestor, exigirUsuario, usuarioAtual } from "./autenticacao";

const MS_HORA = 3600 * 1000;

// Regra de resolução de responsável (PRD §7.2): pessoa ativa com o papel
// que tiver menos entregas ativas. Zero decisão humana.
export async function resolverResponsavel(
  ctx: MutationCtx,
  empresaId: Id<"empresas">,
  papel: string
) {
  const usuarios = await ctx.db
    .query("usuarios")
    .withIndex("por_empresa", (q) => q.eq("empresaId", empresaId))
    .collect();
  const candidatos = usuarios.filter((u) => u.papel === papel && u.ativo);
  if (candidatos.length === 0) {
    throw new ConvexError(`Nenhum usuário ativo com o papel "${papel}"`);
  }
  let escolhido = candidatos[0];
  let menorCarga = Infinity;
  for (const c of candidatos) {
    const ativas = await ctx.db
      .query("entregas")
      .withIndex("por_responsavel", (q) => q.eq("responsavelId", c._id))
      .collect();
    const carga = ativas.filter((e) => e.status !== "concluida").length;
    if (carga < menorCarga) {
      menorCarga = carga;
      escolhido = c;
    }
  }
  return escolhido;
}

// Cria a entrega de uma etapa e notifica o responsável. Usada pelo início
// de processo e pelo handoff — sempre dentro da mesma mutation (atômico).
export async function criarEntregaDaEtapa(
  ctx: MutationCtx,
  processoId: Id<"processos">,
  empresaId: Id<"empresas">,
  etapaTemplateId: Id<"etapasTemplate">,
  contexto: string
) {
  const etapa = await ctx.db.get(etapaTemplateId);
  if (!etapa) throw new ConvexError("Etapa não encontrada");
  const responsavel = await resolverResponsavel(ctx, empresaId, etapa.papelResponsavel);
  const entregaId = await ctx.db.insert("entregas", {
    processoId,
    etapaTemplateId,
    empresaId,
    responsavelId: responsavel._id,
    status: "aguardando",
    prazoEm: Date.now() + etapa.prazoHoras * MS_HORA,
    contexto,
  });
  await ctx.db.insert("notificacoes", {
    usuarioId: responsavel._id,
    entregaId,
    tipo: "handoff",
    canal: "inapp",
  });
  await ctx.db.insert("eventos", {
    processoId,
    entregaId,
    tipo: "handoff",
    dados: `Etapa "${etapa.nome}" atribuída a ${responsavel.nome} (papel: ${etapa.papelResponsavel})`,
  });
  return entregaId;
}

// GPS: o que está comigo agora, ordenado por prazo.
export const minhas = query({
  args: {},
  handler: async (ctx) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return null;
    const todas = await ctx.db
      .query("entregas")
      .withIndex("por_responsavel", (q) => q.eq("responsavelId", usuario._id))
      .collect();
    const ativas = todas
      .filter((e) => e.status !== "concluida")
      .sort((a, b) => a.prazoEm - b.prazoEm);

    const agora = Date.now();
    const fimHoje = new Date();
    fimHoje.setHours(23, 59, 59, 999);
    const fimSemana = agora + 7 * 24 * MS_HORA;

    const detalhadas = [];
    for (const e of ativas) {
      const etapa = await ctx.db.get(e.etapaTemplateId);
      const processo = await ctx.db.get(e.processoId);
      const cliente = processo ? await ctx.db.get(processo.clienteId) : null;
      detalhadas.push({
        ...e,
        etapaNome: etapa?.nome ?? "",
        objetivo: etapa?.objetivo ?? "",
        clienteNome: cliente?.nome ?? "",
      });
    }
    return {
      entregas: detalhadas,
      contadores: {
        hoje: ativas.filter((e) => e.prazoEm <= fimHoje.getTime() && e.prazoEm >= agora).length,
        semana: ativas.filter((e) => e.prazoEm <= fimSemana && e.prazoEm >= agora).length,
        atrasadas: ativas.filter((e) => e.prazoEm < agora).length,
      },
    };
  },
});

// Tela da Entrega: os 6 campos (PRD §2) + comentários.
export const detalhe = query({
  args: { entregaId: v.id("entregas") },
  handler: async (ctx, args) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return null;
    const entrega = await ctx.db.get(args.entregaId);
    if (!entrega) return null;
    const etapa = await ctx.db.get(entrega.etapaTemplateId);
    const processo = await ctx.db.get(entrega.processoId);
    const cliente = processo ? await ctx.db.get(processo.clienteId) : null;
    const fluxo = processo ? await ctx.db.get(processo.fluxoId) : null;
    const responsavel = await ctx.db.get(entrega.responsavelId);

    const totalEtapas = fluxo
      ? (
          await ctx.db
            .query("etapasTemplate")
            .withIndex("por_fluxo", (q) => q.eq("fluxoId", fluxo._id))
            .collect()
        ).length
      : 0;

    const comentariosBrutos = await ctx.db
      .query("comentarios")
      .withIndex("por_entrega", (q) => q.eq("entregaId", args.entregaId))
      .collect();
    const comentarios = [];
    for (const c of comentariosBrutos) {
      const autor = await ctx.db.get(c.autorId);
      comentarios.push({ ...c, autorNome: autor?.nome ?? "?" });
    }

    const arquivosBrutos = processo
      ? await ctx.db
          .query("arquivos")
          .withIndex("por_processo", (q) => q.eq("processoId", processo._id))
          .collect()
      : [];
    const arquivos = [];
    for (const a of arquivosBrutos) {
      arquivos.push({ _id: a._id, nome: a.nome, url: await ctx.storage.getUrl(a.storageId) });
    }

    // Conhecimento interno relacionado: aprendizados registrados nesta mesma
    // etapa do template em processos anteriores (PRD §2 — determinístico).
    const conhecimentos = (
      await ctx.db
        .query("conhecimentos")
        .withIndex("por_etapa", (q) => q.eq("etapaTemplateId", entrega.etapaTemplateId))
        .collect()
    )
      .filter((k) => k.empresaId === entrega.empresaId)
      .map((k) => ({ _id: k._id, titulo: k.titulo, conteudo: k.conteudo }));

    return {
      entrega,
      etapa,
      clienteNome: cliente?.nome ?? "",
      fluxoNome: fluxo?.nome ?? "",
      etapaOrdem: etapa?.ordem ?? 0,
      totalEtapas,
      responsavelNome: responsavel?.nome ?? "",
      comentarios,
      arquivos,
      conhecimentos,
    };
  },
});

// Abrir uma entrega aguardando marca início da execução (evento auditado).
export const abrir = mutation({
  args: { entregaId: v.id("entregas") },
  handler: async (ctx, args) => {
    const usuario = await exigirUsuario(ctx);
    const entrega = await ctx.db.get(args.entregaId);
    if (!entrega || entrega.status !== "aguardando") return;
    if (entrega.responsavelId !== usuario._id) return;
    await ctx.db.patch(args.entregaId, {
      status: "em_execucao",
      iniciadaEm: Date.now(),
    });
    await ctx.db.insert("eventos", {
      processoId: entrega.processoId,
      entregaId: args.entregaId,
      tipo: "iniciado",
      autorId: usuario._id,
      dados: "Execução iniciada",
    });
  },
});

// Comentário livre ou Decisão (PRD §2, três níveis de registro). A decisão
// registra o porquê de uma escolha — destacada na tela e na auditoria.
export const comentar = mutation({
  args: {
    entregaId: v.id("entregas"),
    texto: v.string(),
    tipo: v.optional(v.string()), // comentario (padrão) | decisao
  },
  handler: async (ctx, args) => {
    const usuario = await exigirUsuario(ctx);
    if (!args.texto.trim()) throw new ConvexError("Comentário vazio");
    const entrega = await ctx.db.get(args.entregaId);
    if (!entrega) throw new ConvexError("Entrega não encontrada");
    const ehDecisao = args.tipo === "decisao";
    await ctx.db.insert("comentarios", {
      entregaId: args.entregaId,
      autorId: usuario._id,
      texto: args.texto.trim(),
      tipo: ehDecisao ? "decisao" : "comentario",
    });
    await ctx.db.insert("eventos", {
      processoId: entrega.processoId,
      entregaId: args.entregaId,
      tipo: ehDecisao ? "decisao" : "comentario",
      autorId: usuario._id,
      dados: ehDecisao ? `Decisão registrada: ${args.texto.trim()}` : args.texto.trim(),
    });
  },
});

// O coração do produto: conclusão + handoff automático em UMA mutation
// atômica (PRD §8.4). Ou acontece tudo, ou nada.
export const concluir = mutation({
  args: {
    entregaId: v.id("entregas"),
    oQueFiz: v.string(),
    problemas: v.string(),
    recomendacoes: v.string(),
    camposConfirmados: v.array(v.string()),
    // Conhecimento (PRD §2): aprendizado opcional que sobrevive ao projeto.
    // Nunca bloqueia a conclusão.
    aprendizado: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const usuario = await exigirUsuario(ctx);
    const entrega = await ctx.db.get(args.entregaId);
    if (!entrega) throw new ConvexError("Entrega não encontrada");
    if (entrega.status === "concluida") {
      throw new ConvexError("Entrega já concluída — edição proibida (auditoria imutável)");
    }
    // Responsável conclui; gestor/admin pode intervir (fica registrado na auditoria)
    if (entrega.responsavelId !== usuario._id && !ehGestor(usuario)) {
      throw new ConvexError("Apenas o responsável pode concluir esta entrega");
    }
    const etapa = await ctx.db.get(entrega.etapaTemplateId);
    const processo = await ctx.db.get(entrega.processoId);
    if (!etapa || !processo) throw new ConvexError("Processo inconsistente");

    // Bloqueio 1: campos obrigatórios (PRD §8.3)
    const faltando = etapa.camposObrigatorios.filter(
      (c) => !args.camposConfirmados.includes(c)
    );
    if (faltando.length > 0) {
      throw new ConvexError(`Pendente antes de concluir: ${faltando.join(" · ")}`);
    }
    // Bloqueio 2: as 3 respostas de contexto
    if (!args.oQueFiz.trim() || !args.problemas.trim() || !args.recomendacoes.trim()) {
      throw new ConvexError("Responda as 3 perguntas de contexto para concluir");
    }

    const autor = usuario;
    const agora = Date.now();

    await ctx.db.patch(args.entregaId, {
      status: "concluida",
      concluidaEm: agora,
      respostasConclusao: {
        oQueFiz: args.oQueFiz.trim(),
        problemas: args.problemas.trim(),
        recomendacoes: args.recomendacoes.trim(),
      },
    });
    await ctx.db.insert("eventos", {
      processoId: processo._id,
      entregaId: args.entregaId,
      tipo: "concluido",
      autorId: usuario._id,
      dados: `Etapa "${etapa.nome}" concluída por ${autor.nome}`,
    });

    // Aprendizado vira Conhecimento vinculado à etapa do template — volta
    // automaticamente quando a mesma etapa rodar em outro processo.
    const aprendizado = args.aprendizado?.trim();
    if (aprendizado) {
      const fluxo = await ctx.db.get(etapa.fluxoId);
      const primeiraLinha = aprendizado.split("\n")[0];
      await ctx.db.insert("conhecimentos", {
        empresaId: entrega.empresaId,
        titulo: primeiraLinha.length > 80 ? `${primeiraLinha.slice(0, 77)}…` : primeiraLinha,
        conteudo: aprendizado,
        categoria: fluxo?.nome ?? "Geral",
        etapaTemplateId: etapa._id,
        autorId: usuario._id,
      });
      await ctx.db.insert("eventos", {
        processoId: processo._id,
        entregaId: args.entregaId,
        tipo: "conhecimento",
        autorId: usuario._id,
        dados: `Conhecimento registrado na etapa "${etapa.nome}"`,
      });
    }

    // Handoff: contexto herdado automaticamente (PRD §2)
    const proxima = await ctx.db
      .query("etapasTemplate")
      .withIndex("por_fluxo", (q) =>
        q.eq("fluxoId", etapa.fluxoId).eq("ordem", etapa.ordem + 1)
      )
      .unique();

    if (proxima) {
      const contexto =
        `De ${autor.nome} (etapa "${etapa.nome}"):\n\n` +
        `O que foi feito: ${args.oQueFiz.trim()}\n` +
        `Problemas: ${args.problemas.trim()}\n` +
        `Recomendações: ${args.recomendacoes.trim()}`;
      await criarEntregaDaEtapa(ctx, processo._id, entrega.empresaId, proxima._id, contexto);
      await ctx.db.patch(processo._id, { etapaAtualOrdem: proxima.ordem });
    } else {
      await ctx.db.patch(processo._id, { status: "concluido", concluidoEm: agora });
      const cliente = await ctx.db.get(processo.clienteId);
      await ctx.db.insert("eventos", {
        processoId: processo._id,
        tipo: "concluido",
        autorId: usuario._id,
        dados: `Processo finalizado — cliente ${cliente?.nome ?? "?"}`,
      });
    }
  },
});
