import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { exigirGestor, exigirUsuario, usuarioAtual } from "./autenticacao";

// Sugestão (PRD §2, métodos vivos): hipótese de melhoria do método. Qualquer
// pessoa registra a partir da Entrega; só o gestor resolve. Aprovada → o
// gestor ajusta as etapas no editor e o fluxo ganha nova versão.

export const criar = mutation({
  args: {
    entregaId: v.id("entregas"),
    texto: v.string(),
  },
  handler: async (ctx, args) => {
    const usuario = await exigirUsuario(ctx);
    if (!args.texto.trim()) throw new ConvexError("Descreva a sugestão");
    const entrega = await ctx.db.get(args.entregaId);
    if (!entrega || entrega.empresaId !== usuario.empresaId) {
      throw new ConvexError("Entrega não encontrada");
    }
    const etapa = await ctx.db.get(entrega.etapaTemplateId);
    if (!etapa) throw new ConvexError("Etapa não encontrada");

    await ctx.db.insert("sugestoes", {
      empresaId: usuario.empresaId,
      fluxoId: etapa.fluxoId,
      etapaTemplateId: etapa._id,
      processoId: entrega.processoId,
      autorId: usuario._id,
      texto: args.texto.trim(),
      status: "pendente",
    });
    await ctx.db.insert("eventos", {
      processoId: entrega.processoId,
      entregaId: args.entregaId,
      tipo: "sugestao",
      autorId: usuario._id,
      dados: `Sugestão de melhoria do método: ${args.texto.trim()}`,
    });
  },
});

// Pendentes de um fluxo — exibidas no módulo Fluxos, junto ao método.
export const pendentesDoFluxo = query({
  args: { fluxoId: v.id("fluxos") },
  handler: async (ctx, args) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return [];
    const fluxo = await ctx.db.get(args.fluxoId);
    if (!fluxo || fluxo.empresaId !== usuario.empresaId) return [];
    const pendentes = await ctx.db
      .query("sugestoes")
      .withIndex("por_fluxo", (q) => q.eq("fluxoId", args.fluxoId).eq("status", "pendente"))
      .collect();
    const resultado = [];
    for (const s of pendentes) {
      const autor = await ctx.db.get(s.autorId);
      const etapa = s.etapaTemplateId ? await ctx.db.get(s.etapaTemplateId) : null;
      resultado.push({ ...s, autorNome: autor?.nome ?? "?", etapaNome: etapa?.nome ?? null });
    }
    return resultado;
  },
});

export const resolver = mutation({
  args: {
    sugestaoId: v.id("sugestoes"),
    aprovar: v.boolean(),
  },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    const sugestao = await ctx.db.get(args.sugestaoId);
    if (!sugestao || sugestao.empresaId !== gestor.empresaId) {
      throw new ConvexError("Sugestão não encontrada");
    }
    if (sugestao.status !== "pendente") throw new ConvexError("Sugestão já resolvida");

    await ctx.db.patch(args.sugestaoId, {
      status: args.aprovar ? "aprovada" : "recusada",
      resolvidaPor: gestor._id,
      resolvidaEm: Date.now(),
    });
    if (sugestao.processoId) {
      await ctx.db.insert("eventos", {
        processoId: sugestao.processoId,
        tipo: "sugestao",
        autorId: gestor._id,
        dados: `Sugestão ${args.aprovar ? "aprovada" : "recusada"} por ${gestor.nome}: ${sugestao.texto}`,
      });
    }
  },
});
