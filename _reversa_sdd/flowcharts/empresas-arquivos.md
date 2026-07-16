# Fluxograma — Módulo `empresas-arquivos`

> Tenant raiz + upload em 2 passos. 🟢 [convex/empresas.ts](../../convex/empresas.ts) · [convex/arquivos.ts](../../convex/arquivos.ts) · [convex/seed.ts](../../convex/seed.ts).

## Upload de arquivo (Convex File Storage)

```mermaid
sequenceDiagram
    participant N as Navegador
    participant CV as Convex
    participant ST as File Storage

    N->>CV: arquivos.gerarUrlUpload() [exigirUsuario]
    CV-->>N: URL temporária
    N->>ST: POST binário direto (não passa pelo app)
    ST-->>N: { storageId }
    N->>CV: arquivos.registrar(processoId, entregaId?, nome, storageId)
    CV->>CV: valida processo da mesma empresa
    CV->>CV: INSERT arquivos + evento 'arquivo_enviado'
    Note over N,CV: ⚠️ sem validação de tamanho/tipo no código
```

## Identidade da empresa

```mermaid
flowchart LR
    A[criarComGestor nome] --> B["gerarSlug:\nnome normalizado (sem acentos,\nnão-alfanumérico → hífen)\n+ '-' + 5 chars aleatórios"]
    B --> C["slug = CÓDIGO DA EMPRESA\nexibido em /pessoas ('copiar')\nusado no autocadastro"]
```

## 🔴 Risco crítico R1 — `seed.limparTudo`

```mermaid
flowchart TD
    X[QUALQUER cliente do deployment\nsem autenticação nenhuma] --> Y["api.seed.limparTudo()"]
    Y --> Z[DELETE de TODAS as linhas de 11 tabelas\nde TODAS as empresas\ninclusive 'eventos' auditoria imutável]
    Z --> W[⚠️ e nem limpa tudo:\nconhecimentos, sugestoes e insights\nficam órfãos]

    style X fill:#fee,stroke:#c00
    style Z fill:#fee,stroke:#c00
```

**Correção recomendada**: trocar `mutation` por `internalMutation` (só chamável via dashboard/CLI) ou remover o arquivo do deploy de produção.
