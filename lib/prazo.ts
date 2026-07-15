// Semáforo do PRD §3: verde = no prazo, amarelo = vence em <24h, vermelho = atrasada.
export function infoPrazo(prazoEm: number, agora: number = Date.now()) {
  const diff = prazoEm - agora;
  if (diff < 0) {
    return { cor: "vermelho" as const, emoji: "🔴", texto: `Atrasada há ${duracao(-diff)}` };
  }
  if (diff <= 24 * 3600 * 1000) {
    return { cor: "amarelo" as const, emoji: "🟡", texto: `Vence em ${duracao(diff)}` };
  }
  return { cor: "verde" as const, emoji: "🟢", texto: `Vence em ${duracao(diff)}` };
}

function duracao(ms: number): string {
  const minutos = Math.floor(ms / 60000);
  if (minutos < 60) return `${minutos}min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 48) return `${horas}h`;
  return `${Math.floor(horas / 24)} dias`;
}

export function dataCurta(ts: number): string {
  return new Date(ts).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
