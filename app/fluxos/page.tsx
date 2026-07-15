"use client";

// Módulo Fluxos (PRD §4): o gestor desenha o processo da própria empresa.
// É isso que torna o produto genérico para qualquer empresa, sem código.
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { TODOS_PAPEIS as PAPEIS } from "@/lib/papeis";

export default function Fluxos() {
  const fluxos = useQuery(api.fluxos.listar);
  const modelos = useQuery(api.fluxos.listarModelos);
  const criar = useMutation(api.fluxos.criar);
  const criarDeModelo = useMutation(api.fluxos.criarDeModelo);
  const alternarAtivo = useMutation(api.fluxos.alternarAtivo);

  const [nomeNovoFluxo, setNomeNovoFluxo] = useState("");
  const [expandido, setExpandido] = useState<Id<"fluxos"> | null>(null);
  const [erro, setErro] = useState("");
  const [criandoModelo, setCriandoModelo] = useState<string | null>(null);

  const criarFluxo = async () => {
    setErro("");
    try {
      const id = await criar({ nome: nomeNovoFluxo });
      setNomeNovoFluxo("");
      setExpandido(id);
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao criar fluxo");
    }
  };

  const usarModelo = async (chave: string) => {
    setErro("");
    setCriandoModelo(chave);
    try {
      const id = await criarDeModelo({ modelo: chave });
      setExpandido(id);
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao criar do modelo");
    } finally {
      setCriandoModelo(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Como Trabalhamos</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Cada método é um jeito de trabalhar da sua empresa (Onboarding, Suporte, Criação de
          Site…). Defina o propósito e as etapas — o sistema conduz sozinho a partir daqui.
        </p>
      </div>

      {fluxos?.length === 0 && (
        <div>
          <div className="mb-4 rounded-lg border border-neutral-200 bg-white p-4">
            <p className="text-sm font-semibold">Seu primeiro método nasce aqui.</p>
            <p className="mt-1 text-sm text-neutral-500">
              O caminho mais rápido é o assistente guiado — você conta como trabalha, ele monta
              o método.{" "}
              <Link href="/comecar" className="font-medium underline">
                Começar em 5 minutos
              </Link>
            </p>
          </div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Ou comece com um modelo pronto
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {(modelos ?? []).map((m) => (
              <button
                key={m.chave}
                onClick={() => usarModelo(m.chave)}
                disabled={criandoModelo !== null}
                className="rounded-lg border border-neutral-200 bg-white p-4 text-left hover:border-neutral-400 disabled:opacity-40"
              >
                <p className="text-sm font-semibold">{m.nome}</p>
                <p className="mt-1 text-xs text-neutral-500">{m.etapas.join(" → ")}</p>
                <p className="mt-2 text-xs font-medium underline">
                  {criandoModelo === m.chave ? "Criando…" : "Usar modelo"}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <input
          value={nomeNovoFluxo}
          onChange={(e) => setNomeNovoFluxo(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && criarFluxo()}
          placeholder={
            fluxos?.length === 0
              ? "Ou crie um fluxo do zero (ex: Onboarding)"
              : "Nome do novo fluxo (ex: Onboarding)"
          }
          className="flex-1 rounded border border-neutral-300 bg-white px-3 py-2.5 text-sm"
        />
        <button
          onClick={criarFluxo}
          disabled={!nomeNovoFluxo.trim()}
          className="rounded bg-black px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
        >
          Criar fluxo
        </button>
      </div>
      {erro && <p className="text-sm text-red-600">{erro}</p>}

      <div className="space-y-3">
        {(fluxos ?? []).map((f) => (
          <div key={f._id} className="rounded-lg border border-neutral-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{f.nome}</p>
                {f.proposito && <p className="mt-0.5 text-sm text-neutral-600">{f.proposito}</p>}
                <p className="mt-0.5 text-xs text-neutral-500">
                  v{f.versao} · {f.etapas.length} etapa{f.etapas.length !== 1 && "s"} ·{" "}
                  {f.ativo ? <span className="text-green-700">ativo</span> : "inativo"}
                </p>
              </div>
              <div className="flex gap-3 text-xs">
                <button
                  onClick={() => setExpandido(expandido === f._id ? null : f._id)}
                  className="text-neutral-500 underline hover:text-black"
                >
                  {expandido === f._id ? "fechar" : "editar etapas"}
                </button>
                <button
                  onClick={() => alternarAtivo({ fluxoId: f._id })}
                  className="text-neutral-500 underline hover:text-black"
                >
                  {f.ativo ? "desativar" : "ativar"}
                </button>
              </div>
            </div>

            {/* Princípio da Continuidade (PRD §3.9): método sem etapas nunca
                é um vazio — é um convite com o próximo movimento. */}
            {f.etapas.length === 0 && expandido !== f._id && (
              <button
                onClick={() => setExpandido(f._id)}
                className="mt-3 w-full rounded border border-dashed border-neutral-300 p-3 text-left hover:border-neutral-400"
              >
                <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
                  Próximo movimento
                </p>
                <p className="mt-1 text-sm font-medium">
                  Defina a primeira etapa deste método. Leva uns 2 minutos.
                </p>
              </button>
            )}

            <SugestoesPendentes fluxoId={f._id} />

            {expandido === f._id && (
              <div className="mt-4 space-y-3 border-t border-neutral-200 pt-4">
                <IdentidadeMetodo
                  fluxoId={f._id}
                  proposito={f.proposito}
                  narrativa={f.narrativa}
                  principios={f.principios}
                />
                {f.etapas.map((e) => (
                  <EtapaCard key={e._id} etapa={e} />
                ))}
                <NovaEtapa fluxoId={f._id} proximaOrdem={f.etapas.length + 1} />
              </div>
            )}
          </div>
        ))}
      </div>

      <Conhecimento />
    </div>
  );
}

// Identidade do método (PRD §6): Propósito (o resultado que o método existe
// para produzir) e Narrativa Operacional (como a empresa descreve o próprio
// jeito de trabalhar). Vive ao lado do editor de etapas, sempre editável.
// Na fase 2, o Hermes lê a narrativa em vez de perguntar de novo.
function IdentidadeMetodo({
  fluxoId,
  proposito,
  narrativa,
  principios,
}: {
  fluxoId: Id<"fluxos">;
  proposito?: string;
  narrativa?: string;
  principios?: string[];
}) {
  const atualizar = useMutation(api.fluxos.atualizarIdentidade);
  const [editando, setEditando] = useState(false);
  const [novoProposito, setNovoProposito] = useState(proposito ?? "");
  const [novaNarrativa, setNovaNarrativa] = useState(narrativa ?? "");
  const [novosPrincipios, setNovosPrincipios] = useState((principios ?? []).join("\n"));
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    setSalvando(true);
    try {
      await atualizar({
        fluxoId,
        proposito: novoProposito,
        narrativa: novaNarrativa,
        principios: novosPrincipios.split("\n").map((p) => p.trim()).filter(Boolean),
      });
      setEditando(false);
    } finally {
      setSalvando(false);
    }
  };

  if (editando) {
    return (
      <div className="space-y-2 rounded border border-neutral-300 bg-neutral-50 p-3">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Propósito
          </label>
          <textarea
            value={novoProposito}
            onChange={(e) => setNovoProposito(e.target.value)}
            rows={2}
            placeholder="O resultado que este método existe para produzir. Ex: transformar um briefing aprovado em um site publicado, validado pelo cliente."
            className="w-full rounded border border-neutral-300 bg-white p-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Narrativa Operacional
          </label>
          <textarea
            value={novaNarrativa}
            onChange={(e) => setNovaNarrativa(e.target.value)}
            rows={5}
            placeholder="Como sua empresa trabalha, contado do seu jeito. Ex: Somos uma agência. Recebemos o briefing. Criamos o layout. O cliente aprova…"
            className="w-full rounded border border-neutral-300 bg-white p-2 text-sm leading-relaxed"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Princípios (um por linha)
          </label>
          <textarea
            value={novosPrincipios}
            onChange={(e) => setNovosPrincipios(e.target.value)}
            rows={4}
            placeholder={
              "Sempre deixar contexto.\nNunca concluir sem validar.\nToda decisão importante é registrada."
            }
            className="w-full rounded border border-neutral-300 bg-white p-2 text-sm leading-relaxed"
          />
        </div>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setEditando(false)}
            className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs"
          >
            Cancelar
          </button>
          <button
            onClick={salvar}
            disabled={salvando}
            className="rounded bg-black px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
          >
            {salvando ? "Salvando…" : "Salvar"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded border border-neutral-200 bg-neutral-50 p-3 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Propósito
            </p>
            {proposito ? (
              <p className="mt-0.5">{proposito}</p>
            ) : (
              <p className="mt-0.5 text-neutral-400">
                Qual resultado este método existe para produzir? Defina — quem executa entende o
                que está construindo.
              </p>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Narrativa Operacional
            </p>
            {narrativa ? (
              <p className="mt-0.5 whitespace-pre-line text-neutral-700">{narrativa}</p>
            ) : (
              <p className="mt-0.5 text-neutral-400">
                Conte como sua empresa trabalha, do seu jeito. Fica guardado no método — e vira
                contexto para tudo que vem depois.
              </p>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Princípios
            </p>
            {principios && principios.length > 0 ? (
              <ul className="mt-0.5 space-y-0.5">
                {principios.map((p, i) => (
                  <li key={i} className="border-l-2 border-black pl-2 text-neutral-700">
                    {p}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-0.5 text-neutral-400">
                Poucas frases que valem para tudo. Ex: sempre deixar contexto; nunca concluir sem
                validar. O Hermes vai checar cada sugestão contra elas.
              </p>
            )}
          </div>
        </div>
        <button
          onClick={() => {
            setNovoProposito(proposito ?? "");
            setNovaNarrativa(narrativa ?? "");
            setEditando(true);
          }}
          className="shrink-0 text-xs text-neutral-500 underline hover:text-black"
        >
          editar
        </button>
      </div>
    </div>
  );
}

// Conhecimento da empresa (PRD §2): aprendizados que sobrevivem aos projetos.
// Nasce da conclusão de entregas; o gestor também registra avulso e cura a
// biblioteca (conhecimento desatualizado atrapalha em vez de acelerar).
function Conhecimento() {
  const conhecimentos = useQuery(api.conhecimentos.listar);
  const registrar = useMutation(api.conhecimentos.registrar);
  const remover = useMutation(api.conhecimentos.remover);

  const [titulo, setTitulo] = useState("");
  const [categoria, setCategoria] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [erro, setErro] = useState("");

  const salvar = async () => {
    setErro("");
    try {
      await registrar({ titulo, conteudo, categoria });
      setTitulo("");
      setCategoria("");
      setConteudo("");
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao registrar");
    }
  };

  return (
    <div>
      <div className="mb-3">
        <h2 className="text-lg font-semibold">Conhecimento da empresa</h2>
        <p className="text-sm text-neutral-500">
          Aprendizados registrados nas entregas. Cada um reaparece automaticamente quando a
          mesma etapa rodar em um novo processo.
        </p>
      </div>

      <ul className="space-y-2">
        {(conhecimentos ?? []).map((k) => (
          <li key={k._id} className="rounded-lg border border-neutral-200 bg-white p-3 text-sm">
            <details>
              <summary className="cursor-pointer">
                <span className="font-medium">💡 {k.titulo}</span>{" "}
                <span className="text-xs text-neutral-500">
                  · {k.categoria}
                  {k.etapaNome && ` · etapa: ${k.etapaNome}`} · {k.autorNome}
                </span>
              </summary>
              <div className="mt-2 flex items-start justify-between gap-3 pl-5">
                <p className="whitespace-pre-line text-neutral-700">{k.conteudo}</p>
                <button
                  onClick={() => remover({ conhecimentoId: k._id })}
                  className="shrink-0 text-xs text-red-600 underline"
                >
                  remover
                </button>
              </div>
            </details>
          </li>
        ))}
        {conhecimentos?.length === 0 && (
          <p className="text-sm text-neutral-500">
            Nada ainda. O primeiro aprendizado nasce ao concluir uma entrega.
          </p>
        )}
      </ul>

      <details className="mt-3 rounded-lg border border-neutral-200 bg-white p-4">
        <summary className="cursor-pointer text-sm font-medium">
          + Registrar conhecimento avulso
        </summary>
        <div className="mt-3 space-y-2">
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Título (ex: Como configurar Nginx na Hostinger)"
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
            />
            <input
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              placeholder="Categoria (ex: Infraestrutura)"
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
            />
          </div>
          <textarea
            value={conteudo}
            onChange={(e) => setConteudo(e.target.value)}
            placeholder="O aprendizado, passo a passo"
            rows={3}
            className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
          />
          {erro && <p className="text-xs text-red-600">{erro}</p>}
          <button
            onClick={salvar}
            disabled={!titulo.trim() || !conteudo.trim()}
            className="rounded bg-black px-4 py-1.5 text-sm font-medium text-white disabled:opacity-40"
          >
            Salvar
          </button>
        </div>
      </details>
    </div>
  );
}

// Métodos vivos (PRD §2): sugestões pendentes vivem junto ao método a que
// pertencem. Gestor aprova (e ajusta as etapas → nova versão) ou recusa.
function SugestoesPendentes({ fluxoId }: { fluxoId: Id<"fluxos"> }) {
  const pendentes = useQuery(api.sugestoes.pendentesDoFluxo, { fluxoId });
  const resolver = useMutation(api.sugestoes.resolver);

  if (!pendentes || pendentes.length === 0) return null;

  return (
    <div className="mt-3 space-y-2 rounded border border-yellow-600 bg-yellow-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-yellow-600">
        ⚙️ Sugestões de melhoria pendentes ({pendentes.length})
      </p>
      {pendentes.map((s) => (
        <div key={s._id} className="flex items-start justify-between gap-3 text-sm">
          <p>
            {s.texto}
            <span className="block text-xs text-neutral-500">
              {s.autorNome}
              {s.etapaNome && ` · etapa: ${s.etapaNome}`}
            </span>
          </p>
          <span className="flex shrink-0 gap-2 text-xs">
            <button
              onClick={() => resolver({ sugestaoId: s._id, aprovar: true })}
              className="font-medium text-green-700 underline"
            >
              aprovar
            </button>
            <button
              onClick={() => resolver({ sugestaoId: s._id, aprovar: false })}
              className="text-neutral-500 underline"
            >
              recusar
            </button>
          </span>
        </div>
      ))}
      <p className="text-xs text-neutral-500">
        Aprovou? Ajuste as etapas no editor — o método ganha nova versão e todo projeto novo já
        nasce melhor.
      </p>
    </div>
  );
}

type Etapa = {
  _id: Id<"etapasTemplate">;
  ordem: number;
  nome: string;
  objetivo: string;
  resultadoEsperado?: string;
  papelResponsavel: string;
  prazoHoras: number;
  camposObrigatorios: string[];
};

function EtapaCard({ etapa }: { etapa: Etapa }) {
  const remover = useMutation(api.fluxos.removerEtapa);
  return (
    <div className="rounded border border-neutral-200 p-3 text-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-medium">
            {etapa.ordem}. {etapa.nome}
          </p>
          <p className="text-neutral-600">{etapa.objetivo}</p>
          {etapa.resultadoEsperado && (
            <p className="mt-0.5 text-neutral-600">
              <b>Pronto quando:</b> {etapa.resultadoEsperado}
            </p>
          )}
          <p className="mt-1 text-xs text-neutral-500">
            Responsável: {PAPEIS.find((p) => p.valor === etapa.papelResponsavel)?.rotulo} · SLA:{" "}
            {etapa.prazoHoras}h
            {etapa.camposObrigatorios.length > 0 &&
              ` · Checklist: ${etapa.camposObrigatorios.join(", ")}`}
          </p>
        </div>
        <button
          onClick={() => remover({ etapaId: etapa._id })}
          className="text-xs text-red-600 underline"
        >
          remover
        </button>
      </div>
    </div>
  );
}

function NovaEtapa({ fluxoId, proximaOrdem }: { fluxoId: Id<"fluxos">; proximaOrdem: number }) {
  const adicionar = useMutation(api.fluxos.adicionarEtapa);
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [objetivo, setObjetivo] = useState("");
  const [resultadoEsperado, setResultadoEsperado] = useState("");
  const [comoFazer, setComoFazer] = useState("");
  const [papelResponsavel, setPapelResponsavel] = useState("vendas");
  const [prazoHoras, setPrazoHoras] = useState(24);
  const [checklist, setChecklist] = useState("");
  const [erro, setErro] = useState("");

  const salvar = async () => {
    setErro("");
    try {
      await adicionar({
        fluxoId,
        nome,
        objetivo,
        resultadoEsperado: resultadoEsperado.trim() || undefined,
        comoFazer,
        papelResponsavel,
        prazoHoras,
        camposObrigatorios: checklist.split(",").map((c) => c.trim()).filter(Boolean),
      });
      setNome("");
      setObjetivo("");
      setResultadoEsperado("");
      setComoFazer("");
      setChecklist("");
      setAberto(false);
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao adicionar etapa");
    }
  };

  if (!aberto) {
    return (
      <button
        onClick={() => setAberto(true)}
        className="w-full rounded border border-dashed border-neutral-300 py-2 text-sm text-neutral-500 hover:border-neutral-400 hover:text-black"
      >
        + Adicionar etapa {proximaOrdem}
      </button>
    );
  }

  return (
    <div className="space-y-2 rounded border border-neutral-300 p-3">
      <input
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        placeholder="Nome da etapa"
        className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
      />
      <textarea
        value={objetivo}
        onChange={(e) => setObjetivo(e.target.value)}
        placeholder="Objetivo (o resultado que precisa existir ao final)"
        rows={2}
        className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
      />
      <textarea
        value={resultadoEsperado}
        onChange={(e) => setResultadoEsperado(e.target.value)}
        placeholder="Pronto quando… (como verificar que está pronto — opcional). Ex: site responsivo, publicado em homologação, sem erros críticos."
        rows={2}
        className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
      />
      <textarea
        value={comoFazer}
        onChange={(e) => setComoFazer(e.target.value)}
        placeholder="Como chegar (passo a passo)"
        rows={3}
        className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
      />
      <div className="grid grid-cols-2 gap-2">
        <select
          value={papelResponsavel}
          onChange={(e) => setPapelResponsavel(e.target.value)}
          className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
        >
          {PAPEIS.map((p) => (
            <option key={p.valor} value={p.valor}>
              {p.rotulo}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          value={prazoHoras}
          onChange={(e) => setPrazoHoras(Number(e.target.value))}
          placeholder="Prazo (horas)"
          className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
        />
      </div>
      <input
        value={checklist}
        onChange={(e) => setChecklist(e.target.value)}
        placeholder="Checklist obrigatório, separado por vírgula (opcional)"
        className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
      />
      {erro && <p className="text-xs text-red-600">{erro}</p>}
      <div className="flex gap-2">
        <button
          onClick={() => setAberto(false)}
          className="flex-1 rounded border border-neutral-300 py-1.5 text-sm"
        >
          Cancelar
        </button>
        <button
          onClick={salvar}
          disabled={!nome.trim() || !objetivo.trim()}
          className="flex-1 rounded bg-black py-1.5 text-sm font-medium text-white disabled:opacity-40"
        >
          Salvar etapa
        </button>
      </div>
    </div>
  );
}
