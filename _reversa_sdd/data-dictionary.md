# Dicionário de Dados — Sistema Operacional de Entregas

> Gerado pelo Reversa Archaeologist em 2026-07-15, a partir de [convex/schema.ts](../convex/schema.ts). Confiança: 🟢 CONFIRMADO, exceto onde marcado.
> Convex adiciona automaticamente `_id` (chave primária) e `_creationTime` (timestamp) a toda tabela — omitidos abaixo.

## Visão geral das 14 tabelas

| Tabela | Papel no domínio | Multi-tenant |
|---|---|---|
| `empresas` | Tenant raiz | — |
| `usuarios` | Pessoas (espelho do Clerk) | `empresaId` |
| `clientes` | Quem está sendo atendido | `empresaId` |
| `fluxos` | Métodos/templates versionados | `empresaId` |
| `etapasTemplate` | Etapas de um método | via `fluxoId` |
| `processos` | Instância de fluxo rodando para um cliente | `empresaId` |
| `entregas` | **Unidade central** — instância de etapa | `empresaId` |
| `comentarios` | Observações e Decisões de uma entrega | via `entregaId` |
| `conhecimentos` | Aprendizado operacional reutilizável | `empresaId` |
| `arquivos` | Anexos (Convex File Storage) | via `processoId` |
| `sugestoes` | Hipóteses de melhoria do método | `empresaId` |
| `insights` | Percepções operacionais com origem | `empresaId` |
| `eventos` | **Auditoria imutável** (só INSERT) | via `processoId` |
| `notificacoes` | Alertas (dedup por entrega+tipo) | via `usuarioId` |

## `empresas`
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `nome` | string | sim | Nome da empresa |
| `slug` | string | sim | **É o "código da empresa"** usado no autocadastro (`gerarSlug`: nome normalizado + 5 chars aleatórios) |

Índices: `por_slug(slug)`.

## `usuarios`
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `empresaId` | id(empresas) | sim | Tenant |
| `clerkId` | string | não | Sub do JWT Clerk. **Ausente = convite pendente** (vínculo acontece no 1º login por e-mail) |
| `nome` | string | sim | |
| `email` | string | sim | Chave de vínculo do convite. ⚠️ sem índice próprio (busca por scan completo em `garantir`/`convidar`) |
| `papel` | string | sim | `vendas` \| `cs` \| `implantacao` \| `gestor` \| `admin` (enum em [lib/papeis.ts](../lib/papeis.ts)) |
| `ativo` | boolean | sim | Desativado não recebe entregas nem loga (`exigirUsuario`) |
| `descricao` | string | não | Perfil livre ("o que a pessoa faz") — contexto p/ handoff e IA fase 2 |

Índices: `por_empresa(empresaId)`, `por_clerk(clerkId)`.

## `clientes`
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `empresaId` | id(empresas) | sim | |
| `nome` | string | sim | |
| `status` | string | sim | `ativo` \| `finalizado` \| `pausado` — ⚠️ 🟡 só `ativo` é escrito hoje; nenhuma mutation muda para os outros valores |

Índices: `por_empresa(empresaId)`.

## `fluxos` (métodos)
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `empresaId` | id(empresas) | sim | |
| `nome` | string | sim | Ex.: "Onboarding" |
| `ativo` | boolean | sim | Inativo não aparece no seletor de novo processo |
| `versao` | number | sim | Começa em 1; +1 a cada `adicionarEtapa`/`removerEtapa` (métodos vivos) |
| `versaoAtualizadaEm` | number | não | ⚠️ 🟡 declarado no schema mas **nunca escrito** por nenhuma mutation |
| `proposito` | string | não | O resultado que o método produz (identidade humana, PRD §6) |
| `narrativa` | string | não | Narrativa Operacional — texto livre da empresa; lida pelo Hermes |
| `principios` | string[] | não | Filtro moral do método; injetado no prompt da IA |

Índices: `por_empresa(empresaId)`.

## `etapasTemplate`
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `fluxoId` | id(fluxos) | sim | |
| `ordem` | number | sim | Sequência 1..N — o handoff busca `ordem + 1`; `removerEtapa` reordena para não deixar buraco |
| `nome` | string | sim | |
| `objetivo` | string | sim | Resultado, não ação |
| `resultadoEsperado` | string | não | "Pronto quando…" — a linha de chegada, exibida antes do objetivo |
| `comoFazer` | string | sim | Passo a passo (rótulo na UI: "Como chegar") |
| `papelResponsavel` | string | sim | Papel, não pessoa — resolução em `resolverResponsavel` |
| `prazoHoras` | number | sim | SLA; prazo da entrega = criação + prazoHoras |
| `camposObrigatorios` | string[] | sim | Checklist confirmado na conclusão (bloqueio 1) |

Índices: `por_fluxo(fluxoId, ordem)`.

## `processos`
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `empresaId` | id(empresas) | sim | |
| `clienteId` | id(clientes) | sim | |
| `fluxoId` | id(fluxos) | sim | ⚠️ aponta para o fluxo **atual** — se o gestor editar etapas com processo em andamento, o processo passa a ver a nova versão (sem snapshot) 🟡 |
| `status` | string | sim | `em_andamento` \| `concluido` \| `pausado` — ⚠️ 🟡 `pausado` não tem mutation (PRD §7.4 não implementado) |
| `etapaAtualOrdem` | number | sim | Atualizado no handoff |
| `concluidoEm` | number | não | |

Índices: `por_empresa`, `por_cliente`, `por_status(empresaId, status)`.

## `entregas` — a unidade central
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `processoId` | id(processos) | sim | |
| `etapaTemplateId` | id(etapasTemplate) | sim | Vínculo determinístico (traz `comoFazer`, checklist, conhecimento relacionado) |
| `empresaId` | id(empresas) | sim | Desnormalizado para isolamento multi-tenant |
| `responsavelId` | id(usuarios) | sim | Resolvido por carga (menor nº de entregas ativas) |
| `status` | string | sim | `aguardando` → `em_execucao` → `concluida`; `atrasada` setado pelo cron de SLA |
| `prazoEm` | number | sim | Timestamp; semáforo: 🔴 <agora, 🟡 ≤24h, 🟢 resto |
| `contexto` | string | sim | Herdado da entrega anterior (3 respostas formatadas) ou texto de início de processo |
| `respostasConclusao` | objeto | não | `{oQueFiz, problemas, recomendacoes}` — imutável após conclusão |
| `iniciadaEm` | number | não | Setado por `abrir` (aguardando → em_execucao) |
| `concluidaEm` | number | não | |

Índices: `por_responsavel(responsavelId, status)`, `por_processo`, `por_status(status)`, `por_empresa`.

## `comentarios` (Observações e Decisões)
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `entregaId` | id(entregas) | sim | **Não existe registro sem Entrega** (Regra do Contexto Operacional) |
| `autorId` | id(usuarios) | sim | |
| `texto` | string | sim | |
| `tipo` | string | não | `comentario` (padrão/ausente) \| `decisao` (destacada, imutável na prática) |

Índices: `por_entrega(entregaId)`.

## `conhecimentos`
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `empresaId` | id(empresas) | sim | |
| `titulo` | string | sim | 1ª linha do aprendizado (truncada em 80 chars na conclusão) |
| `conteudo` | string | sim | |
| `categoria` | string | sim | Nome do fluxo de origem ou "Geral" |
| `etapaTemplateId` | id(etapasTemplate) | não | **O vínculo que faz o conhecimento voltar** na mesma etapa de processos futuros; null = avulso |
| `autorId` | id(usuarios) | sim | |

Índices: `por_empresa`, `por_etapa(etapaTemplateId)`. Única tabela de domínio com DELETE permitido (curadoria do gestor).

## `arquivos`
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `entregaId` | id(entregas) | não | Opcional — arquivo pode ser do processo inteiro |
| `processoId` | id(processos) | sim | |
| `nome` | string | sim | Nome original do arquivo |
| `storageId` | id(_storage) | sim | Convex File Storage (upload em 2 passos: URL temporária → registro) |
| `enviadoPor` | id(usuarios) | sim | |

Índices: `por_processo(processoId)`.

## `sugestoes` (métodos vivos)
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `empresaId` | id(empresas) | sim | |
| `fluxoId` | id(fluxos) | sim | A sugestão vive junto ao método |
| `etapaTemplateId` | id(etapasTemplate) | não | Etapa de origem |
| `processoId` | id(processos) | não | Processo de origem |
| `autorId` | id(usuarios) | sim | Qualquer papel pode criar |
| `texto` | string | sim | |
| `status` | string | sim | `pendente` → `aprovada` \| `recusada` (só gestor resolve) |
| `resolvidaPor` | id(usuarios) | não | |
| `resolvidaEm` | number | não | |

Índices: `por_empresa(empresaId, status)`, `por_fluxo(fluxoId, status)`.

## `insights`
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `empresaId` | id(empresas) | sim | |
| `titulo` | string | sim | |
| `descricao` | string | sim | Pode ser vazia ("" — a UI trata como opcional) |
| `origem` | string | sim | **Obrigatória** — Regra do Contexto Operacional (insight sem origem = nota solta) |
| `processoId` / `etapaTemplateId` | ids | não | 🟡 declarados mas nunca preenchidos pela mutation atual |
| `autorId` | id(usuarios) | sim | Hoje sempre gestor; fase 2: Hermes |
| `implementado` | boolean | sim | Toggle do gestor |

Índices: `por_empresa(empresaId)`.

## `eventos` — auditoria imutável
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `processoId` | id(processos) | sim | |
| `entregaId` | id(entregas) | não | |
| `tipo` | string | sim | Observados no código: `criado`, `iniciado`, `concluido`, `handoff`, `atraso`, `alerta_enviado`, `comentario`, `decisao`, `conhecimento`, `sugestao`, `escalonado`, `arquivo_enviado` ⚠️ (`arquivo_enviado` não está no comentário do schema — código diverge da doc inline 🟡) |
| `autorId` | id(usuarios) | não | Ausente = sistema (cron) |
| `dados` | string | sim | Texto humano do evento (vira a "História do Projeto") |

Índices: `por_processo(processoId)`. **Nenhuma mutation faz UPDATE/DELETE em eventos** — regra respeitada em todo o código ✅ (exceção: `seed.limparTudo` apaga tudo, ver riscos no code-analysis).

## `notificacoes`
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `usuarioId` | id(usuarios) | sim | Destinatário |
| `entregaId` | id(entregas) | sim | |
| `tipo` | string | sim | `handoff` \| `48h` \| `24h` \| `8h` \| `2h` \| `atrasou` \| `escalonamento` \| `escalonamento_admin` |
| `canal` | string | sim | Schema prevê `inapp` \| `email` \| `slack` \| `whatsapp` — ⚠️ 🟡 **só `inapp` é escrito**; e-mail (fase 1 do PRD) não implementado |
| `lidaEm` | number | não | 🟡 nunca escrito — não há UI de notificações ainda |

Índices: `por_usuario`, `por_entrega_tipo(entregaId, tipo)` — este último é o **mecanismo antiduplicata** dos alertas (1 tipo por entrega, máximo).

## Relacionamentos (visão ERD em texto)

```
empresas 1─N usuarios
empresas 1─N clientes 1─N processos N─1 fluxos 1─N etapasTemplate
processos 1─N entregas N─1 etapasTemplate
entregas N─1 usuarios (responsável)
entregas 1─N comentarios · 1─N arquivos(opcional) · 1─N notificacoes
processos 1─N eventos · 1─N arquivos
etapasTemplate 1─N conhecimentos(opcional) · 1─N sugestoes(opcional)
fluxos 1─N sugestoes
empresas 1─N conhecimentos · insights · sugestoes
```

O ERD completo em Mermaid será gerado pelo **Data-Master**.
