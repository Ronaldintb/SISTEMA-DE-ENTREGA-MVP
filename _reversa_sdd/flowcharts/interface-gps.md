# Fluxograma — Módulo `interface-gps`

> A tela que responde em <5s: onde estou? qual o próximo movimento? (PRD §3.9). 🟢 [app/page.tsx](../../app/page.tsx) + [app/components/Header.tsx](../../app/components/Header.tsx).

```mermaid
flowchart TD
    A[Usuário abre /] --> B["Saudação por hora local:\n<5 Boa noite · <12 Bom dia\n<18 Boa tarde · resto Boa noite\n+ primeiro nome"]
    B --> C["entregas.minhas (reativa)"]
    C --> D{tem entrega\nativa?}
    D -- sim --> E["CARTÃO ÚNICO 'Sua próxima entrega'\netapa + cliente + semáforo de prazo\n[ABRIR ENTREGA] ← única ação"]
    E --> F["contadores: Hoje · Semana · Atrasado\n(navegação passiva)"]
    F --> G["lista 'A seguir'\nrestante da fila por prazo"]
    D -- não --> H["MovimentoDoGestor\n(cadeia: método→etapa→equipe→projeto\n⚠️ duplica contexto.ts — R9)"]
    H --> I{cadeia\ncompleta?}
    I -- não --> J[🎯 cartão Próximo Movimento\ncom 1 ação]
    I -- sim --> K["'Tudo em dia ✓ — quando uma etapa\nfor entregue para você,\naparece aqui na hora'"]

    style E fill:#efe,stroke:#070
```

## Navegação (Header — rótulos Experience OS, rotas originais)

| Rota | Rótulo | Visível para |
|---|---|---|
| `/` | Início | todos |
| `/clientes` | Em andamento | todos |
| `/fluxos` | Como Trabalhamos | gestor/admin |
| `/pessoas` | Equipe | gestor/admin |
| `/indicadores` | Saúde da Operação | gestor/admin |

**Layout global**: coluna única `max-w-2xl` (~672px) centralizada ([app/layout.tsx:17](../../app/layout.tsx#L17)). O mockup de referência do ADR-002 (tela do operador em 2 colunas, `max-w-7xl`, painel Hermes lateral) exigirá reestruturar este layout na Fase X. O painel Hermes atual já tenta isso com `xl:fixed xl:right-6` — um paliativo fora do fluxo do documento.

**Handoff em tempo real**: `entregas.minhas` é query reativa — quando João conclui, a tela de Maria recebe a nova entrega **sem refresh** (critério do PRD §10 atendido por arquitetura, <2s dependendo só da rede). ⚠️ O destaque visual "⚡ acabou de chegar" (Sprint 2 da Fase X) ainda não existe.
