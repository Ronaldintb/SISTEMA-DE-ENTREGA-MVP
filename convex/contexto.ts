import { ConvexError, v } from "convex/values";
import { internalQuery, query, QueryCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { ehGestor, usuarioAtual } from "./autenticacao";
import { infoPrazo } from "../lib/prazo";
import { rotuloPapel } from "../lib/papeis";

// ─── Motor de Contexto (ADR-001 §3) ─────────────────────────────────────────
// Camada determinística entre o Motor Operacional e a interface. O contexto
// operacional é produzido UMA única vez aqui e consumido por qualquer canal:
// Workspace Hermes, telas, chat e IA — renderizações diferentes do mesmo
// objeto. Nada nesta camada escreve no banco.
//
// Consciência Operacional: as `percepcoes` são calculadas na hora a partir do
// estado e NUNCA persistidas. Só viram Insight quando um gestor decide — pela
// interface, via mutation existente (insights.registrar). O Hermes (IA) nunca
// gera ações, botões ou navegação; tudo que é acionável nasce aqui.

const escopoValidator = v.union(
  v.literal("pessoal"),
  v.literal("entrega"),
  v.literal("projetos"),
  v.literal("metodos"),
  v.literal("empresa")
);
export type Escopo = "pessoal" | "entrega" | "projetos" | "metodos" | "empresa";

type Percepcao = { texto: string; origem: string; cor: "amarelo" | "vermelho" };
type Movimento = { titulo: string; descricao: string; acao?: string; href?: string };
type Contexto = {
  escopo: Escopo;
  titulo: string;
  linhas: string[];
  percepcoes: Percepcao[];
  movimento: Movimento | null;
};

// Fonte única de verdade do contexto: uma query, um escopo por rota.
export const atual = query({
  args: { escopo: escopoValidator, entregaId: v.optional(v.id("entregas")) },
  handler: async (ctx, args): Promise<Contexto | null> => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return null;
    if ((args.escopo === "metodos" || args.escopo === "empresa") && !ehGestor(usuario)) {
      return null;
    }
    return await construir(ctx, usuario, args.escopo as Escopo, args.entregaId);
  },
});

// O mesmo contexto, serializado para os Especialistas Hermes (IA). A IA nunca
// consulta o banco diretamente — só enxerga o que o Motor de Contexto produz.
export const paraIA = internalQuery({
  args: { escopo: escopoValidator, entregaId: v.optional(v.id("entregas")) },
  handler: async (ctx, args): Promise<string> => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) throw new ConvexError("Não autenticado.");
    if ((args.escopo === "metodos" || args.escopo === "empresa") && !ehGestor(usuario)) {
      throw new ConvexError("Visão disponível apenas para gestores.");
    }
    const c = await construir(ctx, usuario, args.escopo as Escopo, args.entregaId);
    if (!c) throw new ConvexError("Contexto não encontrado.");

    const partes = [
      `QUEM PERGUNTA: ${usuario.nome} (papel: ${usuario.papel})`,
      `ONDE ESTÁ: ${c.titulo}`,
      `CONTEXTO ATUAL:\n${c.linhas.join("\n")}`,
      c.percepcoes.length > 0
        ? `PERCEPÇÕES DO SISTEMA (calculadas agora, não persistidas):\n${c.percepcoes
            .map((p) => `- [${p.cor}] ${p.texto}`)
            .join("\n")}`
        : "",
      c.movimento
        ? `PRÓXIMO MOVIMENTO SUGERIDO PELO SISTEMA: ${c.movimento.titulo} — ${c.movimento.descricao}`
        : "",
      args.escopo === "entrega" && args.entregaId
        ? await detalheEntregaParaIA(ctx, usuario, args.entregaId)
        : await identidadeDosMetodos(ctx, usuario),
    ];
    return partes.filter(Boolean).join("\n\n");
  },
});

async function construir(
  ctx: QueryCtx,
  usuario: Doc<"usuarios">,
  escopo: Escopo,
  entregaId?: Id<"entregas">
): Promise<Contexto | null> {
  switch (escopo) {
    case "pessoal":
      return await pessoal(ctx, usuario);
    case "entrega":
      return entregaId ? await entrega(ctx, usuario, entregaId) : null;
    case "projetos":
      return await projetos(ctx, usuario);
    case "metodos":
      return await metodos(ctx, usuario);
    case "empresa":
      return await empresa(ctx, usuario);
  }
}

// ─── Escopo Pessoal (rota /) — o dia de quem executa ───────────────────────

async function pessoal(ctx: QueryCtx, usuario: Doc<"usuarios">): Promise<Contexto> {
  const todas = await ctx.db
    .query("entregas")
    .withIndex("por_responsavel", (q) => q.eq("responsavelId", usuario._id))
    .collect();
  const ativas = todas.filter((e) => e.status !== "concluida").sort((a, b) => a.prazoEm - b.prazoEm);

  const agora = Date.now();
  const fimHoje = new Date();
  fimHoje.setHours(23, 59, 59, 999);
  const atrasadas = ativas.filter((e) => e.prazoEm < agora);
  const paraHoje = ativas.filter((e) => e.prazoEm >= agora && e.prazoEm <= fimHoje.getTime());

  const linhas: string[] = [];
  const percepcoes: Percepcao[] = [];
  let movimento: Movimento | null = null;

  if (ativas.length > 0) {
    linhas.push(
      `${ativas.length} entrega${ativas.length > 1 ? "s" : ""} com você · ${paraHoje.length} para hoje · ${atrasadas.length} atrasada${atrasadas.length !== 1 ? "s" : ""}`
    );
    const prox = ativas[0];
    const nomes = await nomesDaEntrega(ctx, prox);
    linhas.push(`Próxima: "${nomes.etapa}" (${nomes.cliente}) — ${infoPrazo(prox.prazoEm).texto.toLowerCase()}`);
    movimento = {
      titulo: `Abrir "${nomes.etapa}"`,
      descricao: `${nomes.cliente} · ${infoPrazo(prox.prazoEm).texto.toLowerCase()}`,
      acao: "ABRIR ENTREGA",
      href: `/entrega/${prox._id}`,
    };

    for (const e of atrasadas.slice(0, 3)) {
      const n = await nomesDaEntrega(ctx, e);
      percepcoes.push({
        texto: `"${n.etapa}" (${n.cliente}) — ${infoPrazo(e.prazoEm).texto.toLowerCase()}`,
        origem: `entrega "${n.etapa}", cliente ${n.cliente}`,
        cor: "vermelho",
      });
    }
    const vencendo = ativas.filter(
      (e) => e.prazoEm >= agora && e.prazoEm - agora <= 24 * 3600 * 1000
    );
    for (const e of vencendo.slice(0, 2)) {
      const n = await nomesDaEntrega(ctx, e);
      percepcoes.push({
        texto: `"${n.etapa}" (${n.cliente}) vence em menos de 24h`,
        origem: `entrega "${n.etapa}", cliente ${n.cliente}`,
        cor: "amarelo",
      });
    }
  } else {
    linhas.push("Nenhuma entrega com você agora.");
    movimento = await movimentoDoGestor(ctx, usuario);
    if (!movimento) {
      linhas.push("Quando uma etapa for entregue para você, ela aparece aqui na hora.");
    }
  }

  return {
    escopo: "pessoal",
    titulo: `Seu dia, ${usuario.nome.split(" ")[0]}`,
    linhas,
    percepcoes,
    movimento,
  };
}

// A cadeia de montagem da operação (Princípio da Continuidade, PRD §3.9):
// método → primeira etapa → equipe → primeiro projeto. Depois o GPS assume.
async function movimentoDoGestor(
  ctx: QueryCtx,
  usuario: Doc<"usuarios">
): Promise<Movimento | null> {
  if (!ehGestor(usuario)) return null;

  const fluxos = await ctx.db
    .query("fluxos")
    .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
    .collect();
  const ativos = fluxos.filter((f) => f.ativo);
  if (ativos.length === 0) {
    return {
      titulo: "Coloque sua operação para funcionar.",
      descricao:
        "Você conta como sua empresa trabalha, o sistema assume a condução. Menos de 5 minutos.",
      acao: "COMEÇAR",
      href: "/comecar",
    };
  }

  let temEtapas = false;
  for (const f of ativos) {
    const primeira = await ctx.db
      .query("etapasTemplate")
      .withIndex("por_fluxo", (q) => q.eq("fluxoId", f._id))
      .first();
    if (primeira) {
      temEtapas = true;
      break;
    }
  }
  if (!temEtapas) {
    return {
      titulo: "Defina a primeira etapa do seu método.",
      descricao: "Isso leva aproximadamente 2 minutos: a linha de chegada, o caminho e quem executa.",
      acao: "ADICIONAR PRIMEIRA ETAPA",
      href: "/fluxos",
    };
  }

  const clientes = await ctx.db
    .query("clientes")
    .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
    .collect();
  if (clientes.length === 0) {
    const equipe = await ctx.db
      .query("usuarios")
      .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
      .collect();
    if (equipe.length === 1) {
      return {
        titulo: "Convide sua equipe.",
        descricao:
          "Compartilhe o código da empresa — cada pessoa entra sozinha e já recebe as entregas do próprio papel.",
        acao: "CONVIDAR EQUIPE",
        href: "/pessoas",
      };
    }
    return {
      titulo: "Crie seu primeiro projeto.",
      descricao:
        "A partir daí o sistema conduz sozinho: cria a primeira entrega, escolhe o responsável e calcula o prazo.",
      acao: "INICIAR PRIMEIRO PROJETO",
      href: "/clientes",
    };
  }
  return null;
}

// ─── Escopo Entrega (rota /entrega/[id]) ────────────────────────────────────

async function entrega(
  ctx: QueryCtx,
  usuario: Doc<"usuarios">,
  entregaId: Id<"entregas">
): Promise<Contexto | null> {
  const e = await ctx.db.get(entregaId);
  if (!e || e.empresaId !== usuario.empresaId) return null;

  const etapa = await ctx.db.get(e.etapaTemplateId);
  const processo = await ctx.db.get(e.processoId);
  const fluxo = processo ? await ctx.db.get(processo.fluxoId) : null;
  const cliente = processo ? await ctx.db.get(processo.clienteId) : null;
  const responsavel = await ctx.db.get(e.responsavelId);

  const etapas = fluxo
    ? await ctx.db
        .query("etapasTemplate")
        .withIndex("por_fluxo", (q) => q.eq("fluxoId", fluxo._id))
        .collect()
    : [];
  const proxima = etapa ? etapas.find((x) => x.ordem === etapa.ordem + 1) : undefined;

  const ultimoEvento = processo
    ? await ctx.db
        .query("eventos")
        .withIndex("por_processo", (q) => q.eq("processoId", processo._id))
        .order("desc")
        .first()
    : null;
  const autorUltimo = ultimoEvento?.autorId ? await ctx.db.get(ultimoEvento.autorId) : null;

  const concluida = e.status === "concluida";
  const prazo = infoPrazo(e.prazoEm);

  const linhas = [
    `${cliente?.nome ?? "?"} · ${fluxo?.nome ?? "?"} v${fluxo?.versao ?? 1} — etapa ${etapa?.ordem ?? "?"}/${etapas.length} ("${etapa?.nome ?? "?"}"), com ${responsavel?.nome ?? "?"}`,
    concluida ? "Concluída ✓" : `${prazo.emoji} ${prazo.texto}`,
    proxima
      ? `Próxima etapa: "${proxima.nome}" (${rotuloPapel(proxima.papelResponsavel)})`
      : "Esta é a última etapa do método.",
  ];
  if (ultimoEvento) {
    linhas.push(`Última alteração: ${ultimoEvento.dados} — ${autorUltimo?.nome ?? "sistema"}`);
  }

  const percepcoes: Percepcao[] = [];
  const origem = `entrega "${etapa?.nome ?? "?"}", cliente ${cliente?.nome ?? "?"}`;
  if (!concluida && prazo.cor === "vermelho") {
    percepcoes.push({ texto: `Esta entrega está ${prazo.texto.toLowerCase()}`, origem, cor: "vermelho" });
  } else if (!concluida && prazo.cor === "amarelo") {
    percepcoes.push({ texto: `Esta entrega ${prazo.texto.toLowerCase()}`, origem, cor: "amarelo" });
  }

  let movimento: Movimento | null = null;
  if (concluida) {
    const seguinte = (
      await ctx.db
        .query("entregas")
        .withIndex("por_processo", (q) => q.eq("processoId", e.processoId))
        .collect()
    ).find((x) => x.status !== "concluida");
    movimento = seguinte
      ? {
          titulo: "Acompanhe a próxima etapa.",
          descricao: "O handoff já aconteceu — a entrega seguinte está em andamento.",
          acao: "ABRIR PRÓXIMA ETAPA",
          href: `/entrega/${seguinte._id}`,
        }
      : {
          titulo: "Processo concluído.",
          descricao: "Veja a história completa do projeto.",
          acao: "VER PROJETO",
          href: "/clientes",
        };
  } else if (usuario._id === e.responsavelId || ehGestor(usuario)) {
    movimento = {
      titulo: "Concluir esta entrega.",
      descricao:
        "Valide o resultado esperado e use o botão Concluir da tela — o handoff para a próxima pessoa é automático.",
    };
  } else {
    movimento = {
      titulo: `Aguardando ${responsavel?.nome ?? "o responsável"}.`,
      descricao: "A entrega está com outra pessoa; você pode registrar observações nesta tela.",
    };
  }

  return {
    escopo: "entrega",
    titulo: `Entrega "${etapa?.nome ?? "?"}"`,
    linhas,
    percepcoes,
    movimento,
  };
}

// ─── Escopo Projetos (rota /clientes) ───────────────────────────────────────

async function projetos(ctx: QueryCtx, usuario: Doc<"usuarios">): Promise<Contexto> {
  const procs = await ctx.db
    .query("processos")
    .withIndex("por_status", (q) => q.eq("empresaId", usuario.empresaId).eq("status", "em_andamento"))
    .collect();

  const agora = Date.now();
  const detalhados: { clienteNome: string; etapaNome: string; prazoEm: number; entregaId: Id<"entregas"> }[] = [];
  for (const p of procs) {
    const ativa = (
      await ctx.db
        .query("entregas")
        .withIndex("por_processo", (q) => q.eq("processoId", p._id))
        .collect()
    ).find((e) => e.status !== "concluida");
    if (!ativa) continue;
    const cliente = await ctx.db.get(p.clienteId);
    const etapa = await ctx.db.get(ativa.etapaTemplateId);
    detalhados.push({
      clienteNome: cliente?.nome ?? "?",
      etapaNome: etapa?.nome ?? "?",
      prazoEm: ativa.prazoEm,
      entregaId: ativa._id,
    });
  }

  const atrasados = detalhados.filter((d) => d.prazoEm < agora).sort((a, b) => a.prazoEm - b.prazoEm);
  const emAtencao = detalhados.filter((d) => d.prazoEm >= agora && d.prazoEm - agora <= 24 * 3600 * 1000);
  const saudaveis = detalhados.length - atrasados.length - emAtencao.length;

  const linhas =
    detalhados.length === 0
      ? ["Nenhum projeto em andamento."]
      : [
          `${detalhados.length} projeto${detalhados.length > 1 ? "s" : ""} em andamento · ${saudaveis} saudáve${saudaveis === 1 ? "l" : "is"} · ${emAtencao.length} em atenção · ${atrasados.length} atrasado${atrasados.length !== 1 ? "s" : ""}`,
        ];

  const percepcoes: Percepcao[] = [];
  for (const d of atrasados.slice(0, 3)) {
    percepcoes.push({
      texto: `${d.clienteNome}: "${d.etapaNome}" — ${infoPrazo(d.prazoEm).texto.toLowerCase()}`,
      origem: `projeto ${d.clienteNome}, etapa ${d.etapaNome}`,
      cor: "vermelho",
    });
  }
  for (const d of emAtencao.slice(0, 2)) {
    percepcoes.push({
      texto: `${d.clienteNome}: "${d.etapaNome}" vence em menos de 24h`,
      origem: `projeto ${d.clienteNome}, etapa ${d.etapaNome}`,
      cor: "amarelo",
    });
  }

  let movimento: Movimento | null = null;
  if (atrasados.length > 0) {
    movimento = {
      titulo: `Destravar ${atrasados[0].clienteNome}.`,
      descricao: `"${atrasados[0].etapaNome}" — ${infoPrazo(atrasados[0].prazoEm).texto.toLowerCase()}.`,
      acao: "ABRIR ENTREGA",
      href: `/entrega/${atrasados[0].entregaId}`,
    };
  } else if (detalhados.length === 0) {
    movimento = {
      titulo: "Inicie o primeiro projeto.",
      descricao: "Dê um nome ao cliente no formulário desta tela — o método assume a condução.",
    };
  }

  return { escopo: "projetos", titulo: "Projetos em andamento", linhas, percepcoes, movimento };
}

// ─── Escopo Métodos (rota /fluxos) — gestor ─────────────────────────────────

async function metodos(ctx: QueryCtx, usuario: Doc<"usuarios">): Promise<Contexto> {
  const fluxos = await ctx.db
    .query("fluxos")
    .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
    .collect();
  const ativos = fluxos.filter((f) => f.ativo);

  const pendentes = await ctx.db
    .query("sugestoes")
    .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId).eq("status", "pendente"))
    .collect();
  const conhecimentos = await ctx.db
    .query("conhecimentos")
    .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
    .collect();

  const semEtapas: string[] = [];
  for (const f of ativos) {
    const primeira = await ctx.db
      .query("etapasTemplate")
      .withIndex("por_fluxo", (q) => q.eq("fluxoId", f._id))
      .first();
    if (!primeira) semEtapas.push(f.nome);
  }

  const linhas = [
    `${ativos.length} método${ativos.length !== 1 ? "s" : ""} ativo${ativos.length !== 1 ? "s" : ""} · ${pendentes.length} sugestão${pendentes.length !== 1 ? "ões" : ""} pendente${pendentes.length !== 1 ? "s" : ""} · ${conhecimentos.length} conhecimento${conhecimentos.length !== 1 ? "s" : ""}`,
  ];

  const percepcoes: Percepcao[] = [];
  for (const nome of semEtapas.slice(0, 3)) {
    percepcoes.push({
      texto: `O método "${nome}" ainda não tem etapas — nenhum projeto pode usá-lo.`,
      origem: `método ${nome}`,
      cor: "amarelo",
    });
  }
  if (pendentes.length > 0) {
    percepcoes.push({
      texto: `${pendentes.length} sugestão${pendentes.length > 1 ? "ões" : ""} de melhoria aguardando sua decisão.`,
      origem: "sugestões pendentes dos métodos",
      cor: "amarelo",
    });
  }

  let movimento: Movimento | null = null;
  if (semEtapas.length > 0) {
    movimento = {
      titulo: `Defina a primeira etapa de "${semEtapas[0]}".`,
      descricao: "Leva uns 2 minutos — o editor está nesta tela.",
    };
  } else if (pendentes.length > 0) {
    movimento = {
      titulo: "Resolva as sugestões pendentes.",
      descricao: "Aprovar gera nova versão do método — todo projeto novo já nasce melhor.",
    };
  }

  return { escopo: "metodos", titulo: "Como a empresa trabalha", linhas, percepcoes, movimento };
}

// ─── Escopo Empresa (rota /indicadores) — gestor ────────────────────────────

async function empresa(ctx: QueryCtx, usuario: Doc<"usuarios">): Promise<Contexto> {
  const agora = Date.now();
  const entregas = await ctx.db
    .query("entregas")
    .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
    .collect();
  const ativas = entregas.filter((e) => e.status !== "concluida");
  const atrasadas = ativas.filter((e) => e.prazoEm < agora).sort((a, b) => a.prazoEm - b.prazoEm);
  const concluidasSemana = entregas.filter(
    (e) => e.status === "concluida" && (e.concluidaEm ?? 0) >= agora - 7 * 24 * 3600 * 1000
  ).length;

  const pendentes = await ctx.db
    .query("sugestoes")
    .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId).eq("status", "pendente"))
    .collect();
  const conhecimentos = await ctx.db
    .query("conhecimentos")
    .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
    .collect();
  const insights = await ctx.db
    .query("insights")
    .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
    .collect();
  const implementados = insights.filter((i) => i.implementado).length;

  const projetosAtrasados = new Set(atrasadas.map((e) => e.processoId.toString())).size;

  const linhas = [
    atrasadas.length === 0
      ? "Operação saudável — nenhuma entrega atrasada."
      : `${atrasadas.length} entrega${atrasadas.length > 1 ? "s" : ""} atrasada${atrasadas.length > 1 ? "s" : ""} em ${projetosAtrasados} projeto${projetosAtrasados > 1 ? "s" : ""} — a operação precisa de atenção.`,
    `${concluidasSemana} entrega${concluidasSemana !== 1 ? "s" : ""} concluída${concluidasSemana !== 1 ? "s" : ""} nos últimos 7 dias`,
    `Evolução: ${pendentes.length} sugestão${pendentes.length !== 1 ? "ões" : ""} pendente${pendentes.length !== 1 ? "s" : ""} · ${conhecimentos.length} conhecimento${conhecimentos.length !== 1 ? "s" : ""} · ${implementados}/${insights.length} insight${insights.length !== 1 ? "s" : ""} implementado${implementados !== 1 ? "s" : ""}`,
  ];

  const percepcoes: Percepcao[] = [];
  for (const e of atrasadas.slice(0, 3)) {
    const n = await nomesDaEntrega(ctx, e);
    percepcoes.push({
      texto: `${n.cliente}: "${n.etapa}" — ${infoPrazo(e.prazoEm).texto.toLowerCase()}`,
      origem: `projeto ${n.cliente}, etapa ${n.etapa}`,
      cor: "vermelho",
    });
  }
  if (conhecimentos.length === 0 && concluidasSemana > 0) {
    percepcoes.push({
      texto: "Entregas foram concluídas sem nenhum aprendizado registrado — o método não está aprendendo.",
      origem: "conclusões dos últimos 7 dias",
      cor: "amarelo",
    });
  }
  if (pendentes.length > 0) {
    percepcoes.push({
      texto: `${pendentes.length} sugestão${pendentes.length > 1 ? "ões" : ""} de melhoria esperando decisão do gestor.`,
      origem: "sugestões pendentes dos métodos",
      cor: "amarelo",
    });
  }

  let movimento: Movimento | null = null;
  if (atrasadas.length > 0) {
    const n = await nomesDaEntrega(ctx, atrasadas[0]);
    movimento = {
      titulo: `Destravar ${n.cliente}.`,
      descricao: `"${n.etapa}" é a entrega atrasada há mais tempo.`,
      acao: "ABRIR ENTREGA",
      href: `/entrega/${atrasadas[0]._id}`,
    };
  } else if (pendentes.length > 0) {
    movimento = {
      titulo: "Resolva as sugestões pendentes.",
      descricao: "Aprovar gera nova versão do método — a empresa aprende.",
      acao: "ABRIR MÉTODOS",
      href: "/fluxos",
    };
  }

  return { escopo: "empresa", titulo: "Saúde da operação", linhas, percepcoes, movimento };
}

// ─── Auxiliares ──────────────────────────────────────────────────────────────

async function nomesDaEntrega(ctx: QueryCtx, e: Doc<"entregas">) {
  const etapa = await ctx.db.get(e.etapaTemplateId);
  const processo = await ctx.db.get(e.processoId);
  const cliente = processo ? await ctx.db.get(processo.clienteId) : null;
  return { etapa: etapa?.nome ?? "?", cliente: cliente?.nome ?? "?" };
}

// Detalhe rico da entrega para a IA (era hermes.contextoCompleto — migrou
// para o Motor de Contexto na consolidação da fonte única, ADR-001).
async function detalheEntregaParaIA(
  ctx: QueryCtx,
  usuario: Doc<"usuarios">,
  entregaId: Id<"entregas">
): Promise<string> {
  const entrega = await ctx.db.get(entregaId);
  if (!entrega || entrega.empresaId !== usuario.empresaId) {
    throw new ConvexError("Entrega não encontrada.");
  }

  const etapa = await ctx.db.get(entrega.etapaTemplateId);
  const processo = await ctx.db.get(entrega.processoId);
  const fluxo = processo ? await ctx.db.get(processo.fluxoId) : null;

  const comentarios = await ctx.db
    .query("comentarios")
    .withIndex("por_entrega", (q) => q.eq("entregaId", entregaId))
    .collect();

  const conhecimentos = (
    await ctx.db
      .query("conhecimentos")
      .withIndex("por_etapa", (q) => q.eq("etapaTemplateId", entrega.etapaTemplateId))
      .collect()
  ).filter((k) => k.empresaId === entrega.empresaId);

  const eventos = processo
    ? await ctx.db
        .query("eventos")
        .withIndex("por_processo", (q) => q.eq("processoId", processo._id))
        .order("desc")
        .take(12)
    : [];

  const linhas = [
    fluxo?.proposito ? `PROPÓSITO DO MÉTODO: ${fluxo.proposito}` : "",
    fluxo?.narrativa ? `NARRATIVA OPERACIONAL DA EMPRESA:\n${fluxo.narrativa}` : "",
    fluxo?.principios && fluxo.principios.length > 0
      ? `PRINCÍPIOS DA EMPRESA (toda recomendação deve respeitá-los):\n${fluxo.principios
          .map((p) => `- ${p}`)
          .join("\n")}`
      : "",
    `OBJETIVO DA ETAPA: ${etapa?.objetivo ?? "?"}`,
    etapa?.resultadoEsperado ? `PRONTO QUANDO: ${etapa.resultadoEsperado}` : "",
    etapa?.comoFazer ? `COMO CHEGAR (padrão da empresa):\n${etapa.comoFazer}` : "",
    etapa && etapa.camposObrigatorios.length > 0
      ? `CHECKLIST OBRIGATÓRIO: ${etapa.camposObrigatorios.join("; ")}`
      : "",
    entrega.contexto ? `CONTEXTO HERDADO DA ETAPA ANTERIOR:\n${entrega.contexto}` : "",
    comentarios.length > 0
      ? `REGISTROS NESTA ENTREGA:\n${comentarios
          .map((c) => `- [${c.tipo === "decisao" ? "DECISÃO" : "observação"}] ${c.texto}`)
          .join("\n")}`
      : "",
    conhecimentos.length > 0
      ? `CONHECIMENTO INTERNO DA EMPRESA PARA ESTA ETAPA:\n${conhecimentos
          .map((k) => `- ${k.titulo}: ${k.conteudo}`)
          .join("\n")}`
      : "",
    eventos.length > 0
      ? `ÚLTIMOS EVENTOS DO PROCESSO (mais recente primeiro):\n${eventos
          .map((e) => `- ${e.tipo}: ${e.dados}`)
          .join("\n")}`
      : "",
  ];
  return linhas.filter(Boolean).join("\n\n");
}

// Identidade dos métodos ativos (propósito, narrativa, princípios) — o
// contexto histórico que a empresa já escreveu; o Hermes lê em vez de
// perguntar de novo (PRD §6).
async function identidadeDosMetodos(ctx: QueryCtx, usuario: Doc<"usuarios">): Promise<string> {
  const fluxos = await ctx.db
    .query("fluxos")
    .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
    .collect();
  const ativos = fluxos.filter((f) => f.ativo);
  if (ativos.length === 0) return "";

  const blocos = ativos.map((f) => {
    const partes = [`MÉTODO "${f.nome}" (v${f.versao})`];
    if (f.proposito) partes.push(`Propósito: ${f.proposito}`);
    if (f.principios && f.principios.length > 0) {
      partes.push(`Princípios: ${f.principios.join(" · ")}`);
    }
    if (f.narrativa) partes.push(`Narrativa: ${f.narrativa}`);
    return partes.join("\n");
  });
  return `COMO A EMPRESA TRABALHA:\n\n${blocos.join("\n\n")}`;
}
