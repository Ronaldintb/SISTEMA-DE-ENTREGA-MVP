import { internalMutation } from "./_generated/server";

const MS_HORA = 3600 * 1000;

// Cadência fixa de alertas (PRD §8.1): 48h → 24h → 8h → 2h → atrasou. Fim.
// Cada tipo dispara no máximo UMA vez por entrega (tabela notificacoes).
const CADENCIA: { tipo: string; horas: number }[] = [
  { tipo: "48h", horas: 48 },
  { tipo: "24h", horas: 24 },
  { tipo: "8h", horas: 8 },
  { tipo: "2h", horas: 2 },
];

export const varrerSLA = internalMutation({
  args: {},
  handler: async (ctx) => {
    const agora = Date.now();
    const ativas = [
      ...(await ctx.db
        .query("entregas")
        .withIndex("por_status", (q) => q.eq("status", "aguardando"))
        .collect()),
      ...(await ctx.db
        .query("entregas")
        .withIndex("por_status", (q) => q.eq("status", "em_execucao"))
        .collect()),
      ...(await ctx.db
        .query("entregas")
        .withIndex("por_status", (q) => q.eq("status", "atrasada"))
        .collect()),
    ];

    for (const entrega of ativas) {
      const horasRestantes = (entrega.prazoEm - agora) / MS_HORA;

      const jaEnviadas = await ctx.db
        .query("notificacoes")
        .withIndex("por_entrega_tipo", (q) => q.eq("entregaId", entrega._id))
        .collect();
      const tiposEnviados = new Set(jaEnviadas.map((n) => n.tipo));

      if (horasRestantes <= 0) {
        // Atrasou: um alerta ao responsável + um escalonamento ao gestor. Fim.
        if (entrega.status !== "atrasada") {
          await ctx.db.patch(entrega._id, { status: "atrasada" });
          await ctx.db.insert("eventos", {
            processoId: entrega.processoId,
            entregaId: entrega._id,
            tipo: "atraso",
            dados: "Prazo da entrega expirou",
          });
        }
        if (!tiposEnviados.has("atrasou")) {
          await ctx.db.insert("notificacoes", {
            usuarioId: entrega.responsavelId,
            entregaId: entrega._id,
            tipo: "atrasou",
            canal: "inapp",
          });
        }
        const usuarios = await ctx.db
          .query("usuarios")
          .withIndex("por_empresa", (q) => q.eq("empresaId", entrega.empresaId))
          .collect();
        if (!tiposEnviados.has("escalonamento")) {
          const gestor = usuarios.find(
            (u) => (u.papel === "gestor" || u.papel === "admin") && u.ativo
          );
          if (gestor) {
            await ctx.db.insert("notificacoes", {
              usuarioId: gestor._id,
              entregaId: entrega._id,
              tipo: "escalonamento",
              canal: "inapp",
            });
            await ctx.db.insert("eventos", {
              processoId: entrega.processoId,
              entregaId: entrega._id,
              tipo: "escalonado",
              dados: `Atraso escalonado para ${gestor.nome}`,
            });
          }
        }
        // Atraso passou de 50% do SLA original → notificação única ao admin
        // da empresa (PRD §8.2). Depois disso, silêncio.
        if (!tiposEnviados.has("escalonamento_admin")) {
          const etapa = await ctx.db.get(entrega.etapaTemplateId);
          if (etapa && agora - entrega.prazoEm > etapa.prazoHoras * MS_HORA * 0.5) {
            const admin = usuarios.find((u) => u.papel === "admin" && u.ativo);
            if (admin) {
              await ctx.db.insert("notificacoes", {
                usuarioId: admin._id,
                entregaId: entrega._id,
                tipo: "escalonamento_admin",
                canal: "inapp",
              });
              await ctx.db.insert("eventos", {
                processoId: entrega.processoId,
                entregaId: entrega._id,
                tipo: "escalonado",
                dados: `Atraso acima de 50% do SLA — admin ${admin.nome} notificado`,
              });
            }
          }
        }
        continue;
      }

      // Dispara apenas o alerta mais urgente ainda não enviado.
      for (const { tipo, horas } of CADENCIA) {
        if (horasRestantes <= horas && !tiposEnviados.has(tipo)) {
          await ctx.db.insert("notificacoes", {
            usuarioId: entrega.responsavelId,
            entregaId: entrega._id,
            tipo,
            canal: "inapp",
          });
          await ctx.db.insert("eventos", {
            processoId: entrega.processoId,
            entregaId: entrega._id,
            tipo: "alerta_enviado",
            dados: `Alerta de prazo: vence em menos de ${horas}h`,
          });
        }
      }
    }
  },
});
