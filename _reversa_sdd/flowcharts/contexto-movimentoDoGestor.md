# Fluxograma — `contexto.movimentoDoGestor` (cadeia de onboarding)

> Princípio da Continuidade (PRD §3.9): a "cadeia de montagem" até a operação rodar. 🟢 [convex/contexto.ts:175-243](../../convex/contexto.ts#L175) — ⚠️ duplicada em [app/page.tsx:131-197](../../app/page.tsx#L131) (R9).

```mermaid
flowchart TD
    A[Usuário sem entregas ativas] --> B{ehGestor?}
    B -- não --> Z["'Quando uma etapa for entregue\npara você, aparece aqui na hora'"]
    B -- sim --> C{métodos ativos > 0?}
    C -- não --> M1["🎯 'Coloque sua operação para funcionar'\n→ /comecar (wizard 5 min)"]
    C -- sim --> D{algum método\ncom etapas?}
    D -- não --> M2["🎯 'Defina a primeira etapa do seu método'\n→ /fluxos"]
    D -- sim --> E{clientes = 0?}
    E -- sim --> F{equipe = 1\npessoa só?}
    F -- sim --> M3["🎯 'Convide sua equipe'\n→ /pessoas (código da empresa)"]
    F -- não --> M4["🎯 'Crie seu primeiro projeto'\n→ /clientes"]
    E -- não --> M5["null — operação rodando:\no GPS assume (a próxima entrega\nÉ o próximo movimento)"]

    style M1 fill:#eef
    style M2 fill:#eef
    style M3 fill:#eef
    style M4 fill:#eef
```

Nenhuma tela termina em vazio: cada estado do sistema aponta deterministicamente a próxima ação natural — sem IA em nenhum ponto da cadeia.
