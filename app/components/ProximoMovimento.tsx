"use client";

// Princípio da Continuidade (PRD §3.9): nenhuma tela termina em estado
// passivo. Este cartão é o "Próximo Movimento" — a próxima ação natural do
// contexto, derivada do estado do sistema, sem IA. O usuário não pensa;
// apenas continua.
import Link from "next/link";

export function ProximoMovimento({
  titulo,
  descricao,
  acao,
  href,
}: {
  titulo: string;
  descricao: string;
  acao: string;
  href: string;
}) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
        Próximo movimento
      </p>
      <p className="mt-2 text-lg font-semibold">{titulo}</p>
      <p className="mt-1 text-sm text-neutral-500">{descricao}</p>
      <Link
        href={href}
        className="mt-4 inline-block rounded bg-black px-6 py-3 font-semibold text-white hover:bg-neutral-800"
      >
        {acao}
      </Link>
    </div>
  );
}
