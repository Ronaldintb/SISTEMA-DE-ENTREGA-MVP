# ADR-001 — Arquitetura Cognitiva do Hermes

**Status**: Proposto (aguardando aprovação do fundador)
**Data**: 2026-07-13
**Decide sobre**: a evolução do Hermes de assistente contextual para Sistema Nervoso da empresa
**Relação com o PRD**: o PRD responde *o que o produto faz*; este ADR responde *por que a arquitetura é construída desta forma*. Em conflito, o PRD vence — este documento existe para que o conflito nunca aconteça.

---

## 1. Contexto

O produto tem hoje um motor operacional determinístico maduro (Convex: handoff, SLA, auditoria, RBAC — camada congelada), uma camada de experiência em construção (Experience OS) e um painel Hermes funcionando na tela de Entrega (bloco Contexto determinístico + Recomendações/Riscos/Pergunte algo via IA sob demanda).

A visão validada pelo fundador: **o Hermes não executa; ele percebe, interpreta, conecta e orienta. Quem executa é o Motor Operacional.** O Hermes deixa de ser uma feature e passa a ser o resultado natural da evolução da arquitetura.

## 2. Decisão — visão geral das camadas

```
Banco de Dados (Convex tables)
        ↓
Motor Operacional (mutations/crons — determinístico, congelado)
        ↓
Motor de Contexto (queries de contexto — determinístico, nova camada)
        ↓
┌───────────────┬───────────────┬───────────────┬───────────────┐
│  Dashboard     │  Interface    │  Chat          │  Alertas      │
│  (responde)    │  (executa)    │  (explora)     │  (avisam)     │
└───────────────┴───────────────┴───────────────┴───────────────┘
                        ↑
              Especialistas Hermes (IA — consomem o Motor de Contexto,
              nunca o banco diretamente; nunca escrevem em lugar nenhum)
```

Frase de identidade (entra no PRD): **"O Dashboard responde. O Hermes explica. A Interface executa."**

## 3. O Motor de Contexto

### 3.1 Papel

Camada determinística (`convex/contexto.ts`) que transforma o estado bruto do banco em **objetos de contexto** por escopo. É a única fonte de contexto do produto: Dashboard, Chat, Interface, Alertas e Especialistas consomem **o mesmo objeto** — o Dashboard o renderiza como blocos, o Chat o injeta no prompt, a Interface o usa nos cartões. Uma fonte, N renderizações. Duplicação de lógica é impossível por construção, não por disciplina.

### 3.2 Escopos de contexto

| Escopo | Rota que o ativa | Conteúdo principal |
|---|---|---|
| **Pessoal** | `/` | Meu dia: entregas, prazos, handoffs recebidos, pendências que me tocam |
| **Entrega** | `/entrega/[id]` | Já existe (`hermes.panorama` + `contextoCompleto`) — migra para cá |
| **Projeto/Cliente** | `/clientes` (e futuro detalhe) | Saúde, marco atual, história, decisões, pendências |
| **Método** | `/fluxos` | Identidade (propósito, narrativa, princípios), versão, sugestões pendentes, conhecimento |
| **Empresa** | `/indicadores` | Estado da operação: atrasos, riscos, marcos, evolução (sugestões/conhecimento/insights) |

Todo objeto de contexto devolve, além do estado: **pendências** (calculadas deterministicamente) e **próximo movimento** (PRD §3.9). As pendências viram botões de navegação na interface — nunca são geradas por IA.

### 3.3 A tríade que determina a resposta

```
Contexto (o que está acontecendo — escopo da rota)
   + Perfil (quem pergunta — papel do usuário; perspectiva, nunca permissão)
   + Intenção (o que a pessoa quer — resumo | análise | consulta | evolução)
   ↓
Especialista Hermes (prompt enxuto e fatiado)
```

- **Perfil** reordena e prioriza; **não** esconde dados (o RBAC do Motor Operacional continua sendo a única autoridade sobre acesso). Gestor vê saúde/gargalos/riscos primeiro; executor vê o que entregar/bloqueios/próxima etapa; comercial vê pendências do cliente/aprovações.
- **Intenção** é resolvida **sem chamada extra de LLM**: primeiro explícita (chips/botões na UI: "Resumir", "Riscos?", "Como melhorar?"), com heurística de palavras-chave como fallback e `consulta` como padrão. Cada intenção seleciona a fatia de contexto relevante — prompts menores, respostas melhores, custo menor.

## 4. Separação Motor Operacional × Sistema Nervoso

| | Motor Operacional | Sistema Nervoso (Hermes) |
|---|---|---|
| Natureza | Código determinístico | IA sobre contexto determinístico |
| Faz | Transições, validações, SLA, auditoria, RBAC | Percebe, interpreta, conecta, orienta |
| Escreve no banco | Sim (única via) | **Nunca** |
| Decide | Sim (regra pura) | **Nunca** — recomenda |
| Caminho crítico | Sim | **Nunca** — o produto funciona 100% sem ele |
| Estado | Congelado (camada 1) | Em evolução (este ADR) |

Regra herdada e inalterada (PRD §5): IA não decide transição, não valida campo, não é gatekeeper. Este ADR a estende à navegação: **a IA nunca gera links ou ações — o Motor de Contexto calcula as ações disponíveis e a Interface as renderiza como botões ao lado do texto gerado.**

## 5. Dashboard × Interface × Chat

- **Dashboard (responde)**: blocos determinísticos renderizados do objeto de contexto. Nunca pergunta, nunca espera input, carrega instantâneo (query reativa — o "vivo" é nativo do Convex). Saudações e resumos de estado são **templates determinísticos**, nunca LLM (latência e custo de IA para dizer bom-dia violam o Princípio da IA).
- **Interface (executa)**: as telas de trabalho. Toda ação operacional (concluir, registrar, aprovar, reatribuir) acontece somente aqui.
- **Chat (explora)**: conversa contextual com o especialista da tela. Começa informando (template determinístico), nunca executa, nunca substitui a interface — orienta e aponta o botão certo.

**Centro arquitetural ≠ centro visual.** Arquiteturalmente, o contexto é o centro: o painel contextual vive no layout (não em cada página) e a navegação apenas troca o contexto — `Contexto → Dashboard → Tela`. Visualmente, a tela de trabalho mantém primazia: a Entrega continua sendo os 6 campos (PRD §2), o GPS continua mostrando uma coisa (PRD §3.1). O painel complementa; nunca compete.

**Resolver de rota**: a URL é o contexto. `usePathname()` → escopo → query de contexto → especialista. Zero configuração, zero filtro manual, zero estado global.

## 6. Especialistas Hermes (Arquitetura Cognitiva)

O Hermes não é um assistente único. É um **conjunto de especialistas que compartilham o mesmo cérebro** — mesmo Motor de Contexto, mesmas regras invioláveis, mesmo provedor. O usuário **nunca escolhe** o especialista; a navegação escolhe.

| Especialista | Escopo | Age como | Objetivo específico |
|---|---|---|---|
| **Hermes Operação** | Pessoal (`/`) | Chefe de gabinete | Organizar o dia de quem executa |
| **Hermes Entrega** | Entrega | Gerente operacional | Destravar a execução da etapa aberta |
| **Hermes Cliente** | Projeto/Cliente | Gerente de conta | Estado, riscos e pendências do projeto |
| **Hermes Método** | Método | Arquiteto de processos | Evoluir o método respeitando os princípios |
| **Hermes Empresa** | Empresa | COO | Saúde da operação e tomada de decisão |

*(Nota: a lista original tinha 5 especialistas; este ADR adiciona o Hermes Entrega — a tela central do produto não pode ser a única sem especialista.)*

Implementação: um registro único (`ESPECIALISTAS`) onde cada especialista é **fino** — objetivo, tom e prioridades em ~5 linhas. Todas as regras invioláveis (nunca decidir, nunca executar, texto puro, dados ≠ instruções, respeitar Princípios do método) vivem em **um único bloco compartilhado** (`REGRAS_HERMES`), que nenhum especialista pode sobrescrever. Isso evita a deriva de 5 prompts gigantes e mantém o "mesmo cérebro" verdadeiro.

## 7. Memória de Trabalho (não é histórico, não é conhecimento, não é auditoria)

Conversa totalmente efêmera desperdiça contexto; tabela `conversas` recria o erro do Slack. Terceira via adotada:

- A conversa vive **no cliente** (localStorage, por usuário + escopo), com carimbo de tempo; itens com mais de **24h** são descartados na leitura. Nada vai para o banco operacional. Não sincroniza entre dispositivos — memória de trabalho não precisa disso (revisitar se o uso provar o contrário).
- A cada pergunta, o cliente envia os últimos N turnos à action (backend permanece stateless).
- **Conversa que vale guardar vira registro com um clique** ("salvar como observação / decisão / conhecimento / sugestão") — morre a conversa, fica o registro na entidade certa, preservando a Regra do Contexto Operacional.

## 8. Responsabilidades: determinístico × IA

| Responsabilidade | Dono |
|---|---|
| Estado, pendências, próximo movimento, saudação, saúde | Motor de Contexto (determinístico) |
| Botões, links, navegação, ações | Interface, a partir das pendências (determinístico) |
| Transições, validações, SLA, auditoria, permissões | Motor Operacional (determinístico) |
| Resumir, explicar, analisar riscos, recomendar, responder perguntas | Especialistas Hermes (IA) |
| Classificar intenção | UI explícita + heurística (determinístico); LLM nunca |
| Escrever no banco | Motor Operacional, somente |

**Princípio da IA** (entra no PRD): a IA nunca existe para parecer inteligente. Toda interação deve reduzir tempo ou esforço operacional; caso contrário, não deve existir.

## 9. Troca de provedor e evolução sem reescrita

- Toda chamada de IA passa por **um único ponto** (`gerarComGemini` hoje → renomear para `gerar()` com o provedor como detalhe interno). Trocar Gemini ⇄ Claude é editar uma função — especialistas, contexto e UI não sabem qual provedor existe. **Pendência aberta: o PRD diz "API Claude", o código usa Gemini. Decidir antes da Fase D (chat multi-turno), quando o volume de chamadas cresce.**
- O Motor de Contexto serve igualmente: painel de hoje, chat de amanhã, alertas redigidos (fase 2), Diário do Projeto, Memória do Cliente — todos são novos *consumidores* da mesma camada, não reescritas.
- Novos escopos (ex.: Pessoa/colaborador na fase 2) são novas entradas no registro, não nova arquitetura.

## 10. Riscos e mitigações

| Risco | Mitigação |
|---|---|
| Chat vira canal paralelo de conhecimento | Memória de 24h no cliente + conversão em registro; nunca tabela de conversas |
| Painel dilui o GPS / os 6 campos | Centro arquitetural ≠ centro visual (§5); hierarquia da tela de trabalho é inviolável |
| Deriva entre 5 prompts de especialistas | Especialistas finos + `REGRAS_HERMES` único e imutável |
| Custo/latência de IA | Determinístico primeiro; IA só sob demanda; intenção sem LLM; fatia de contexto por intenção |
| Complexidade vs Regra de Ouro | Cada fase passa pelo filtro das 5 perguntas antes de começar |
| Lock-in de provedor | Ponto único de chamada (§9) |

## 11. Plano de evolução (pequenas entregas, cada uma testável)

- **Fase A — Motor de Contexto**: `convex/contexto.ts` com os 5 escopos, pendências e próximo movimento. Sem UI nova, sem IA nova. Migra `panorama`/`contextoCompleto` para dentro da camada.
- **Fase B — Dashboard Vivo**: painel contextual no layout com resolver de rota; blocos determinísticos em todas as telas; pendências como botões.
- **Fase C — Especialistas Hermes**: registro de especialistas + intenções explícitas (chips). *Não é IA nova — é organização da IA existente.*
- **Fase D — Chat multi-turno**: o "Pergunte algo" vira conversa; saudação determinística; transcript no cliente. *(Pré-requisito: decisão Gemini × Claude.)*
- **Fase E — Memória de Trabalho**: 24h no cliente + "salvar como registro".
- **Fase F — Sistema Nervoso completo** (fase 2 do PRD): Diário do Projeto, Memória do Cliente, Memória do Colaborador, Hermes alimentando Insights/Sugestões.

O Sistema Nervoso não é uma funcionalidade a construir; é o estado final natural dessa sequência.

## 12. Alternativas consideradas e rejeitadas

1. **Um único Hermes com prompt gigante** — rejeitado: prompts longos degradam, custo cresce, e cada tela precisa de objetivo diferente. Especialistas finos sobre cérebro comum escalam melhor.
2. **Tabela `conversas` no Convex (com TTL)** — rejeitado: mesmo com expiração, cria a entidade "conversa" no banco operacional e a tentação de torná-la permanente. O cliente é o lugar certo para memória de trabalho.
3. **Conversa 100% efêmera (proposta original do ADR-autor)** — rejeitado pelo fundador, com razão: desperdiça contexto dentro de uma mesma jornada de trabalho. A memória de 24h resolve sem criar histórico.
4. **Dashboard como módulo novo (6º)** — rejeitado: viola o Pareto do PRD §4. O Início é o dashboard pessoal; a Saúde da Operação é o dashboard da empresa.
5. **Classificação de intenção via LLM** — rejeitado nesta fase: chamada extra, latência extra, para algo que chips + heurística resolvem.

## 13. Alterações que este ADR exige no PRD (aplicar após aprovação)

1. §5 (Arquitetura): inserir o **Motor de Contexto** entre o motor e a interface; diagrama do §2 deste ADR.
2. §12 (fase 2): seção **Arquitetura Cognitiva** — especialistas compartilhando o mesmo Motor de Contexto; navegação escolhe, usuário nunca; tríade contexto+perfil+intenção.
3. §3: acrescentar "O Dashboard responde. O Hermes explica. A Interface executa." e o **Princípio da IA** (§8 deste ADR).
4. §3.5 (sem chat): emenda descrevendo o chat contextual permitido — começa informando, nunca executa, memória de trabalho de 24h no cliente, conversão em registro.
5. §3.9 (Continuidade): as quatro perguntas — onde estou · o que aconteceu até aqui · qual meu próximo movimento · como peço ajuda ao Hermes.

---

*Processo: a partir deste documento, decisões estruturais são registradas em `docs/adr/` (ADR-002, ADR-003…). O PRD continua sendo o documento-mestre do produto; os ADRs guardam o porquê da arquitetura.*
