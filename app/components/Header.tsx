"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { useUsuario } from "../usuario";

const PAPEIS: Record<string, string> = {
  vendas: "Vendas",
  cs: "CS",
  implantacao: "Implantação",
  gestor: "Gestor",
  admin: "Admin",
};

export function Header() {
  const { usuario } = useUsuario();
  const pathname = usePathname();
  const ehGestor = usuario?.papel === "gestor" || usuario?.papel === "admin";

  const aba = (href: string, rotulo: string) => (
    <Link
      href={href}
      className={`rounded px-3 py-1.5 text-sm font-medium ${
        pathname === href ? "bg-black text-white" : "text-neutral-600 hover:bg-neutral-100"
      }`}
    >
      {rotulo}
    </Link>
  );

  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        {/* Renomeação Experience OS (PRD §12, Sprint 1): rotas mantidas,
            rótulos falam a língua de quem trabalha, não a do sistema. */}
        <nav className="flex gap-1">
          {aba("/", "Início")}
          {aba("/clientes", "Em andamento")}
          {ehGestor && aba("/fluxos", "Como Trabalhamos")}
          {ehGestor && aba("/pessoas", "Equipe")}
          {ehGestor && aba("/indicadores", "Saúde da Operação")}
        </nav>
        <div className="flex items-center gap-3">
          {usuario && (
            <span className="text-sm text-neutral-600">
              {usuario.nome.split(" ")[0]}
              <span className="text-neutral-400"> · {PAPEIS[usuario.papel] ?? usuario.papel}</span>
            </span>
          )}
          <UserButton />
        </div>
      </div>
    </header>
  );
}
