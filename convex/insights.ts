import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { ehGestor, exigirGestor, usuarioAtual } from "./autenticacao";

// Insight (PRD §2): percepção operacional com origem declarada. Hoje criado
// manualmente pelo gestor (em Indicadores); na fase 2 o Hermes alimenta —
// a IA só muda quem cria, nunca a arquitetura.

export const listar = query({
  args: {},
  handler: async (ctx) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario || !ehGestor(usuario)) return [];
    const insights = await ctx.db
      .query("insights")
      .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
      .collect();
    const resultado = [];
    for (const i of insights) {
      const autor = await ctx.db.get(i.autorId);
      resultado.push({ ...i, autorNome: autor?.nome ?? "?" });
    }
    return resultado.sort((a, b) => b._creationTime - a._creationTime);
  },
});

export const registrar = mutation({
  args: {
    titulo: v.string(),
    descricao: v.string(),
    origem: v.string(),
  },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    if (!args.titulo.trim() || !args.origem.trim()) {
      // Regra do Contexto Operacional (PRD §1): insight sem origem é nota solta.
      throw new ConvexError("Título e origem são obrigatórios");
    }
    return await ctx.db.insert("insights", {
      empresaId: gestor.empresaId,
      titulo: args.titulo.trim(),
      descricao: args.descricao.trim(),
      origem: args.origem.trim(),
      autorId: gestor._id,
      implementado: false,
    });
  },
});

export const alternarImplementado = mutation({
  args: { insightId: v.id("insights") },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    const insight = await ctx.db.get(args.insightId);
    if (!insight || insight.empresaId !== gestor.empresaId) {
      throw new ConvexError("Insight não encontrado");
    }
    await ctx.db.patch(args.insightId, { implementado: !insight.implementado });
  },
});
