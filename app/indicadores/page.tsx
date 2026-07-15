"use client";

// Módulo Indicadores (PRD §9, Tela 5): quatro números grandes, visão de
// gestor. Sem gráficos elaborados no MVP. Abriga também os Insights —
// percepções operacionais do gestor (na fase 2, o Hermes alimenta).
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { useUsuario } from "../usuario";
import { ProximoMovimento } from "../components/ProximoMovimento";

export default function Indicadores() {
  const { usuario } = useUsuario();
  const dados = useQuery(api.indicadores.resumo);

  const ehGestor = usuario?.papel === "gestor" || usuario?.papel === "admin";
  if (usuario && !ehGestor) {
    return <p className="text-sm text-neutral-500">Visão disponível apenas para gestores.</p>;
  }
  if (!dados) return <p className="text-neutral-400">Carregando…</p>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Saúde da Operação</h1>
        <p className="mt-1 text-sm text-neutral-500">Somente o necessário.</p>
      </div>

      {dados.atrasadas === 0 && dados.concluidasSemana === 0 && dados.tempoMedioHoras === null && (
        <p className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-500">
          Estes números se preenchem sozinhos conforme as entregas acontecem — nada para
          configurar aqui. Conclua a primeira entrega e volte.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Numero
          rotulo="Entregas atrasadas"
          valor={String(dados.atrasadas)}
          cor={dados.atrasadas > 0 ? "text-red-600" : "text-green-700"}
        />
        <Numero
          rotulo="Concluídas na semana"
          valor={String(dados.concluidasSemana)}
          cor="text-black"
        />
        <Numero
          rotulo="Tempo médio por etapa"
          valor={dados.tempoMedioHoras === null ? "—" : formatarHoras(dados.tempoMedioHoras)}
          cor="text-black"
        />
        <Numero
          rotulo="Gargalo atual"
          valor={dados.gargalo ? dados.gargalo.etapaNome : "Nenhum"}
          detalhe={
            dados.gargalo
              ? `${dados.gargalo.fluxoNome} · atraso médio de ${formatarHoras(dados.gargalo.atrasoMedioHoras)}`
              : "Nenhuma etapa com atraso médio."
          }
          cor={dados.gargalo ? "text-yellow-600" : "text-green-700"}
          menor
        />
      </div>

      {/* Princípio da Continuidade (PRD §3.9): número vermelho sem ação é
          estado passivo. Atrasou → o próximo movimento é destravar. */}
      {dados.atrasadas > 0 && (
        <ProximoMovimento
          titulo="Destrave as entregas atrasadas."
          descricao={`${dados.atrasadas} entrega${dados.atrasadas > 1 ? "s" : ""} fora do prazo. Veja em qual projeto está o gargalo e reatribua ou devolva se for preciso.`}
          acao="VER PROJETOS"
          href="/clientes"
        />
      )}

      <Insights />
    </div>
  );
}

// Insight (PRD §2): percepção operacional com origem declarada — nunca uma
// nota solta (Regra do Contexto Operacional). Hoje manual; fase 2: Hermes.
function Insights() {
  const insights = useQuery(api.insights.listar);
  const registrar = useMutation(api.insights.registrar);
  const alternar = useMutation(api.insights.alternarImplementado);

  const [titulo, setTitulo] = useState("");
  const [origem, setOrigem] = useState("");
  const [descricao, setDescricao] = useState("");
  const [erro, setErro] = useState("");

  const salvar = async () => {
    setErro("");
    try {
      await registrar({ titulo, descricao, origem });
      setTitulo("");
      setOrigem("");
      setDescricao("");
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao registrar");
    }
  };

  return (
    <div>
      <div className="mb-3">
        <h2 className="text-lg font-semibold">Insights</h2>
        <p className="text-sm text-neutral-500">
          Percepções operacionais e o que já virou prática. Todo insight tem origem — nada de
          nota solta.
        </p>
      </div>

      <ul className="space-y-2">
        {(insights ?? []).map((i) => (
          <li key={i._id} className="rounded-lg border border-neutral-200 bg-white p-3 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={i.implementado ? "font-medium text-neutral-400 line-through" : "font-medium"}>
                  {i.titulo}
                </p>
                {i.descricao && <p className="mt-0.5 text-neutral-600">{i.descricao}</p>}
                <p className="mt-1 text-xs text-neutral-500">
                  Origem: {i.origem} · {i.autorNome}
                </p>
              </div>
              <button
                onClick={() => alternar({ insightId: i._id })}
                className={`shrink-0 text-xs underline ${
                  i.implementado ? "text-neutral-500" : "text-green-700 font-medium"
                }`}
              >
                {i.implementado ? "implementado ✓" : "marcar implementado"}
              </button>
            </div>
          </li>
        ))}
        {insights?.length === 0 && (
          <p className="text-sm text-neutral-500">
            Percebeu um padrão na operação (retrabalho, gargalo, algo que sempre atrasa)?
            Registre abaixo com a origem — é assim que a empresa começa a aprender.
          </p>
        )}
      </ul>

      <details className="mt-3 rounded-lg border border-neutral-200 bg-white p-4">
        <summary className="cursor-pointer text-sm font-medium">+ Registrar insight</summary>
        <div className="mt-3 space-y-2">
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Título (ex: retrabalho recorrente na aprovação)"
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
            />
            <input
              value={origem}
              onChange={(e) => setOrigem(e.target.value)}
              placeholder="Origem (ex: projeto ACME, etapa Revisão)"
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
            />
          </div>
          <textarea
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Descrição (opcional)"
            rows={2}
            className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
          />
          {erro && <p className="text-xs text-red-600">{erro}</p>}
          <button
            onClick={salvar}
            disabled={!titulo.trim() || !origem.trim()}
            className="rounded bg-black px-4 py-1.5 text-sm font-medium text-white disabled:opacity-40"
          >
            Salvar
          </button>
        </div>
      </details>
    </div>
  );
}

function Numero({
  rotulo,
  valor,
  detalhe,
  cor,
  menor,
}: {
  rotulo: string;
  valor: string;
  detalhe?: string;
  cor: string;
  menor?: boolean;
}) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{rotulo}</p>
      <p className={`mt-2 font-semibold ${menor ? "text-2xl" : "text-4xl"} ${cor}`}>{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-neutral-500">{detalhe}</p>}
    </section>
  );
}

function formatarHoras(horas: number): string {
  if (horas < 1) return `${Math.round(horas * 60)}min`;
  if (horas < 48) return `${Math.round(horas)}h`;
  return `${Math.round(horas / 24)} dias`;
}
