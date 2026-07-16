# Fluxograma — Módulo `evolucao-conhecimento`

> O ciclo que faz a empresa aprender (PRD §2). 🟢 [convex/conhecimentos.ts](../../convex/conhecimentos.ts) · [convex/sugestoes.ts](../../convex/sugestoes.ts) · [convex/insights.ts](../../convex/insights.ts).

```mermaid
flowchart TD
    subgraph Conhecimento["💡 Conhecimento (volta sozinho)"]
        A[Conclusão de entrega\ncampo 'Aprendeu algo?' opcional] --> B[INSERT conhecimento\nvinculado à etapaTemplateId\ntítulo = 1ª linha ≤80 chars\ncategoria = nome do fluxo]
        A2[Gestor registra avulso\nno módulo Fluxos] --> B2[INSERT sem etapa\ncategoria livre]
        B --> C{mesma etapaTemplate\nem outro processo?}
        C -- sim --> D[✨ aparece automaticamente\nna tela da Entrega:\n'Conhecimento interno relacionado'\nDETERMINÍSTICO, sem IA]
        B2 --> E[biblioteca 'Conhecimento\nda empresa' em /fluxos]
        B --> E
        E --> F[gestor CURA:\nremover desatualizados\núnico DELETE de domínio]
    end

    subgraph Sugestao["⚙️ Sugestão (métodos vivos)"]
        G[Qualquer pessoa, na Entrega\nnível 'Sugestão de melhoria'] --> H[INSERT pendente\nfluxo + etapa + processo\n+ evento 'sugestao']
        H --> I[visível junto ao método\nem /fluxos + percepção no contexto]
        I --> J{gestor resolve}
        J -- aprova --> K[aprovada + evento\n→ gestor edita etapas\n→ método versao+1]
        J -- recusa --> L[recusada + evento]
    end

    subgraph Insight["🔭 Insight (origem obrigatória)"]
        M[Gestor, em /indicadores] --> N{origem\npreenchida?}
        N -- não --> O[❌ 'insight sem origem\né nota solta']
        N -- sim --> P[INSERT implementado=false]
        P --> Q[toggle 'marcar implementado'\nevolução visível na Saúde da Operação]
    end

    style D fill:#efe,stroke:#070
    style O fill:#fee,stroke:#c00
```

Fase 2 (Hermes): a IA passa a **propor** sugestões e **alimentar** insights — as entidades e o fluxo de aprovação humana permanecem os mesmos ("a IA só muda quem cria, nunca a arquitetura").
