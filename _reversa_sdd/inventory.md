# Inventário — Sistema Operacional de Entregas

> Gerado pelo Reversa Scout em 2026-07-15. Confiança: 🟢 CONFIRMADO (extraído diretamente do código).

## Visão geral

| Item | Valor |
|---|---|
| Tipo de sistema | Aplicação web full-stack (SaaS multi-tenant) |
| Linguagem principal | TypeScript (100% do código-fonte) |
| Framework frontend | Next.js 15 (App Router) + React 19 + Tailwind 4 |
| Backend + banco | Convex (queries reativas, mutations, crons) |
| Autenticação | Clerk (RBAC por papéis via metadata) |
| Gerenciador de pacotes | npm (package-lock.json presente) |
| Total de arquivos-fonte | 57 (excluindo node_modules, .next, gerados) |
| Linhas de código-fonte | ~5.614 (excluindo `convex/_generated/`) |
| Testes | ⚠️ **Nenhum arquivo de teste encontrado** |
| CI/CD | Ausente |
| Docker | Ausente |
| Documentação | PRD.md (documento-mestre), CLAUDE.md, README.md, 2 ADRs |

## Estrutura de pastas

```
├── app/                       # Frontend — Next.js App Router (rotas = telas)
│   ├── page.tsx               # Tela GPS (início) — 197 linhas
│   ├── layout.tsx             # Layout raiz + providers
│   ├── providers.tsx          # ClerkProvider + ConvexProviderWithClerk
│   ├── usuario.tsx            # Contexto/hooks do usuário logado — 287 linhas
│   ├── globals.css            # Tailwind 4 (CSS-first config)
│   ├── entrega/[id]/page.tsx  # Tela da Entrega (6 campos) — 473 linhas
│   ├── fluxos/page.tsx        # Editor de métodos/templates — 662 linhas
│   ├── clientes/page.tsx      # Clientes e processos — 253 linhas
│   ├── pessoas/page.tsx       # Equipe e papéis — 157 linhas
│   ├── indicadores/page.tsx   # Visão do gestor — 212 linhas
│   ├── comecar/page.tsx       # Onboarding/primeiro acesso — 251 linhas
│   └── components/
│       ├── Header.tsx          # Navegação (5 módulos)
│       ├── Hermes.tsx          # Painel lateral cognitivo — 187 linhas
│       └── ProximoMovimento.tsx# Princípio da Continuidade (PRD §3.9)
├── convex/                    # Backend — motor determinístico
│   ├── schema.ts              # 🗄️ Schema do banco (13 tabelas) — 176 linhas
│   ├── entregas.ts            # Motor central: handoff, conclusão — 349 linhas
│   ├── fluxos.ts              # Templates/métodos versionados — 362 linhas
│   ├── contexto.ts            # Motor de Contexto (ADR-001) — 662 linhas ⚠️ maior arquivo
│   ├── hermes.ts              # Camada cognitiva (IA sob demanda) — 320 linhas
│   ├── alertas.ts             # Cadência SLA 48h→24h→8h→2h→atrasou — 128 linhas
│   ├── crons.ts               # Agendamento do cron de SLA
│   ├── clientes.ts / empresas.ts / usuarios.ts / autenticacao.ts / auth.config.ts
│   ├── conhecimentos.ts / sugestoes.ts / insights.ts   # Fase 1.5 (evolução)
│   ├── indicadores.ts / arquivos.ts / seed.ts
│   └── _generated/            # Gerado pelo Convex (não versionado)
├── lib/
│   ├── papeis.ts              # Papéis/RBAC (vendas, cs, implantacao, gestor, admin)
│   └── prazo.ts               # Cálculo de prazos/SLA
├── docs/
│   ├── adr/                   # ADR-001 (Hermes) · ADR-002 (identidade visual)
│   └── referencias/           # Mockup oficial da tela do operador (ADR-002)
├── middleware.ts              # Clerk middleware (proteção de rotas)
├── PRD.md · CLAUDE.md · README.md
└── next.config.ts · tsconfig.json · postcss.config.mjs · .env.example
```

## Linguagens (contagem de arquivos-fonte)

| Linguagem | Extensões | Arquivos |
|---|---|---|
| TypeScript | .ts | 23 (18 convex + 2 lib + middleware + next.config + next-env.d) |
| TypeScript React | .tsx | 13 |
| CSS | .css | 1 |
| Markdown | .md | 5 |
| HTML | .html | 1 (mockup de referência) |

## Pontos de entrada

| Arquivo | Tipo | Papel |
|---|---|---|
| `app/layout.tsx` | app_entry | Raiz do Next.js App Router |
| `app/page.tsx` | route_entry | Tela inicial (GPS) |
| `middleware.ts` | edge_middleware | Clerk — proteção de todas as rotas |
| `app/providers.tsx` | providers | ClerkProvider + ConvexProviderWithClerk (JWT "convex") |
| `convex/schema.ts` | db_schema | Definição das 13 tabelas |
| `convex/crons.ts` | cron_entry | Cron de alertas de SLA |
| `convex/auth.config.ts` | auth_config | Integração Clerk ↔ Convex |

## Scripts (package.json)

| Script | Comando | Papel |
|---|---|---|
| `dev` | `next dev` | Frontend local |
| `build` | `next build` | Build de produção |
| `start` | `next start` | Servir produção |
| `convex:dev` | `convex dev` | Backend/banco em modo dev (tempo real) |
| `convex:push` | `convex dev --once` | Push único do schema/funções |

## Banco de dados (superficial — Data-Master detalha)

- `convex/schema.ts` — schema Convex com as tabelas do PRD §6: `empresas`, `usuarios`, `clientes`, `fluxos`, `etapasTemplate`, `processos`, `entregas`, `comentarios`, `conhecimentos`, `sugestoes`, `insights`, `arquivos`, `eventos`, `notificacoes`
- Sem migrations em arquivo (Convex versiona schema no deploy)

## Cobertura de testes

- **Framework de teste: nenhum instalado** (sem jest/vitest/playwright em devDependencies)
- **Arquivos de teste: 0**
- 🔴 **LACUNA CRÍTICA**: o PRD §11 define 8 cenários E2E obrigatórios e testes de unidade prioritários (resolução de responsável, cálculo de prazos, validação de campos, cadência de alertas) — nada disso existe ainda.

## Integrações externas detectadas

| Integração | Evidência | Papel |
|---|---|---|
| Clerk | `@clerk/nextjs`, `middleware.ts`, `convex/auth.config.ts` | Login, sessões, RBAC |
| Convex Cloud | `convex`, `.env.example` (CONVEX_DEPLOYMENT) | Banco, tempo real, crons, storage |
| API Claude (fase 2) | `convex/hermes.ts` (ver Archaeologist) | IA sob demanda, fora do caminho crítico |

## Observações do Scout

1. O projeto é **pequeno e coeso** (~5.6k linhas), com nomenclatura de domínio consistente em pt-BR espelhando o PRD.
2. `convex/contexto.ts` (662 linhas) é o maior arquivo do backend — implementa o Motor de Contexto do ADR-001 e merece atenção especial do Archaeologist.
3. `app/fluxos/page.tsx` (662 linhas) é o maior arquivo do frontend — editor de métodos.
4. A ausência total de testes contrasta com o plano de testes detalhado do PRD §11.
5. Sem CI/CD e sem Docker — deploy presumivelmente manual (Vercel + Convex Cloud). 🟡 INFERIDO.
