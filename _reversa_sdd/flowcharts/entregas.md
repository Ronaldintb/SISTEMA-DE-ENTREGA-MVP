# Fluxograma — Módulo `entregas`

> Ciclo de vida completo de uma entrega (PRD §7.1). 🟢 CONFIRMADO em [convex/entregas.ts](../../convex/entregas.ts).

```mermaid
stateDiagram-v2
    [*] --> aguardando : criarEntregaDaEtapa()\n(início de processo ou handoff)
    aguardando --> em_execucao : abrir()\nresponsável visualiza a tela\n(evento "iniciado")
    aguardando --> atrasada : cron varrerSLA\nprazoEm < agora
    em_execucao --> atrasada : cron varrerSLA\nprazoEm < agora
    aguardando --> concluida : concluir()\n(gestor pode concluir direto)
    em_execucao --> concluida : concluir()\nbloqueios OK
    atrasada --> concluida : concluir()\n(atrasada ainda conclui)
    concluida --> [*] : imutável\n(edição proibida)

    note right of concluida
        Ao concluir com próxima etapa:
        nova entrega "aguardando" nasce
        na MESMA mutation (atômico),
        com contexto herdado.
        Sem próxima: processo concluído.
    end note
```

## Fluxo da tela (frontend)

```mermaid
flowchart TD
    A[Usuário abre /entrega/id] --> B{status = aguardando\nE sou responsável?}
    B -- sim --> C[useEffect chama abrir\nstatus → em_execucao]
    B -- não --> D[Só visualiza]
    C --> E[Tela: Resultado esperado → Objetivo →\nComo chegar → Contexto → Arquivos →\nConhecimento relacionado → Decisões → Observações]
    D --> E
    E --> F{Ação do usuário\nmáx. 3 por tela}
    F -- REGISTRAR --> G[Compositor único:\nobservação / decisão / sugestão]
    G -- observação/decisão --> H[entregas.comentar]
    G -- sugestão --> I[sugestoes.criar\npendente p/ gestor]
    F -- CONCLUIR --> J[ModalConclusao]
    F -- Voltar --> K[/ GPS /]
    J --> L{checklist completo\n+ 3 respostas?}
    L -- não --> M[ConvexError com\no que falta exatamente]
    L -- sim --> N[entregas.concluir\nhandoff automático]
    N --> K
```
