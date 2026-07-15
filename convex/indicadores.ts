import { query } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { ehGestor, usuarioAtual } from "./autenticacao";

const MS_HORA = 3600 * 1000;
const MS_SEMANA = 7 * 24 * MS_HORA;

// Módulo Indicadores (PRD §4 e §9, Tela 5): somente o necessário, visão de
// gestor. Quatro números: atrasadas · concluídas na semana · tempo médio por
// etapa · gargalo atual. Nada além disso.
export const resumo = query({
  args: {},
  handler: async (ctx) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario || !ehGestor(usuario)) return null;

    const agora = Date.now();
    const entregas = await ctx.db
      .query("entregas")
      .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
      .collect();

    const atrasadas = entregas.filter(
      (e) => e.status !== "concluida" && e.prazoEm < agora
    ).length;

    const concluidas = entregas.filter((e) => e.status === "concluida" && e.concluidaEm);
    const concluidasSemana = concluidas.filter(
      (e) => e.concluidaEm! >= agora - MS_SEMANA
    ).length;

    // Tempo médio por etapa: do handoff (criação da entrega) até a conclusão.
    const tempoMedioHoras =
      concluidas.length > 0
        ? concluidas.reduce((soma, e) => soma + (e.concluidaEm! - e._creationTime), 0) /
          concluidas.length /
          MS_HORA
        : null;

    // Gargalo: etapa (template) com maior atraso médio. Entregas em dia
    // contam como atraso zero — entram na média da etapa.
    const porEtapa = new Map<Id<"etapasTemplate">, { somaAtrasoHoras: number; n: number }>();
    for (const e of entregas) {
      const fim = e.status === "concluida" ? e.concluidaEm ?? e._creationTime : agora;
      const atrasoHoras = Math.max(0, (fim - e.prazoEm) / MS_HORA);
      const acumulado = porEtapa.get(e.etapaTemplateId) ?? { somaAtrasoHoras: 0, n: 0 };
      acumulado.somaAtrasoHoras += atrasoHoras;
      acumulado.n += 1;
      porEtapa.set(e.etapaTemplateId, acumulado);
    }
    let gargalo: { etapaNome: string; fluxoNome: string; atrasoMedioHoras: number } | null =
      null;
    for (const [etapaId, { somaAtrasoHoras, n }] of porEtapa) {
      const media = somaAtrasoHoras / n;
      if (media <= 0) continue;
      if (!gargalo || media > gargalo.atrasoMedioHoras) {
        const etapa = await ctx.db.get(etapaId);
        const fluxo = etapa ? await ctx.db.get(etapa.fluxoId) : null;
        gargalo = {
          etapaNome: etapa?.nome ?? "?",
          fluxoNome: fluxo?.nome ?? "?",
          atrasoMedioHoras: media,
        };
      }
    }

    return { atrasadas, concluidasSemana, tempoMedioHoras, gargalo };
  },
});
