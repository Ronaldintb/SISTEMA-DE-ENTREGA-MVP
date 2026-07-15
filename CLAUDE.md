# Sistema Operacional de Entregas

**Leia o [PRD.md](PRD.md) antes de qualquer trabalho neste projeto.** Ele é o documento-mestre: visão, regras inegociáveis, arquitetura, dados, telas e critérios de teste.

Decisões estruturais são registradas em [docs/adr/](docs/adr/) (Architecture Decision Records). O PRD responde "o que o produto faz"; os ADRs respondem "por que a arquitetura é assim". Antes de mudanças arquiteturais, leia o ADR-001 (Arquitetura Cognitiva do Hermes) e registre novas decisões como ADR.

## Regras que nunca se quebram
- O produto compete por **velocidade de execução**, não por funcionalidades. Antes de adicionar qualquer coisa, aplique o filtro das 5 perguntas do PRD (§1).
- Unidade central é a **Entrega** (resultado verificável), nunca "tarefa". Toda entrega tem exatamente 6 campos (§2).
- **Handoff é automático e determinístico** — código no Convex decide a próxima etapa e o responsável. IA nunca entra no caminho crítico (§5).
- UX estilo GPS: máximo 3 ações por tela, sem chat separado, visual minimalista — neutros + azul (ação) + verde/amarelo/vermelho (status semântico, ver ADR-002) (§3).
- **Princípio da Continuidade** (§3.9): nenhuma tela termina em estado passivo — sempre existe um "Próximo Movimento" claro, determinístico, derivado do estado do sistema (nunca de IA). Toda tela responde em <5s: onde estou? qual o próximo movimento?
- Auditoria (`eventos`) é imutável: só INSERT, nunca UPDATE/DELETE.

## Stack
Next.js + Tailwind · Clerk (auth/RBAC, integrado — template JWT "convex", identidade via `ctx.auth` em [convex/autenticacao.ts](convex/autenticacao.ts)) · Convex (banco, tempo real, crons, actions). IA (API Claude) apenas na fase 2, como camada auxiliar.

Regras de auth: mutations nunca recebem `usuarioId` do cliente — sempre `exigirUsuario(ctx)`. Primeiro login vincula por e-mail a usuário pré-cadastrado ou cria novo com papel `gestor`. Gestor pode concluir qualquer entrega (auditado).

## Idioma
Interface, dados de exemplo e comunicação com o usuário: **português (pt-BR)**.
