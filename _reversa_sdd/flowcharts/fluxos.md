# Fluxograma — Módulo `fluxos` (métodos vivos)

> Ciclo de evolução do método (PRD §2). 🟢 [convex/fluxos.ts](../../convex/fluxos.ts) + [convex/sugestoes.ts](../../convex/sugestoes.ts).

```mermaid
flowchart TD
    subgraph Nascimento
        A[Gestor] --> B{Como criar?}
        B -- wizard /comecar --> C[narrativa + nome + propósito\n→ criarDeModelo ou criar]
        B -- modelo pronto --> D[criarDeModelo:\nsite 4 etapas · onboarding 4 · suporte 3\nversao = 1]
        B -- do zero --> E[criar: fluxo vazio versao = 1\n+ adicionarEtapa N vezes]
    end

    subgraph Execução
        F[clientes.criarEIniciar\nusa o método ativo] --> G[entregas rodam etapa a etapa\nhandoff automático]
        G --> H[qualquer pessoa registra\nSUGESTÃO a partir da entrega]
    end

    subgraph Evolução["Evolução (métodos vivos)"]
        H --> I[sugestão PENDENTE\nvisível no módulo Fluxos\njunto ao método]
        I --> J{Gestor decide}
        J -- recusar --> K[status=recusada + evento]
        J -- aprovar --> L[status=aprovada + evento]
        L --> M[gestor ajusta etapas\nno editor MANUALMENTE]
        M --> N[adicionarEtapa / removerEtapa\n→ versao += 1]
        N --> O[✨ todo processo NOVO\njá nasce com o método melhorado]
    end

    D --> F
    E --> F
    C --> F

    style O fill:#efe,stroke:#070
```

**Regras confirmadas**: identidade (propósito/narrativa/princípios) não versiona; toda mudança de etapas versiona; aprovar sugestão **não** altera etapas automaticamente (decisão humana em dois tempos).

**Risco R2**: processos em andamento apontam para o template atual — editar etapas muda o caminho de processos vivos (handoff busca `ordem+1` no estado atual do template; não há snapshot por versão).
