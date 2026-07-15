"use client";

// Wizard inicial (Experience OS, PRD §12, Sprint 1): "menos de 5 minutos".
// É aqui que a Narrativa Operacional nasce — texto livre, do jeito da empresa,
// salvo no método. Quando o Hermes chegar (fase 2), ele não pergunta de novo:
// o contexto histórico já existe. Uma decisão por tela, sem formulário longo.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { useUsuario } from "../usuario";

const EXEMPLO_NARRATIVA = `Somos uma agência.
Recebemos o briefing.
Criamos o layout.
O cliente aprova.
Desenvolvemos.
Publicamos.`;

const EXEMPLO_PROPOSITO =
  "Transformar um briefing aprovado em um site publicado, validado pelo cliente e pronto para gerar negócios.";

export default function Comecar() {
  const { usuario } = useUsuario();
  const router = useRouter();
  const modelos = useQuery(api.fluxos.listarModelos);
  const criar = useMutation(api.fluxos.criar);
  const criarDeModelo = useMutation(api.fluxos.criarDeModelo);

  const [passo, setPasso] = useState(0);
  const [narrativa, setNarrativa] = useState("");
  const [nome, setNome] = useState("");
  const [proposito, setProposito] = useState("");
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState<string | null>(null);

  const ehGestor = usuario?.papel === "gestor" || usuario?.papel === "admin";
  if (usuario && !ehGestor) {
    return (
      <p className="text-sm text-neutral-500">
        Essa configuração é feita pelo gestor. Sua tela de trabalho é o{" "}
        <Link href="/" className="underline">
          Início
        </Link>
        .
      </p>
    );
  }

  const identidade = {
    nome: nome.trim(),
    proposito: proposito.trim() || undefined,
    narrativa: narrativa.trim() || undefined,
  };

  const concluirComModelo = async (chave: string) => {
    setErro("");
    setCriando(chave);
    try {
      await criarDeModelo({ modelo: chave, ...identidade });
      router.push("/fluxos");
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao criar o método");
      setCriando(null);
    }
  };

  const concluirDoZero = async () => {
    setErro("");
    setCriando("zero");
    try {
      await criar(identidade);
      router.push("/fluxos");
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao criar o método");
      setCriando(null);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6 pt-8">
      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
        Passo {passo + 1} de 4
      </p>

      {passo === 0 && (
        <Passo
          titulo="Vamos colocar sua operação para funcionar."
          descricao="Você conta como sua empresa trabalha — o sistema transforma isso em um método que conduz a equipe sozinho. Menos de 5 minutos, e dá para ajustar tudo depois."
        >
          <BotaoPrincipal onClick={() => setPasso(1)}>COMEÇAR</BotaoPrincipal>
        </Passo>
      )}

      {passo === 1 && (
        <Passo
          titulo="Como sua empresa trabalha?"
          descricao="Escreva do seu jeito, como contaria para alguém que entrou hoje. Isso vira a Narrativa Operacional do método: fica salva, editável e sempre à vista de quem executa."
        >
          <textarea
            value={narrativa}
            onChange={(e) => setNarrativa(e.target.value)}
            rows={7}
            placeholder={EXEMPLO_NARRATIVA}
            className="w-full rounded border border-neutral-300 bg-white p-3 text-sm leading-relaxed"
            autoFocus
          />
          <Navegacao
            aoVoltar={() => setPasso(0)}
            aoAvancar={() => setPasso(2)}
            avancarHabilitado={narrativa.trim().length > 0}
          />
        </Passo>
      )}

      {passo === 2 && (
        <Passo
          titulo="Qual resultado esse jeito de trabalhar produz?"
          descricao="Dê um nome ao método e diga o que ele existe para entregar. Quem executa não monta etapas — entende o resultado que está construindo."
        >
          <div>
            <label className="mb-1 block text-sm font-medium">Nome do método</label>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Criação de Website"
              className="w-full rounded border border-neutral-300 bg-white px-3 py-2.5 text-sm"
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Propósito</label>
            <textarea
              value={proposito}
              onChange={(e) => setProposito(e.target.value)}
              rows={3}
              placeholder={EXEMPLO_PROPOSITO}
              className="w-full rounded border border-neutral-300 bg-white p-3 text-sm"
            />
          </div>
          <Navegacao
            aoVoltar={() => setPasso(1)}
            aoAvancar={() => setPasso(3)}
            avancarHabilitado={nome.trim().length > 0}
          />
        </Passo>
      )}

      {passo === 3 && (
        <Passo
          titulo="Por onde as etapas começam?"
          descricao="Um modelo pronto coloca sua operação para rodar agora — as etapas são suas, edite à vontade. Ou monte do zero no editor."
        >
          <div className="space-y-2">
            {(modelos ?? []).map((m) => (
              <button
                key={m.chave}
                onClick={() => concluirComModelo(m.chave)}
                disabled={criando !== null}
                className="w-full rounded-lg border border-neutral-200 bg-white p-4 text-left hover:border-neutral-400 disabled:opacity-40"
              >
                <p className="text-sm font-semibold">
                  {criando === m.chave ? "Criando seu método…" : `Começar com "${m.nome}"`}
                </p>
                <p className="mt-1 text-xs text-neutral-500">{m.etapas.join(" → ")}</p>
              </button>
            ))}
            <button
              onClick={concluirDoZero}
              disabled={criando !== null}
              className="w-full rounded-lg border border-dashed border-neutral-300 bg-white p-4 text-left text-sm text-neutral-600 hover:border-neutral-400 hover:text-black disabled:opacity-40"
            >
              {criando === "zero" ? "Criando seu método…" : "Montar as etapas do zero"}
            </button>
          </div>
          {erro && <p className="text-sm text-red-600">{erro}</p>}
          <button
            onClick={() => setPasso(2)}
            className="text-sm text-neutral-500 hover:text-black"
          >
            ← Voltar
          </button>
        </Passo>
      )}
    </div>
  );
}

function Passo({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">{titulo}</h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-500">{descricao}</p>
      </div>
      {children}
    </div>
  );
}

function BotaoPrincipal({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full rounded bg-black py-3 font-semibold text-white hover:bg-neutral-800"
    >
      {children}
    </button>
  );
}

function Navegacao({
  aoVoltar,
  aoAvancar,
  avancarHabilitado,
}: {
  aoVoltar: () => void;
  aoAvancar: () => void;
  avancarHabilitado: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <button onClick={aoVoltar} className="text-sm text-neutral-500 hover:text-black">
        ← Voltar
      </button>
      <button
        onClick={aoAvancar}
        disabled={!avancarHabilitado}
        className="rounded bg-black px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
      >
        Continuar →
      </button>
    </div>
  );
}
