import { ConvexError } from "convex/values";
import { MutationCtx, QueryCtx } from "./_generated/server";

// Identidade validada pelo Clerk → registro em `usuarios`. É daqui que vem
// o respaldo: nenhuma mutation confia em IDs enviados pelo cliente.
export async function usuarioAtual(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("usuarios")
    .withIndex("por_clerk", (q) => q.eq("clerkId", identity.subject))
    .unique();
}

export async function exigirUsuario(ctx: QueryCtx | MutationCtx) {
  const usuario = await usuarioAtual(ctx);
  if (!usuario) throw new ConvexError("Não autenticado. Faça login para continuar.");
  if (!usuario.ativo) throw new ConvexError("Usuário desativado.");
  return usuario;
}

export function ehGestor(usuario: { papel: string }) {
  return usuario.papel === "gestor" || usuario.papel === "admin";
}

export async function exigirGestor(ctx: QueryCtx | MutationCtx) {
  const usuario = await exigirUsuario(ctx);
  if (!ehGestor(usuario)) {
    throw new ConvexError("Apenas gestores podem fazer isso.");
  }
  return usuario;
}
