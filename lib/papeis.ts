// Papéis operacionais que qualquer pessoa pode assumir sozinha ao entrar
// com o código da empresa. "gestor" e "admin" só são atribuídos por um
// gestor existente (módulo Pessoas) — evita autopromoção.
export const PAPEIS_OPERACIONAIS = [
  { valor: "vendas", rotulo: "Vendas" },
  { valor: "cs", rotulo: "CS" },
  { valor: "implantacao", rotulo: "Implantação" },
] as const;

export const TODOS_PAPEIS = [
  ...PAPEIS_OPERACIONAIS,
  { valor: "gestor", rotulo: "Gestor" },
  { valor: "admin", rotulo: "Admin" },
] as const;

export function rotuloPapel(papel: string): string {
  return TODOS_PAPEIS.find((p) => p.valor === papel)?.rotulo ?? papel;
}
