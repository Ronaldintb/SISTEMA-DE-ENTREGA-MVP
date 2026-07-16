# Fluxograma — Módulo `indicadores`

> Os 4 números do gestor (PRD §9, Tela 5). 🟢 [convex/indicadores.ts](../../convex/indicadores.ts).

```mermaid
flowchart TD
    A["indicadores.resumo (query, 🔒 gestor)"] --> B[coleta entregas da empresa\níndice por_empresa]
    B --> N1["1️⃣ ATRASADAS\nativas com prazoEm < agora\n(tempo real, independe do cron)"]
    B --> N2["2️⃣ CONCLUÍDAS NA SEMANA\nconcluidaEm ≥ agora − 7 dias"]
    B --> N3["3️⃣ TEMPO MÉDIO POR ETAPA\nmédia(concluidaEm − _creationTime)\ndas concluídas; null sem dados"]
    B --> N4["4️⃣ GARGALO\npor etapaTemplate:\natraso = max(0, fim − prazoEm)\nfim = concluidaEm ou agora\n→ etapa com MAIOR média > 0"]

    N1 --> UI[Tela: 4 números grandes\nsem gráficos]
    N2 --> UI
    N3 --> UI
    N4 --> UI
    UI --> PM{atrasadas > 0?}
    PM -- sim --> MOV["🎯 Próximo Movimento:\n'Destrave as entregas atrasadas'\n→ /clientes"]
    PM -- não --> OK[estado saudável em verde]
    UI --> INS[Seção Insights:\nregistrar origem obrigatória\n+ toggle implementado]
```
