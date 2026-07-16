# Fluxograma — `entregas.concluir` (o coração do produto)

> Conclusão + handoff em UMA mutation atômica (PRD §8.4). 🟢 [convex/entregas.ts:241-349](../../convex/entregas.ts#L241).

```mermaid
flowchart TD
    A[concluir entregaId, 3 respostas,\ncamposConfirmados, aprendizado?] --> B[exigirUsuario]
    B --> C{entrega existe?}
    C -- não --> E1[❌ Entrega não encontrada]
    C -- sim --> D{já concluída?}
    D -- sim --> E2[❌ edição proibida\nauditoria imutável]
    D -- não --> F{sou responsável\nOU ehGestor?}
    F -- não --> E3[❌ Apenas o responsável]
    F -- sim --> G{etapa e processo\nconsistentes?}
    G -- não --> E4[❌ Processo inconsistente]
    G -- sim --> H{BLOQUEIO 1:\ntodos camposObrigatorios\nconfirmados?}
    H -- não --> E5["❌ Pendente antes de concluir: lista exata"]
    H -- sim --> I{BLOQUEIO 2:\noQueFiz, problemas,\nrecomendacoes não vazios?}
    I -- não --> E6[❌ Responda as 3 perguntas]
    I -- sim --> J[patch: status=concluida,\nconcluidaEm, respostasConclusao]
    J --> K[INSERT evento 'concluido']
    K --> L{aprendizado\npreenchido?}
    L -- sim --> M[INSERT conhecimento\nvinculado à etapaTemplate\n+ evento 'conhecimento']
    L -- não --> N
    M --> N{existe etapa\nordem + 1?}
    N -- sim --> O["monta contexto herdado:\n'De {autor} (etapa X):\nO que foi feito / Problemas / Recomendações'"]
    O --> P[criarEntregaDaEtapa:\nresolverResponsavel por carga →\nINSERT entrega aguardando\nprazo = agora + prazoHoras →\nINSERT notificação handoff →\nINSERT evento handoff]
    P --> Q[patch processo.etapaAtualOrdem]
    N -- não --> R[patch processo:\nstatus=concluido, concluidoEm]
    R --> S[INSERT evento final\n'Processo finalizado — cliente X']
    Q --> T[✅ Fim — tela da próxima\npessoa atualiza em tempo real]
    S --> T

    style E1 fill:#fee,stroke:#c00
    style E2 fill:#fee,stroke:#c00
    style E3 fill:#fee,stroke:#c00
    style E4 fill:#fee,stroke:#c00
    style E5 fill:#fee,stroke:#c00
    style E6 fill:#fee,stroke:#c00
```

**Atomicidade**: qualquer erro em qualquer passo desfaz TUDO (transação Convex). Consequência do risco R3: se `resolverResponsavel` da próxima etapa não achar candidato ativo, **a conclusão inteira é desfeita** — o usuário vê erro e a entrega continua aberta.
