import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { exigirUsuario } from "./autenticacao";

// Passo 1 do upload: gera uma URL temporária de envio (padrão Convex File
// Storage). O arquivo vai direto do navegador pro storage, sem passar
// pelos nossos servidores.
export const gerarUrlUpload = mutation({
  args: {},
  handler: async (ctx) => {
    await exigirUsuario(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

// Passo 2: depois do upload, registra o arquivo vinculado ao processo (e,
// se aplicável, à entrega específica) — vira parte do respaldo auditável.
export const registrar = mutation({
  args: {
    processoId: v.id("processos"),
    entregaId: v.optional(v.id("entregas")),
    nome: v.string(),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const usuario = await exigirUsuario(ctx);
    const processo = await ctx.db.get(args.processoId);
    if (!processo || processo.empresaId !== usuario.empresaId) {
      throw new ConvexError("Processo não encontrado");
    }

    const arquivoId = await ctx.db.insert("arquivos", {
      processoId: args.processoId,
      entregaId: args.entregaId,
      nome: args.nome,
      storageId: args.storageId,
      enviadoPor: usuario._id,
    });
    await ctx.db.insert("eventos", {
      processoId: args.processoId,
      entregaId: args.entregaId,
      tipo: "arquivo_enviado",
      autorId: usuario._id,
      dados: `Arquivo "${args.nome}" enviado por ${usuario.nome}`,
    });
    return arquivoId;
  },
});
