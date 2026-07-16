# Dependências — Sistema Operacional de Entregas

> Gerado pelo Reversa Scout em 2026-07-15. Versões instaladas extraídas do `package-lock.json` (🟢 CONFIRMADO).

## Dependências de produção

| Pacote | Declarado (package.json) | Instalado (lock) | Papel |
|---|---|---|---|
| `next` | ^15.4.0 | **15.5.20** | Framework fullstack (App Router, RSC) |
| `react` | ^19.1.0 | **19.2.7** | UI |
| `react-dom` | ^19.1.0 | 19.2.7 | Renderização |
| `convex` | ^1.27.0 | **1.42.1** | Backend: banco reativo, mutations, crons, storage |
| `@clerk/nextjs` | ^7.5.17 | **7.5.17** | Autenticação, sessões, RBAC |
| `@clerk/localizations` | ^4.13.2 | 4.13.x | Interface do Clerk em pt-BR |

## Dependências de desenvolvimento

| Pacote | Declarado | Instalado | Papel |
|---|---|---|---|
| `typescript` | ^5.8.0 | **5.9.3** | Tipagem |
| `tailwindcss` | ^4.1.0 | **4.3.2** | CSS utilitário (config CSS-first, sem tailwind.config) |
| `@tailwindcss/postcss` | ^4.1.0 | 4.x | Plugin PostCSS do Tailwind 4 |
| `@types/node` / `@types/react` / `@types/react-dom` | ^22 / ^19.1 / ^19.1 | — | Tipos |

## Análise

- **Stack enxuta de propósito**: 6 dependências de produção, zero bibliotecas de UI (sem shadcn, sem MUI), zero state-managers (o Convex cumpre esse papel com queries reativas), zero ORM (Convex é o banco). Alinhado à Regra de Ouro do PRD ("nenhuma funcionalidade pode aumentar a complexidade").
- **Tudo em versões atuais** (Next 15, React 19, Tailwind 4, Convex 1.42) — nenhuma dependência legada ou deprecada. 🟢
- **Ausências notáveis** (decisões, não esquecimentos — exceto testes):
  - Framework de testes: 🔴 ausente, apesar do plano de testes do PRD §11
  - SDK da Anthropic (`@anthropic-ai/sdk`): ausente — o Hermes (fase 2) presumivelmente chama a API via `fetch` em Convex Action, ou ainda não foi conectado. 🟡 confirmar no Archaeologist
  - Biblioteca de e-mail: ausente — notificação por e-mail (PRD fase 1) possivelmente não implementada. 🟡 confirmar
- **Vínculo de segredos** (`.env.example`): `CONVEX_DEPLOY_KEY`, `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
