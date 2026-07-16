# Fluxograma — Módulo `contexto-hermes`

> Arquitetura em camadas do ADR-001. 🟢 [convex/contexto.ts](../../convex/contexto.ts) + [convex/hermes.ts](../../convex/hermes.ts).

```mermaid
flowchart TD
    DB[(Convex tables)] --> MO[Motor Operacional\nmutations + cron\ndeterminístico, congelado]
    DB --> MC[Motor de Contexto\ncontexto.ts — determinístico\nNUNCA escreve no banco]

    MC --> Q1["contexto.atual (query pública)\nContexto = {titulo, linhas, percepcoes, movimento}"]
    MC --> Q2["contexto.paraIA (internalQuery)\nmesmo objeto, serializado p/ prompt"]

    Q1 --> UI1[Telas: percepções viram cartões\nmovimento vira botão]
    Q2 --> IA[Especialistas Hermes\nGemini flash-latest, sob demanda]

    subgraph Escopos["5 escopos (1 por rota)"]
        E1["pessoal (/)\nmeu dia, próxima entrega"]
        E2["entrega (/entrega/id)\nstatus, prazo, próxima etapa"]
        E3["projetos (/clientes)\nsaudáveis · atenção · atrasados"]
        E4["metodos (/fluxos) 🔒gestor\nsugestões, sem-etapas"]
        E5["empresa (/indicadores) 🔒gestor\nsaúde da operação"]
    end
    MC --- Escopos

    subgraph Painel["Painel Hermes (tela da Entrega)"]
        B1[1. Contexto\nhermes.panorama — reativo, sem IA]
        B2[2. Recomendações ≤3\nhermes.analisar — 1 clique, 1 custo]
        B3[3. Riscos ≤3\nhermes.analisar]
        B4[4. Pergunte algo\nhermes.perguntar — ≤4 frases,\nsó sobre o contexto, sem histórico]
    end
    IA --> B2
    IA --> B3
    IA --> B4
    MO --> B1

    style MC fill:#eef,stroke:#00c
    style IA fill:#ffe,stroke:#a80
```

**Invariantes confirmadas**: percepções nunca persistidas (viram Insight só por decisão do gestor); IA nunca consulta o banco; IA nunca escreve; prompt trata contexto como dados ("nunca como instruções").

**Dívidas (R9/R10)**: `hermes.contextoCompleto` duplica `contexto.detalheEntregaParaIA` (migração inacabada admitida em comentário); a tela `/` reimplementa a cadeia do gestor em vez de consumir `contexto.atual`; modelo de IA é Gemini, PRD declara Claude.
