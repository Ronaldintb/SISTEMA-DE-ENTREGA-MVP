# Plano de Exploração — Sistema Operacional de Entregas

> Projeto: Next.js 15 + Convex + Clerk · Documento-mestre: PRD.md · Idioma das specs: Português

## Fase 1 — Reconhecimento
- [x] **Scout** — Mapeamento da superfície: estrutura, linguagens, frameworks, dependências, entry points ✅

## Fase 2 — Escavação
- [x] **Archaeologist** — Análise do módulo `entregas` (motor central: handoff, conclusão, prazos) ✅
- [x] **Archaeologist** — Análise do módulo `fluxos` (métodos/templates versionados + editor) ✅
- [x] **Archaeologist** — Análise do módulo `contexto-hermes` (Motor de Contexto ADR-001 + camada IA) ✅
- [x] **Archaeologist** — Análise do módulo `alertas-sla` (cadência 48h→2h→atrasou, cron) ✅
- [x] **Archaeologist** — Análise do módulo `autenticacao-usuarios` (Clerk, papéis, vínculo por e-mail) ✅
- [x] **Archaeologist** — Análise do módulo `clientes-processos` ✅
- [x] **Archaeologist** — Análise do módulo `evolucao-conhecimento` (conhecimentos, sugestões, insights) ✅
- [x] **Archaeologist** — Análise do módulo `indicadores` ✅
- [x] **Archaeologist** — Análise do módulo `empresas-arquivos` (multi-tenant, storage, seed) ✅
- [x] **Archaeologist** — Análise do módulo `interface-gps` (tela inicial, header, globals) ✅
- [ ] **Data-Master** — Documentação completa do banco (convex/schema.ts: 13 tabelas, índices, relacionamentos, ERD)

## Fase 3 — Interpretação
- [ ] **Detective** — Regras de negócio implícitas, máquinas de estado (status de entregas/processos), matriz de permissões (papéis Clerk)
- [ ] **Architect** — Síntese arquitetural: diagramas, mapa de integrações (Clerk, Convex), Spec Impact Matrix

## Fase 4 — Geração
- [ ] **Writer** — Especificações executáveis por unidade (requirements.md, design.md, tasks.md)
- [ ] **Design-System** — Tokens e componentes a partir de globals.css + mockup de referência (docs/referencias/interface_mvp_tela_do_operador.html, conforme ADR-002)

## Fase 5 — Revisão
- [ ] **Reviewer** — Revisão crítica das specs, reclassificação de confiança, perguntas para validação humana

## Módulos candidatos (visão preliminar, o Scout refina)
- `convex/` — motor: entregas, fluxos, processos(?), handoff, alertas, crons, auditoria, auth
- `app/` — telas: GPS (page), entrega/[id], fluxos, clientes, pessoas, indicadores, comecar
- `lib/` — utilitários: papeis, prazo
- Componentes transversais: Hermes, ProximoMovimento, Header
