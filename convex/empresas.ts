import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { usuarioAtual } from "./autenticacao";

const PAPEIS_AUTO_ATRIBUIVEIS = ["vendas", "cs", "implantacao"];

function gerarSlug(nome: string) {
  const base = nome
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${base || "empresa"}-${Math.random().toString(36).slice(2, 7)}`;
}

// Onboarding self-service: qualquer empresa consegue começar a usar o
// produto sem intervenção manual. Quem cria vira o primeiro admin.
export const criarComGestor = mutation({
  args: { nome: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Não autenticado");
    if (!args.nome.trim()) throw new ConvexError("Informe o nome da empresa");

    const jaTemUsuario = await ctx.db
      .query("usuarios")
      .withIndex("por_clerk", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (jaTemUsuario) throw new ConvexError("Você já pertence a uma empresa");

    const empresaId = await ctx.db.insert("empresas", {
      nome: args.nome.trim(),
      slug: gerarSlug(args.nome.trim()),
    });
    const usuarioId = await ctx.db.insert("usuarios", {
      empresaId,
      clerkId: identity.subject,
      nome: (identity.name as string) || identity.email || "Admin",
      email: identity.email ?? "",
      papel: "admin",
      ativo: true,
    });
    return { empresaId, usuarioId };
  },
});

// Confirma o nome da empresa antes da pessoa se cadastrar — evita entrar
// no código errado sem perceber.
export const buscarPorCodigo = query({
  args: { codigo: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const empresa = await ctx.db
      .query("empresas")
      .withIndex("por_slug", (q) => q.eq("slug", args.codigo.trim().toLowerCase()))
      .unique();
    return empresa ? { nome: empresa.nome } : null;
  },
});

// Autocadastro: a pessoa entra com o código da empresa, escolhe a própria
// função e descreve o que faz. Zero intervenção do gestor por pessoa nova.
// Papéis de gestão (gestor/admin) ficam de fora — só um gestor promove.
export const entrarComCodigo = mutation({
  args: {
    codigo: v.string(),
    papel: v.string(),
    descricao: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Não autenticado");

    const jaTemUsuario = await ctx.db
      .query("usuarios")
      .withIndex("por_clerk", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (jaTemUsuario) throw new ConvexError("Você já pertence a uma empresa");

    if (!PAPEIS_AUTO_ATRIBUIVEIS.includes(args.papel)) {
      throw new ConvexError("Função inválida para autocadastro");
    }

    const empresa = await ctx.db
      .query("empresas")
      .withIndex("por_slug", (q) => q.eq("slug", args.codigo.trim().toLowerCase()))
      .unique();
    if (!empresa) throw new ConvexError("Código de empresa inválido");

    return await ctx.db.insert("usuarios", {
      empresaId: empresa._id,
      clerkId: identity.subject,
      nome: (identity.name as string) || identity.email || "Usuário",
      email: identity.email ?? "",
      papel: args.papel,
      ativo: true,
      descricao: args.descricao?.trim() || undefined,
    });
  },
});

export const minhaEmpresa = query({
  args: {},
  handler: async (ctx) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return null;
    return await ctx.db.get(usuario.empresaId);
  },
});
