# Fluxograma — `entregas.resolverResponsavel`

> Balanceamento por carga (PRD §7.2). 🟢 [convex/entregas.ts:10-37](../../convex/entregas.ts#L10).

```mermaid
flowchart TD
    A[resolverResponsavel empresaId, papel] --> B[busca usuarios da empresa\níndice por_empresa]
    B --> C[filtra: papel igual E ativo]
    C --> D{candidatos > 0?}
    D -- não --> E["❌ ConvexError: Nenhum usuário ativo com o papel\n(desfaz a mutation chamadora — risco R3)"]
    D -- sim --> F[para cada candidato:\nconta entregas status != concluida\níndice por_responsavel]
    F --> G[escolhe menor carga\nempate: mantém o PRIMEIRO\nna ordem do banco]
    G --> H[✅ retorna usuário]

    style E fill:#fee,stroke:#c00
```

## Divergência com o PRD §7.2

| Regra do PRD | Código |
|---|---|
| 1. Uma pessoa com o papel → ela | ✅ implementado (caso geral do menor carga) |
| 2. Várias → menor nº de entregas ativas | ✅ implementado |
| 3. Empate → quem recebeu entrega há mais tempo | ❌ **não implementado** — empate fica com o primeiro registro retornado pelo índice (ordem de criação do usuário) |

Consequência prática: com dois implantadores de mesma carga, as entregas tendem a ir sempre para o mais antigo, em vez de alternar. O critério de aceitação do PRD §10 ("entregas alternam por carga") passa no cenário 2/2, mas o desempate fino diverge.
