# Fluxograma — Módulo `clientes-processos`

> A única decisão humana do ciclo (PRD §7.1). 🟢 [convex/clientes.ts](../../convex/clientes.ts).

```mermaid
flowchart TD
    A["Usuário (qualquer papel ativo ⚠️\nPRD diz gestor/vendedor)"] --> B[criarEIniciar nome, fluxoId]
    B --> C{fluxo ativo, com etapas,\nda mesma empresa?}
    C -- não --> E[❌ erro específico]
    C -- sim --> D[INSERT cliente status=ativo]
    D --> F[INSERT processo em_andamento\netapaAtualOrdem=1]
    F --> G[INSERT evento 'criado']
    G --> H[criarEntregaDaEtapa etapa 1:\nresolve responsável por carga\nprazo = agora + prazoHoras\nnotificação + evento handoff]
    H --> I[✅ A partir daqui o sistema\nconduz sozinho até a última etapa]

    style E fill:#fee,stroke:#c00
    style I fill:#efe,stroke:#070
```

## Visão "Em andamento" (tela /clientes)

```mermaid
flowchart LR
    Q[clientes.listar] --> C1["Cartão por cliente:\nfluxo · etapa N/M · com quem (link)"]
    C1 --> S["Cartão de Saúde (sem IA):\n🟢 'saudável, próximo marco X'\n🟡 'atenção ao prazo'\n🔴 'precisa de atenção'"]
    C1 --> P[Barra de progresso\netapas concluídas/total]
    C1 --> H["'história do projeto' →\nclientes.linhaDoTempo:\neventos narrados,\nagrupados Hoje/Ontem/data"]
```

**Estados do processo**: `em_andamento` → `concluido` (última etapa concluída). ⚠️ `pausado` existe no schema mas nenhuma mutation o escreve (PRD §7.4 pendente — R5). Cliente: sempre nasce `ativo`; `finalizado`/`pausado` nunca são escritos (R11).
