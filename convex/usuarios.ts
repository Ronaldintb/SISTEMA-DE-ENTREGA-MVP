import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { exigirGestor, exigirUsuario, usuarioAtual } from "./autenticacao";

export const atual = query({
  args: {},
  handler: async (ctx) => usuarioAtual(ctx),
});

// Chamada após o login: vincula a conta Clerk a um usuário pré-cadastrado
// (convidado pelo e-mail via Pessoas). Se ninguém convidou esse e-mail
// ainda, retorna null — o app mostra a tela de "criar minha empresa".
export const garantir = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Não autenticado");

    const existente = await ctx.db
      .query("usuarios")
      .withIndex("por_clerk", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (existente) return existente._id;

    const email = identity.email ?? "";
    if (email) {
      const preCadastrado = (await ctx.db.query("usuarios").collect()).find(
        (u) => u.email === email && !u.clerkId
      );
      if (preCadastrado) {
        await ctx.db.patch(preCadastrado._id, { clerkId: identity.subject });
        return preCadastrado._id;
      }
    }
    return null;
  },
});

// Módulo Pessoas (PRD §4): gestor convida colega pelo e-mail real. O convite
// vira login automático assim que a pessoa entrar no app com esse e-mail.
export const convidar = mutation({
  args: { nome: v.string(), email: v.string(), papel: v.string() },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    const email = args.email.trim().toLowerCase();
    if (!args.nome.trim() || !email) throw new ConvexError("Nome e e-mail são obrigatórios");

    const jaExiste = (await ctx.db.query("usuarios").collect()).find((u) => u.email === email);
    if (jaExiste) throw new ConvexError("Já existe uma pessoa com esse e-mail");

    return await ctx.db.insert("usuarios", {
      empresaId: gestor.empresaId,
      nome: args.nome.trim(),
      email,
      papel: args.papel,
      ativo: true,
    });
  },
});

export const listar = query({
  args: {},
  handler: async (ctx) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return [];
    return await ctx.db
      .query("usuarios")
      .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
      .collect();
  },
});

export const alternarAtivo = mutation({
  args: { usuarioId: v.id("usuarios") },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    const alvo = await ctx.db.get(args.usuarioId);
    if (!alvo || alvo.empresaId !== gestor.empresaId) throw new ConvexError("Usuário não encontrado");
    if (alvo._id === gestor._id) throw new ConvexError("Você não pode desativar a si mesmo");
    await ctx.db.patch(args.usuarioId, { ativo: !alvo.ativo });
  },
});
