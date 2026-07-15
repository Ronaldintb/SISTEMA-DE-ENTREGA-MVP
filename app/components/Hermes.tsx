"use client";

// Painel Hermes (PRD §12, fase 2): painel contextual da tela aberta — nunca
// um chat paralelo. Quatro blocos: Contexto · Recomendações · Riscos ·
// Pergunte algo. Regra nº 1: começa informando (bloco Contexto, reativo e
// determinístico, sem IA). A IA entra sob demanda e nunca decide nada.
import { useState } from "react";
import { useAction, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { infoPrazo, dataCurta } from "@/lib/prazo";
import { rotuloPapel } from "@/lib/papeis";

const CORES = {
  verde: "text-green-700",
  amarelo: "text-yellow-600",
  vermelho: "text-red-600",
};

type Analise = { resumo: string; recomendacoes: string[]; riscos: string[] };

export function PainelHermes({ entregaId }: { entregaId: Id<"entregas"> }) {
  const panorama = useQuery(api.hermes.panorama, { entregaId });
  const analisar = useAction(api.hermes.analisar);
  const perguntar = useAction(api.hermes.perguntar);

  const [analise, setAnalise] = useState<Analise | null>(null);
  const [analisando, setAnalisando] = useState(false);
  const [pergunta, setPergunta] = useState("");
  const [perguntaFeita, setPerguntaFeita] = useState("");
  const [resposta, setResposta] = useState("");
  const [respondendo, setRespondendo] = useState(false);
  const [erro, setErro] = useState("");

  if (!panorama) return null;

  const prazo = infoPrazo(panorama.prazoEm);
  const concluida = panorama.status === "concluida";

  const pedirAnalise = async () => {
    setErro("");
    setAnalisando(true);
    try {
      setAnalise(await analisar({ entregaId }));
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Hermes não respondeu agora.");
    } finally {
      setAnalisando(false);
    }
  };

  const enviarPergunta = async () => {
    if (!pergunta.trim()) return;
    setErro("");
    setRespondendo(true);
    setPerguntaFeita(pergunta.trim());
    setResposta("");
    try {
      setResposta(await perguntar({ entregaId, pergunta }));
      setPergunta("");
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Hermes não respondeu agora.");
    } finally {
      setRespondendo(false);
    }
  };

  return (
    <aside className="rounded-lg border-2 border-black bg-white p-4 xl:fixed xl:right-6 xl:top-24 xl:max-h-[80vh] xl:w-80 xl:overflow-y-auto">
      <p className="text-xs font-bold uppercase tracking-widest">⚡ Hermes</p>

      {/* Bloco 1 — Contexto: determinístico, reativo, sempre presente. */}
      <div className="mt-3 space-y-1.5 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Contexto</p>
        <p>
          <b>{panorama.clienteNome}</b> · {panorama.fluxoNome} v{panorama.fluxoVersao} — etapa{" "}
          <b>
            {panorama.etapaOrdem}/{panorama.totalEtapas}
          </b>{" "}
          ({panorama.etapaNome}), com {panorama.responsavelNome}.
        </p>
        <p className={`font-medium ${concluida ? "text-green-700" : CORES[prazo.cor]}`}>
          {concluida ? "🟢 Concluída" : `${prazo.emoji} ${prazo.texto}`}
        </p>
        {panorama.proximaEtapa ? (
          <p className="text-neutral-600">
            Próxima etapa: <b>{panorama.proximaEtapa.nome}</b> (
            {rotuloPapel(panorama.proximaEtapa.papel)}).
          </p>
        ) : (
          <p className="text-neutral-600">Esta é a última etapa do método.</p>
        )}
        {panorama.ultimaAlteracao && (
          <p className="text-xs text-neutral-500">
            Última alteração: {panorama.ultimaAlteracao.dados} — {panorama.ultimaAlteracao.autorNome}
            , {dataCurta(panorama.ultimaAlteracao.em)}
          </p>
        )}
      </div>

      {/* Blocos 2 e 3 — Recomendações e Riscos: IA sob demanda. */}
      <div className="mt-4 border-t border-neutral-200 pt-3">
        {analise ? (
          <div className="space-y-3 text-sm">
            <p className="text-neutral-700">{analise.resumo}</p>
            {analise.recomendacoes.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Recomendações
                </p>
                <ul className="mt-1 space-y-1">
                  {analise.recomendacoes.map((r, i) => (
                    <li key={i} className="border-l-2 border-green-700 pl-2">
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {analise.riscos.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Riscos
                </p>
                <ul className="mt-1 space-y-1">
                  {analise.riscos.map((r, i) => (
                    <li key={i} className="border-l-2 border-yellow-600 pl-2">
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <button
              onClick={pedirAnalise}
              disabled={analisando}
              className="text-xs text-neutral-500 underline hover:text-black disabled:opacity-40"
            >
              {analisando ? "Analisando…" : "analisar de novo"}
            </button>
          </div>
        ) : (
          <button
            onClick={pedirAnalise}
            disabled={analisando}
            className="w-full rounded border border-neutral-300 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-40"
          >
            {analisando ? "Hermes está analisando…" : "Recomendações e riscos"}
          </button>
        )}
      </div>

      {/* Bloco 4 — Pergunte algo: sempre sobre esta entrega, nunca um chat. */}
      <div className="mt-4 border-t border-neutral-200 pt-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Pergunte algo
        </p>
        <div className="mt-2 flex gap-2">
          <input
            value={pergunta}
            onChange={(e) => setPergunta(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && enviarPergunta()}
            placeholder="Sobre esta entrega…"
            className="min-w-0 flex-1 rounded border border-neutral-300 px-2 py-1.5 text-sm"
          />
          <button
            onClick={enviarPergunta}
            disabled={respondendo || !pergunta.trim()}
            className="rounded bg-black px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
          >
            →
          </button>
        </div>
        {respondendo && <p className="mt-2 text-xs text-neutral-400">Hermes está pensando…</p>}
        {resposta && !respondendo && (
          <div className="mt-2 text-sm">
            <p className="text-xs text-neutral-500">Você: {perguntaFeita}</p>
            <p className="mt-1 whitespace-pre-line border-l-2 border-black pl-2">{resposta}</p>
          </div>
        )}
      </div>

      {erro && <p className="mt-3 text-xs text-red-600">{erro}</p>}
    </aside>
  );
}
