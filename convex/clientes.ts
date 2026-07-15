import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { criarEntregaDaEtapa } from "./entregas";
import { exigirUsuario, usuarioAtual } from "./autenticacao";

// Única decisão humana do ciclo (PRD §7.1): criar o cliente e iniciar o fluxo.
export const criarEIniciar = mutation({
  args: {
    nome: v.string(),
    fluxoId: v.id("fluxos"),
  },
  handler: async (ctx, args) => {
    const autor = await exigirUsuario(ctx);
    if (!args.nome.trim()) throw new ConvexError("Informe o nome do cliente");
    const fluxo = await ctx.db.get(args.fluxoId);
    if (!fluxo || !fluxo.ativo) throw new ConvexError("Fluxo inválido");
    if (fluxo.empresaId !== autor.empresaId) throw new ConvexError("Fluxo não pertence à sua empresa");

    const clienteId = await ctx.db.insert("clientes", {
      empresaId: fluxo.empresaId,
      nome: args.nome.trim(),
      status: "ativo",
    });
    const processoId = await ctx.db.insert("processos", {
      empresaId: fluxo.empresaId,
      clienteId,
      fluxoId: args.fluxoId,
      status: "em_andamento",
      etapaAtualOrdem: 1,
    });
    await ctx.db.insert("eventos", {
      processoId,
      tipo: "criado",
      autorId: autor._id,
      dados: `Processo "${fluxo.nome}" iniciado para ${args.nome.trim()} por ${autor.nome}`,
    });

    const primeira = await ctx.db
      .query("etapasTemplate")
      .withIndex("por_fluxo", (q) => q.eq("fluxoId", args.fluxoId).eq("ordem", 1))
      .unique();
    if (!primeira) throw new ConvexError("Fluxo sem etapas definidas");

    await criarEntregaDaEtapa(
      ctx,
      processoId,
      fluxo.empresaId,
      primeira._id,
      `Início do processo "${fluxo.nome}" para o cliente ${args.nome.trim()}.`
    );
    return clienteId;
  },
});

export const listar = query({
  args: {},
  handler: async (ctx) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return [];
    const clientes = await ctx.db
      .query("clientes")
      .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
      .collect();
    const resultado = [];
    for (const c of clientes) {
      const processos = await ctx.db
        .query("processos")
        .withIndex("por_cliente", (q) => q.eq("clienteId", c._id))
        .collect();
      const detalhes = [];
      for (const p of processos) {
        const fluxo = await ctx.db.get(p.fluxoId);
        const etapas = fluxo
          ? await ctx.db
              .query("etapasTemplate")
              .withIndex("por_fluxo", (q) => q.eq("fluxoId", fluxo._id))
              .collect()
          : [];
        const entregaAtiva = (
          await ctx.db
            .query("entregas")
            .withIndex("por_processo", (q) => q.eq("processoId", p._id))
            .collect()
        ).find((e) => e.status !== "concluida");
        const responsavel = entregaAtiva ? await ctx.db.get(entregaAtiva.responsavelId) : null;
        const etapaAtiva = etapas.find((e) => e.ordem === p.etapaAtualOrdem);
        detalhes.push({
          processoId: p._id,
          fluxoNome: fluxo?.nome ?? "",
          status: p.status,
          etapaAtual: p.etapaAtualOrdem,
          etapaAtualNome: etapaAtiva?.nome ?? null,
          totalEtapas: etapas.length,
          responsavelAtual: responsavel?.nome ?? null,
          entregaAtivaId: entregaAtiva?._id ?? null,
          // Cartão de saúde (PRD §12, Sprint 2): derivado do estado, sem IA.
          prazoEm: entregaAtiva?.prazoEm ?? null,
        });
      }
      resultado.push({ ...c, processos: detalhes });
    }
    return resultado.sort((a, b) => b._creationTime - a._creationTime);
  },
});

// Linha do tempo de auditoria (o "respaldo") de um processo.
export const linhaDoTempo = query({
  args: { processoId: v.id("processos") },
  handler: async (ctx, args) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return [];
    const processo = await ctx.db.get(args.processoId);
    if (!processo || processo.empresaId !== usuario.empresaId) return [];
    const eventos = await ctx.db
      .query("eventos")
      .withIndex("por_processo", (q) => q.eq("processoId", args.processoId))
      .collect();
    const resultado = [];
    for (const e of eventos) {
      const autor = e.autorId ? await ctx.db.get(e.autorId) : null;
      resultado.push({ ...e, autorNome: autor?.nome ?? "Sistema" });
    }
    return resultado.sort((a, b) => a._creationTime - b._creationTime);
  },
});
