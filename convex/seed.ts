import { mutation } from "./_generated/server";

const TABELAS = [
  "notificacoes",
  "eventos",
  "arquivos",
  "comentarios",
  "entregas",
  "processos",
  "etapasTemplate",
  "fluxos",
  "clientes",
  "usuarios",
  "empresas",
] as const;

// Utilitário de desenvolvimento: apaga todos os dados (inclusive os de
// demonstração) para começar do zero com empresas reais.
export const limparTudo = mutation({
  args: {},
  handler: async (ctx) => {
    let total = 0;
    for (const tabela of TABELAS) {
      const linhas = await ctx.db.query(tabela).collect();
      for (const linha of linhas) {
        await ctx.db.delete(linha._id);
        total++;
      }
    }
    return `Removidos ${total} registros.`;
  },
});
