# Fluxograma — Módulo `alertas-sla`

> Cron a cada 15 min (PRD §8.1/§8.2). 🟢 [convex/alertas.ts](../../convex/alertas.ts) + [convex/crons.ts](../../convex/crons.ts).

```mermaid
flowchart TD
    CRON[⏰ cron 'varredura de SLA'\na cada 15 minutos] --> A[varrerSLA internalMutation]
    A --> B[coleta entregas:\naguardando + em_execucao + atrasada]
    B --> C{para cada entrega:\nhorasRestantes = prazoEm - agora}
    C -- "> 0 (no prazo)" --> D[busca tipos já enviados\níndice por_entrega_tipo]
    D --> E{"para cada nível da cadência\n48h → 24h → 8h → 2h:\nhorasRestantes ≤ nível\nE tipo não enviado?"}
    E -- sim --> F[INSERT notificação inapp\n+ evento alerta_enviado\n⚠️ R6: todos os níveis pendentes\ndisparam na mesma varredura]
    E -- não --> G[próxima entrega]
    C -- "≤ 0 (vencida)" --> H{status != atrasada?}
    H -- sim --> I[patch status=atrasada\n+ evento 'atraso']
    H -- não --> J
    I --> J{alerta 'atrasou'\njá enviado?}
    J -- não --> K[INSERT notificação 'atrasou'\np/ responsável]
    J -- sim --> L
    K --> L{'escalonamento'\njá enviado?}
    L -- não --> M[notifica 1º gestor/admin ativo\n+ evento 'escalonado']
    L -- sim --> N
    M --> N{"'escalonamento_admin' não enviado\nE atraso > 50% do SLA original?"}
    N -- sim --> O[notifica admin ativo\n+ evento 'escalonado']
    N -- não --> G
    O --> G
```

**Garantia antiduplicata**: o índice `por_entrega_tipo` em `notificacoes` é consultado antes de cada INSERT — cada tipo dispara no máximo uma vez por entrega, mesmo com o cron rodando a cada 15 min. ✅ critério do PRD §10 ("nunca duplica").

**Lacunas**: canal só `inapp` (sem e-mail — fase 1 do PRD incompleta); não há UI que leia `notificacoes` (R4).
