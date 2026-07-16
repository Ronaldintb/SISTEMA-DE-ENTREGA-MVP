# Fluxograma — Módulo `autenticacao-usuarios`

> Da sessão Clerk ao usuário do domínio. 🟢 [app/usuario.tsx](../../app/usuario.tsx) + [convex/usuarios.ts](../../convex/usuarios.ts) + [convex/empresas.ts](../../convex/empresas.ts).

```mermaid
flowchart TD
    A[Visitante] --> B[middleware.ts: clerkMiddleware\nem todas as rotas]
    B --> C{Sessão Clerk?}
    C -- não --> D[SignIn hash routing\npt-BR localizado]
    D --> C
    C -- sim --> E[ConvexProviderWithClerk\nJWT template 'convex']
    E --> F["usuarios.atual (query)\nbusca por índice por_clerk"]
    F --> G{registro em\n'usuarios' existe?}
    G -- sim --> H{ativo?}
    H -- sim --> APP[✅ App carrega\nUsuarioProvider]
    H -- não --> BLOQ[❌ mutations bloqueadas\nexigirUsuario: 'Usuário desativado']
    G -- não --> I["usuarios.garantir (1x)\nprocura convite pendente\npelo e-mail (sem clerkId)"]
    I --> J{convite\nencontrado?}
    J -- sim --> K[patch clerkId\n→ vínculo automático] --> APP
    J -- não --> L[Tela Onboarding]
    L --> M{escolha}
    M -- "Tenho código" --> N[empresas.entrarComCodigo\ncódigo = slug da empresa\npapel operacional apenas\n+ descrição c/ sugestão Hermes]
    N --> APP
    M -- "Criar empresa" --> O[empresas.criarComGestor\nempresa + slug aleatório\nquem cria vira ADMIN]
    O --> APP

    style BLOQ fill:#fee,stroke:#c00
```

## Matriz de guardas no backend (extraída de todas as mutations)

| Guarda | Quem passa | Usada em |
|---|---|---|
| `exigirUsuario` | qualquer papel ativo | abrir, comentar, concluir, criarEIniciar, sugestoes.criar, arquivos.* |
| `exigirGestor` | gestor, admin | fluxos.* (todas), usuarios.convidar/alternarAtivo, conhecimentos.registrar/remover, sugestoes.resolver, insights.* |
| `ehGestor` (condicional) | gestor, admin | concluir por outrem, contexto metodos/empresa, indicadores.resumo, insights.listar |
| nenhuma ⚠️ | **qualquer um, até sem login** | 🔴 `seed.limparTudo` (R1) |
