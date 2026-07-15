import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { exigirGestor, usuarioAtual } from "./autenticacao";

// Conhecimento (PRD §2): aprendizado operacional que sobrevive ao projeto.
// Nasce da conclusão de uma entrega (entregas.concluir) ou avulso, aqui.

// Biblioteca da empresa — vive no módulo Fluxos (o método mora lá).
export const listar = query({
  args: {},
  handler: async (ctx) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return [];
    const conhecimentos = await ctx.db
      .query("conhecimentos")
      .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
      .collect();
    const resultado = [];
    for (const k of conhecimentos) {
      const autor = await ctx.db.get(k.autorId);
      const etapa = k.etapaTemplateId ? await ctx.db.get(k.etapaTemplateId) : null;
      resultado.push({
        ...k,
        autorNome: autor?.nome ?? "?",
        etapaNome: etapa?.nome ?? null,
      });
    }
    return resultado.sort((a, b) => b._creationTime - a._creationTime);
  },
});

export const registrar = mutation({
  args: {
    titulo: v.string(),
    conteudo: v.string(),
    categoria: v.string(),
  },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    if (!args.titulo.trim() || !args.conteudo.trim()) {
      throw new ConvexError("Título e conteúdo são obrigatórios");
    }
    return await ctx.db.insert("conhecimentos", {
      empresaId: gestor.empresaId,
      titulo: args.titulo.trim(),
      conteudo: args.conteudo.trim(),
      categoria: args.categoria.trim() || "Geral",
      autorId: gestor._id,
    });
  },
});

// Conhecimento desatualizado atrapalha em vez de acelerar — gestor cura a
// biblioteca. (Diferente de `eventos`: conhecimento não é auditoria.)
export const remover = mutation({
  args: { conhecimentoId: v.id("conhecimentos") },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    const alvo = await ctx.db.get(args.conhecimentoId);
    if (!alvo || alvo.empresaId !== gestor.empresaId) {
      throw new ConvexError("Conhecimento não encontrado");
    }
    await ctx.db.delete(args.conhecimentoId);
  },
});
