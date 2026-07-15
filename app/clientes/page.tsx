"use client";

// Módulo Clientes (PRD §4): quem está sendo atendido, onde está cada processo,
// e a linha do tempo de auditoria (o "respaldo").
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useUsuario } from "../usuario";
import { infoPrazo } from "@/lib/prazo";

export default function Clientes() {
  const { usuario } = useUsuario();
  const clientes = useQuery(api.clientes.listar);
  const fluxosAtivos = useQuery(api.fluxos.listarAtivos);
  const criar = useMutation(api.clientes.criarEIniciar);

  const [nome, setNome] = useState("");
  const [fluxoId, setFluxoId] = useState<Id<"fluxos"> | "">("");
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);

  const fluxoEscolhido = fluxoId || fluxosAtivos?.[0]?._id || "";

  const adicionar = async () => {
    if (!usuario || !fluxoEscolhido) return;
    setErro("");
    setCriando(true);
    try {
      await criar({ nome, fluxoId: fluxoEscolhido as Id<"fluxos"> });
      setNome("");
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao criar cliente");
    } finally {
      setCriando(false);
    }
  };

  if (fluxosAtivos?.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Em andamento</h1>
        <p className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-600">
          Antes do primeiro projeto, a empresa precisa de um método. Defina o seu em{" "}
          <Link href="/comecar" className="font-medium underline">
            5 minutos guiados
          </Link>{" "}
          ou monte em{" "}
          <Link href="/fluxos" className="underline">
            Como Trabalhamos
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Em andamento</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Quem está sendo atendido e em que ponto cada projeto está.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && adicionar()}
          placeholder="Nome do novo cliente"
          className="flex-1 rounded border border-neutral-300 bg-white px-3 py-2.5 text-sm"
        />
        {(fluxosAtivos?.length ?? 0) > 1 && (
          <select
            value={fluxoEscolhido}
            onChange={(e) => setFluxoId(e.target.value as Id<"fluxos">)}
            className="rounded border border-neutral-300 bg-white px-3 py-2.5 text-sm"
          >
            {fluxosAtivos?.map((f) => (
              <option key={f._id} value={f._id}>
                {f.nome}
              </option>
            ))}
          </select>
        )}
        <button
          onClick={adicionar}
          disabled={criando || !nome.trim() || !fluxoEscolhido}
          className="rounded bg-black px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
        >
          {criando ? "Iniciando…" : "Iniciar processo"}
        </button>
      </div>
      {erro && <p className="text-sm text-red-600">{erro}</p>}

      <ul className="space-y-3">
        {(clientes ?? []).map((c) => (
          <CartaoCliente key={c._id} cliente={c} />
        ))}
      </ul>
      {clientes?.length === 0 && (
        <div className="rounded-lg border border-neutral-200 bg-white p-6 text-center text-sm">
          <p className="font-medium">Seu primeiro projeto começa aqui.</p>
          <p className="mt-1 text-neutral-500">
            Dê um nome ao cliente acima e inicie — o método assume a condução: cria a primeira
            entrega, escolhe o responsável e calcula o prazo.
          </p>
        </div>
      )}
    </div>
  );
}

type ClienteComProcessos = NonNullable<
  ReturnType<typeof useQuery<typeof api.clientes.listar>>
>[number];

function CartaoCliente({ cliente }: { cliente: ClienteComProcessos }) {
  const [aberto, setAberto] = useState<Id<"processos"> | null>(null);

  return (
    <li className="rounded-lg border border-neutral-200 bg-white p-4">
      <p className="font-semibold">{cliente.nome}</p>
      {cliente.processos.map((p) => (
        <div key={p.processoId} className="mt-2 text-sm">
          <div className="flex items-center justify-between">
            <span>
              {p.fluxoNome} —{" "}
              {p.status === "concluido" ? (
                <b className="text-green-700">Concluído ✓</b>
              ) : (
                <>
                  etapa <b>{p.etapaAtual}/{p.totalEtapas}</b>
                  {p.responsavelAtual && p.entregaAtivaId && (
                    <span className="text-neutral-500">
                      {" "}
                      · com{" "}
                      <Link href={`/entrega/${p.entregaAtivaId}`} className="underline hover:text-black">
                        {p.responsavelAtual}
                      </Link>
                    </span>
                  )}
                </>
              )}
            </span>
            <button
              onClick={() => setAberto(aberto === p.processoId ? null : p.processoId)}
              className="text-xs text-neutral-500 underline hover:text-black"
            >
              {aberto === p.processoId ? "fechar história" : "história do projeto"}
            </button>
          </div>
          <SaudeDoProjeto processo={p} />
          <BarraProgresso atual={p.status === "concluido" ? p.totalEtapas : p.etapaAtual - 1} total={p.totalEtapas} />
          {aberto === p.processoId && <HistoriaDoProjeto processoId={p.processoId} />}
        </div>
      ))}
    </li>
  );
}

// Cartão de saúde (PRD §12, Sprint 2): "este projeto está saudável" — 100%
// derivado do estado atual (status + prazo da entrega ativa). Sem IA. É o
// que transmite segurança em 5 segundos.
function SaudeDoProjeto({
  processo,
}: {
  processo: { status: string; prazoEm: number | null; etapaAtualNome: string | null };
}) {
  if (processo.status !== "em_andamento" || !processo.prazoEm) return null;
  const prazo = infoPrazo(processo.prazoEm);
  const marco = processo.etapaAtualNome ?? "próxima etapa";

  const estilo = {
    verde: "border-green-700 text-green-700",
    amarelo: "border-yellow-600 text-yellow-600",
    vermelho: "border-red-600 text-red-600",
  }[prazo.cor];

  return (
    <p className={`mt-2 rounded border-l-4 bg-neutral-50 p-2 text-xs font-medium ${estilo}`}>
      {prazo.cor === "verde" &&
        `Este projeto está saudável. Nenhum risco identificado. Próximo marco: ${marco} — ${prazo.texto.toLowerCase()}.`}
      {prazo.cor === "amarelo" && `Atenção ao prazo. Próximo marco: ${marco} — ${prazo.texto.toLowerCase()}.`}
      {prazo.cor === "vermelho" && `Este projeto precisa de atenção: ${marco} — ${prazo.texto.toLowerCase()}.`}
    </p>
  );
}

function BarraProgresso({ atual, total }: { atual: number; total: number }) {
  const pct = total > 0 ? Math.round((atual / total) * 100) : 0;
  return (
    <div className="mt-1.5 h-1.5 w-full rounded bg-neutral-200">
      <div className="h-1.5 rounded bg-green-700" style={{ width: `${pct}%` }} />
    </div>
  );
}

// História do Projeto (PRD §12, Sprint 2): a mesma auditoria de sempre —
// `eventos` continua sendo a fonte —, mas contada como narrativa, agrupada
// por dia. "Linha do tempo" todo software tem; história é o que aconteceu.
function HistoriaDoProjeto({ processoId }: { processoId: Id<"processos"> }) {
  const eventos = useQuery(api.clientes.linhaDoTempo, { processoId });
  if (!eventos) return <p className="mt-2 text-xs text-neutral-400">Carregando…</p>;

  let diaAnterior = "";
  return (
    <div className="mt-3 space-y-1">
      <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
        História do projeto
      </p>
      {eventos.map((e) => {
        const dia = rotuloDoDia(e._creationTime);
        const mostraDia = dia !== diaAnterior;
        diaAnterior = dia;
        return (
          <div key={e._id}>
            {mostraDia && (
              <p className="mt-2 text-xs font-semibold text-neutral-500">{dia}</p>
            )}
            <p className="border-l-2 border-neutral-200 py-1 pl-3 text-xs text-neutral-700">
              <b>{e.autorNome}</b> — {e.dados}
              <span className="text-neutral-400">
                {" "}
                ·{" "}
                {new Date(e._creationTime).toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </p>
          </div>
        );
      })}
    </div>
  );
}

function rotuloDoDia(ts: number): string {
  const dia = new Date(ts);
  const hoje = new Date();
  const ontem = new Date(hoje);
  ontem.setDate(hoje.getDate() - 1);
  const mesmoDia = (a: Date, b: Date) =>
    a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  if (mesmoDia(dia, hoje)) return "Hoje";
  if (mesmoDia(dia, ontem)) return "Ontem";
  return dia.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}
