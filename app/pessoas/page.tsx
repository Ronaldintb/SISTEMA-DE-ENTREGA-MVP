"use client";

// Módulo Pessoas (PRD §4): quem faz. Duas formas de entrar:
// 1. Código da empresa — a pessoa se autocadastra sozinha (papéis operacionais).
// 2. Convite por e-mail — para quando o gestor já sabe quem e quer definir
//    um papel de gestão de antemão.
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useUsuario } from "../usuario";
import { TODOS_PAPEIS, rotuloPapel } from "@/lib/papeis";

export default function Pessoas() {
  const { usuario } = useUsuario();
  const empresa = useQuery(api.empresas.minhaEmpresa);
  const pessoas = useQuery(api.usuarios.listar);
  const convidar = useMutation(api.usuarios.convidar);
  const alternarAtivo = useMutation(api.usuarios.alternarAtivo);

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [papel, setPapel] = useState("vendas");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const adicionar = async () => {
    setErro("");
    setEnviando(true);
    try {
      await convidar({ nome, email, papel });
      setNome("");
      setEmail("");
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao convidar");
    } finally {
      setEnviando(false);
    }
  };

  const copiarCodigo = () => {
    if (!empresa) return;
    navigator.clipboard.writeText(empresa.slug);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Equipe</h1>
        <p className="mt-1 text-sm text-neutral-500">Quem faz o trabalho.</p>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Código da empresa
        </p>
        <p className="mt-1 text-sm text-neutral-600">
          Compartilhe com quem for entrar — a pessoa escolhe a própria função sozinha, sem
          você precisar cadastrar nada.
        </p>
        <div className="mt-2 flex items-center gap-2">
          <code className="rounded bg-neutral-100 px-3 py-1.5 font-mono text-sm">
            {empresa?.slug ?? "…"}
          </code>
          <button
            onClick={copiarCodigo}
            className="text-xs text-neutral-500 underline hover:text-black"
          >
            {copiado ? "copiado ✓" : "copiar"}
          </button>
        </div>
      </div>

      <details className="rounded-lg border border-neutral-200 bg-white p-4">
        <summary className="cursor-pointer text-sm font-medium">
          Ou convide por e-mail (para papéis de gestão)
        </summary>
        <div className="mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nome"
              className="rounded border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail"
              type="email"
              className="rounded border border-neutral-300 px-3 py-2 text-sm"
            />
            <select
              value={papel}
              onChange={(e) => setPapel(e.target.value)}
              className="rounded border border-neutral-300 px-3 py-2 text-sm"
            >
              {TODOS_PAPEIS.filter((p) => p.valor !== "admin").map((p) => (
                <option key={p.valor} value={p.valor}>
                  {p.rotulo}
                </option>
              ))}
            </select>
          </div>
          {erro && <p className="text-sm text-red-600">{erro}</p>}
          <button
            onClick={adicionar}
            disabled={enviando || !nome.trim() || !email.trim()}
            className="rounded bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            {enviando ? "Convidando…" : "Convidar"}
          </button>
        </div>
      </details>

      <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
        {(pessoas ?? []).map((p) => (
          <li key={p._id} className="px-4 py-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">
                  {p.nome}{" "}
                  {!p.clerkId && (
                    <span className="text-xs text-neutral-400">(convite pendente)</span>
                  )}
                </p>
                <p className="text-xs text-neutral-500">
                  {p.email} · {rotuloPapel(p.papel)}
                </p>
              </div>
              {p._id !== usuario?._id && (
                <button
                  onClick={() => alternarAtivo({ usuarioId: p._id as Id<"usuarios"> })}
                  className="text-xs text-neutral-500 underline hover:text-black"
                >
                  {p.ativo ? "desativar" : "ativar"}
                </button>
              )}
            </div>
            {p.descricao && <p className="mt-1 text-xs text-neutral-600">{p.descricao}</p>}
          </li>
        ))}
      </ul>

      {pessoas?.length === 1 && (
        <p className="text-center text-sm text-neutral-500">
          Por enquanto é só você. Compartilhe o código acima — cada pessoa entra sozinha e já
          recebe as entregas do próprio papel.
        </p>
      )}
    </div>
  );
}
