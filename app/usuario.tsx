"use client";

// Usuário do app vinculado à sessão Clerk. No primeiro login:
// - se o e-mail foi convidado por um gestor (módulo Pessoas), vincula direto.
// - senão, mostra a tela de onboarding: criar empresa OU entrar com código
//   (autocadastro — cada pessoa nova se cadastra sozinha, sem intervenção
//   manual do gestor a cada contratação).
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { Doc } from "@/convex/_generated/dataModel";
import { PAPEIS_OPERACIONAIS } from "@/lib/papeis";

const Contexto = createContext<{ usuario: Doc<"usuarios"> | null }>({ usuario: null });

export function UsuarioProvider({ children }: { children: React.ReactNode }) {
  const usuario = useQuery(api.usuarios.atual);
  const garantir = useMutation(api.usuarios.garantir);
  const [vinculando, setVinculando] = useState(true);
  const tentou = useRef(false);

  useEffect(() => {
    if (usuario === undefined) return;
    if (usuario !== null) {
      setVinculando(false);
      return;
    }
    if (!tentou.current) {
      tentou.current = true;
      garantir().finally(() => setVinculando(false));
    }
  }, [usuario, garantir]);

  if (usuario === undefined || vinculando) {
    return <p className="p-8 text-center text-neutral-400">Carregando…</p>;
  }

  if (usuario === null) {
    return <Onboarding />;
  }

  return <Contexto.Provider value={{ usuario }}>{children}</Contexto.Provider>;
}

function Onboarding() {
  const [modo, setModo] = useState<"escolher" | "criar" | "entrar">("escolher");

  if (modo === "criar") return <CriarEmpresa aoVoltar={() => setModo("escolher")} />;
  if (modo === "entrar") return <EntrarComCodigo aoVoltar={() => setModo("escolher")} />;

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-4">
        <div>
          <h1 className="text-xl font-semibold">Bem-vindo.</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Nenhum convite encontrado para o seu e-mail. Escolha como continuar.
          </p>
        </div>
        <button
          onClick={() => setModo("entrar")}
          className="w-full rounded border border-neutral-300 bg-white py-3 text-left text-sm"
        >
          <span className="font-medium">Tenho um código de empresa</span>
          <br />
          <span className="text-neutral-500">Minha equipe já usa o sistema</span>
        </button>
        <button
          onClick={() => setModo("criar")}
          className="w-full rounded border border-neutral-300 bg-white py-3 text-left text-sm"
        >
          <span className="font-medium">Criar uma empresa nova</span>
          <br />
          <span className="text-neutral-500">Sou o primeiro a configurar</span>
        </button>
      </div>
    </div>
  );
}

function CriarEmpresa({ aoVoltar }: { aoVoltar: () => void }) {
  const criar = useMutation(api.empresas.criarComGestor);
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const confirmar = async () => {
    setErro("");
    setEnviando(true);
    try {
      await criar({ nome });
      // A query `usuarios.atual` volta a rodar sozinha e destrava a tela.
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao criar empresa");
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-4">
        <button onClick={aoVoltar} className="text-sm text-neutral-500 hover:text-black">
          ← Voltar
        </button>
        <div>
          <h1 className="text-xl font-semibold">Criar empresa</h1>
          <p className="mt-1 text-sm text-neutral-500">Você vira o administrador.</p>
        </div>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && confirmar()}
          placeholder="Nome da empresa"
          className="w-full rounded border border-neutral-300 px-3 py-2.5 text-sm"
          autoFocus
        />
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <button
          onClick={confirmar}
          disabled={enviando || !nome.trim()}
          className="w-full rounded bg-black py-2.5 text-sm font-semibold text-white disabled:opacity-40"
        >
          {enviando ? "Criando…" : "Criar empresa"}
        </button>
      </div>
    </div>
  );
}

function EntrarComCodigo({ aoVoltar }: { aoVoltar: () => void }) {
  const entrar = useMutation(api.empresas.entrarComCodigo);
  const perguntarHermes = useAction(api.hermes.sugerirFuncao);
  const [codigo, setCodigo] = useState("");
  const [papel, setPapel] = useState<string>(PAPEIS_OPERACIONAIS[0].valor);
  const [descricao, setDescricao] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [pensando, setPensando] = useState(false);
  const [sugestao, setSugestao] = useState<{ papel: string; descricao: string } | null>(null);

  const codigoValido = useQuery(
    api.empresas.buscarPorCodigo,
    codigo.trim().length >= 4 ? { codigo: codigo.trim() } : "skip"
  );

  const perguntar = async () => {
    setErro("");
    setSugestao(null);
    setPensando(true);
    try {
      const resultado = await perguntarHermes({ descricaoLivre: descricao });
      setSugestao(resultado);
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Hermes não respondeu agora");
    } finally {
      setPensando(false);
    }
  };

  const usarSugestao = () => {
    if (!sugestao) return;
    setPapel(sugestao.papel);
    setDescricao(sugestao.descricao);
    setSugestao(null);
  };

  const confirmar = async () => {
    setErro("");
    setEnviando(true);
    try {
      await entrar({ codigo: codigo.trim(), papel, descricao: descricao.trim() || undefined });
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao entrar na empresa");
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-4">
        <button onClick={aoVoltar} className="text-sm text-neutral-500 hover:text-black">
          ← Voltar
        </button>
        <div>
          <h1 className="text-xl font-semibold">Entrar com código</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Peça o código para o gestor da sua empresa (fica na tela Pessoas).
          </p>
        </div>

        <div>
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Código da empresa"
            className="w-full rounded border border-neutral-300 px-3 py-2.5 text-sm"
            autoFocus
          />
          {codigo.trim().length >= 4 && (
            <p className="mt-1 text-xs">
              {codigoValido === undefined ? (
                <span className="text-neutral-400">verificando…</span>
              ) : codigoValido ? (
                <span className="text-green-700">✓ {codigoValido.nome}</span>
              ) : (
                <span className="text-red-600">Código não encontrado</span>
              )}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">O que você faz? (opcional)</label>
          <textarea
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            rows={2}
            placeholder="Ex: Cuido de fechar negócio com cliente novo e apresentar proposta"
            className="w-full rounded border border-neutral-300 px-3 py-2.5 text-sm"
          />
          <button
            onClick={perguntar}
            disabled={pensando || !descricao.trim()}
            className="mt-1.5 text-xs font-medium text-neutral-600 underline hover:text-black disabled:opacity-40"
          >
            {pensando ? "Hermes está pensando…" : "✨ Perguntar ao Hermes qual é minha função"}
          </button>
        </div>

        {sugestao && (
          <div className="space-y-2 rounded border border-neutral-300 bg-neutral-50 p-3 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Hermes sugere
            </p>
            <p>
              Função: <b>{PAPEIS_OPERACIONAIS.find((p) => p.valor === sugestao.papel)?.rotulo}</b>
            </p>
            <p className="text-neutral-700">"{sugestao.descricao}"</p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setSugestao(null)}
                className="flex-1 rounded border border-neutral-300 bg-white py-1.5 text-xs"
              >
                Prefiro escrever eu mesmo
              </button>
              <button
                onClick={usarSugestao}
                className="flex-1 rounded bg-black py-1.5 text-xs font-medium text-white"
              >
                Usar essa sugestão
              </button>
            </div>
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium">Sua função</label>
          <select
            value={papel}
            onChange={(e) => setPapel(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3 py-2.5 text-sm"
          >
            {PAPEIS_OPERACIONAIS.map((p) => (
              <option key={p.valor} value={p.valor}>
                {p.rotulo}
              </option>
            ))}
          </select>
        </div>

        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <button
          onClick={confirmar}
          disabled={enviando || !codigoValido}
          className="w-full rounded bg-black py-2.5 text-sm font-semibold text-white disabled:opacity-40"
        >
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </div>
    </div>
  );
}

export function useUsuario() {
  return useContext(Contexto);
}
