# Sistema Operacional de Entregas

O lugar onde o trabalho acontece: o sistema conduz cada pessoa dizendo **o que fazer, como fazer, até quando e com qual contexto** — e, ao concluir, entrega automaticamente para a próxima pessoa (handoff determinístico, em tempo real).

> **Leia o [PRD.md](PRD.md) antes de qualquer trabalho.** Ele é o documento-mestre do produto. Decisões de arquitetura estão em [docs/adr/](docs/adr/).

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | Next.js 15 (React 19) + Tailwind 4 |
| Autenticação | Clerk (RBAC via papéis) |
| Backend + Banco | Convex (queries reativas, mutations, crons) |
| IA (fase 2) | API Claude, fora do caminho crítico |

## Como rodar localmente

1. **Clone o repositório**
   ```bash
   git clone https://github.com/Ronaldintb/SISTEMA-DE-ENTREGA-MVP.git
   cd SISTEMA-DE-ENTREGA-MVP
   ```

2. **Instale as dependências**
   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente**
   ```bash
   cp .env.example .env.local
   ```
   Preencha o `.env.local` com os valores reais (peça ao Ronaldo por um canal seguro — WhatsApp/Signal). As chaves **nunca** ficam no git.

4. **Suba o Convex e o Next em dois terminais**
   ```bash
   npm run convex:dev   # terminal 1 — backend/banco em tempo real
   npm run dev          # terminal 2 — frontend em http://localhost:3000
   ```

## Referências de design

- Mockup da tela do operador: [docs/referencias/interface_mvp_tela_do_operador.html](docs/referencias/interface_mvp_tela_do_operador.html)

## Idioma

Interface, dados de exemplo e comunicação: **português (pt-BR)**.
