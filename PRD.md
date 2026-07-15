# PRD — Sistema Operacional de Entregas

> **Documento-mestre do projeto.** Toda decisão de produto, design e código deve estar alinhada a este documento. Se uma decisão contradiz este PRD, ou o PRD é atualizado primeiro, ou a decisão não entra.

---

## 1. Visão do Produto

### Missão
Eliminar completamente o desperdício operacional causado por comunicação descentralizada, tarefas mal definidas e falta de contexto entre equipes.

### O que o produto É
O lugar onde o trabalho acontece. Um sistema que **conduz pessoas**, não um painel que controla tarefas. O colaborador abre o aplicativo e o sistema responde: *o que fazer, como fazer, até quando, com qual contexto* — e, ao concluir, entrega automaticamente para a próxima pessoa.

### O que o produto NUNCA será
- ERP
- CRM
- Sistema financeiro
- Chat corporativo
- Painel de BI com dezenas de gráficos

### Objetivos mensuráveis
| Objetivo | Meta |
|---|---|
| Tempo gasto organizando informações | Reduzir ≥ 80% |
| Reuniões internas de alinhamento | Reduzir ≥ 50% |
| Perguntas repetidas entre colaboradores | Reduzir a ~zero |

### Posicionamento
**Os concorrentes gerenciam tarefas. Este produto gerencia o conhecimento operacional da empresa.** O fluxo garante que o trabalho aconteça na ordem certa; o sistema garante que a empresa fique mais inteligente a cada entrega. Cada projeto deixa um legado para o próximo.

### Regra de Ouro
**Nenhuma funcionalidade pode aumentar a complexidade. Toda funcionalidade precisa reduzir tempo.**

### Regra do Contexto Operacional
**Nenhuma informação pode existir sem estar vinculada a um contexto operacional.** É a linha que separa este produto de um "Notion com IA" — e ela nunca pode ser cruzada:

- Uma **observação** pertence a uma Entrega.
- Um **handoff** pertence a uma Entrega.
- Uma **decisão** pertence a uma Entrega (e, por ela, ao processo).
- Um **conhecimento** pertence a uma etapa de um método.
- Uma **sugestão** pertence a um método ou processo.
- Um **insight** pertence a um evento operacional (com origem declarada).

Nunca existirá uma nota solta, uma conversa sem contexto ou um documento órfão.

A pergunta que guia todas as decisões: *"Isso reduz o tempo necessário para entregar um projeto?"* Se a resposta não for um **sim muito claro**, a funcionalidade não entra.

### Filtro obrigatório de funcionalidades (as 5 perguntas)
Toda funcionalidade nova só entra no produto se responder **sim** a todas:
1. Ela reduz o tempo de execução?
2. Ela elimina uma comunicação manual?
3. Ela reduz a chance de erro?
4. Um colaborador novo consegue usá-la sem treinamento longo?
5. Se ela não existisse, o trabalho ficaria significativamente pior?

---

## 2. Conceito central: Entrega, nunca Tarefa

O sistema **não cria tarefas**. Cria **Entregas**.

- Tarefa: "Ligar para o cliente." (ação solta, sem resultado definido)
- Entrega: "Cliente treinado e apto para usar o sistema." (resultado verificável)

Toda Entrega exibe **somente seis informações**. Nada mais:

| # | Campo | Conteúdo |
|---|---|---|
| 1 | **Objetivo** | O que deve ser entregue (resultado, não ação). A tela mostra primeiro a **linha de chegada** (Resultado Esperado, quando definido) e só depois o objetivo — o executor entende onde precisa chegar antes de aprender o caminho |
| 2 | **Como chegar** | Passo a passo padrão da empresa (campo `comoFazer`) |
| 3 | **Contexto** | Tudo que a pessoa anterior registrou |
| 4 | **Arquivos** | Tudo necessário para executar |
| 5 | **Prazo** | Data e hora |
| 6 | **Concluir** | Botão |

### Contexto automático (o coração do produto)
Ninguém pergunta "o que aconteceu?". Ao concluir uma Entrega, o executor responde obrigatoriamente três perguntas:
1. **O que fiz?**
2. **Algum problema?**
3. **Alguma recomendação?**

Essas respostas viram **automaticamente** o campo Contexto da próxima etapa. A próxima pessoa abre e está tudo lá.

### Handoff automático
**Ninguém escolhe o próximo passo. O sistema escolhe.**

```
Cliente vendido → Onboarding iniciado → Etapa 1 → Responsável executa
→ Marca concluído → Sistema entrega para a próxima pessoa → Nova etapa
→ ... → Cliente finalizado
```

A sequência de etapas, os responsáveis (por pessoa ou por papel/setor) e os prazos são definidos no **Fluxo** (template). A execução é 100% automática e determinística.

### Níveis de registro (nunca se misturam)
A palavra "comentário" não existe no produto — comentário lembra conversa, e conversa gera bagunça. Cada registro tem um propósito único:

| Nível | O que é | Exemplo |
|---|---|---|
| **Observação** | Algo rápido, vinculado à Entrega | "Cliente enviou logo novo." |
| **Handoff** | Passagem de bastão estruturada, sempre as 3 perguntas | O que fiz · problemas · próximos cuidados. Nunca muda. |
| **Decisão** | O *porquê* de uma escolha — imutável | "Cliente pediu azul, optamos por verde porque…" + autor + data |
| **Conhecimento** | Aprendizado reutilizável, vinculado à etapa do método | "Hostinger exige SSL antes do deploy." |
| **Sugestão** | Hipótese de melhoria do método, pendente até o gestor decidir | "Inverter as etapas 4 e 5." |
| **Insight** | Percepção operacional com origem declarada e status de implementação | "Retrabalho recorrente na aprovação sem revisão." |

**Decisões** existem porque toda empresa perde tempo quando ninguém lembra por que uma escolha foi tomada. Uma decisão é registrada a partir da Entrega (mesmo compositor da observação, marcada como decisão), aparece destacada na Entrega e na linha do tempo do processo, e é imutável como todo evento de auditoria. Isso é governança: não "acho que foi assim", e sim decisão + autor + data + motivo — patrimônio da empresa.

### Métodos vivos (o ciclo fechado)
O sistema não pensa `Projeto → Entrega`. Pensa:

```
Método → Projeto → Entrega → Aprendizado → Método (nova versão)
```

O método (Fluxo) **evolui**: cada mudança nas etapas incrementa a `versao`. O caminho da evolução é determinístico:

1. Durante a execução, qualquer pessoa registra uma **Sugestão** de melhoria do método (a partir da Entrega).
2. A sugestão fica **pendente** no módulo Fluxos, junto ao método a que pertence.
3. Só o **gestor** aprova ou recusa. Aprovou → ele ajusta as etapas no editor e o método ganha nova versão.
4. Todo projeto novo já nasce com o método melhorado.

Na fase 2, o Hermes passa a *detectar* padrões e propor sugestões sozinho ("essa melhoria apareceu em 17 projetos — deseja atualizar o método?") — mas a aprovação continua sendo humana, sempre.

### Conhecimento (a quarta entidade)
Além de Clientes, Fluxos e Entregas, existe **Conhecimento**: aprendizado operacional que sobrevive ao projeto. Não é comentário, não é arquivo, não é projeto.

- **Como nasce**: ao concluir uma Entrega, o executor pode (opcionalmente) registrar um aprendizado ("descobri uma forma melhor de configurar o servidor"). Também pode ser registrado avulso pelo gestor.
- **Como volta**: o conhecimento fica vinculado à etapa do fluxo onde nasceu. Quando a mesma etapa aparece em outro processo, a Entrega exibe automaticamente "Conhecimento interno relacionado". **Vínculo determinístico por etapa do template — sem IA no caminho.**
- **Regra**: registrar conhecimento é sempre opcional e nunca bloqueia a conclusão.

---

## 3. Princípios de UX (inegociáveis)

1. **O app é um GPS, não um painel administrativo.** Ao abrir, mostra uma coisa: *o que preciso fazer agora*. Não mostra gráficos, KPIs, widgets.
2. **Máximo 3 ações por tela.** Mais que isso gera análise e paralisia.
3. **Uma decisão por vez.** Nunca apresentar escolhas simultâneas ao executor.
4. **Zero menus desnecessários.** Navegação mínima: os 5 módulos, nada mais.
5. **Sem chat.** Proibido chat separado. Todo registro vive **dentro da Entrega** (observações e decisões vinculadas). Estrutura: Entrega → Registros → Histórico → Conclusão. O Hermes (fase 2, §12) não é exceção: é painel contextual da tela aberta, nunca um canal de conversa paralelo.
6. **Minimalismo visual.** A interface é minimalista: neutros (cinza, branco, preto) como base, uma cor de ação primária (azul) e **cores de status com significado fixo** — verde (concluído/no prazo), amarelo (atenção/vencendo), vermelho (atrasado). Cor de status é informação, nunca decoração, e seu significado nunca muda. Fora isso, a paleta serve à clareza. *(Regra original "apenas 6 cores" flexibilizada em jul/2026 por decisão do fundador — ver ADR-002.)*
7. **Colaborador novo usa sem treinamento.** Se precisa de manual, a tela está errada.
8. **O produto deve parecer conversar com o usuário, mas nunca depender de uma conversa para funcionar.** A experiência é acolhedora, guiada e contextual; o motor é determinístico, auditável e previsível. Essa frase impede os dois extremos: o sistema frio e burocrático, e o chat onde tudo acontece por conversa.
9. **Princípio da Continuidade.** Nenhuma tela pode terminar em um estado passivo. Sempre deve existir um **Próximo Movimento** claro — a próxima ação natural daquele contexto (não é tarefa, não é etapa, não é sugestão) — derivado do estado atual do sistema, que conduza o usuário naturalmente para a próxima ação. O próximo movimento é **determinístico, baseado no estado do sistema, e não depende do Hermes ou de IA**. Nunca existe vazio; sempre existe continuidade — o usuário não pensa, apenas continua. *Regra da Continuidade (filtro de toda tela futura): em menos de 5 segundos, a tela responde "Onde estou?" e "Qual é o próximo movimento?". Se não responde, precisa ser simplificada.*

### Dashboard único
Existe **um** dashboard, com exatamente quatro visões:
- **Hoje**
- **Essa semana**
- **Atrasado**
- **Próximo vencimento**

Fim. Nenhum outro gráfico na visão do executor.

---

## 4. Módulos (Pareto aplicado — apenas 5)

| Módulo | O que é |
|---|---|
| **1. Clientes** | Quem está sendo atendido. Cadastro mínimo + lista de fluxos ativos do cliente. |
| **2. Fluxos** | Templates de processo: Onboarding, Implantação, Suporte, Renovação, Projetos. Definem etapas, responsáveis, prazos, passo a passo e campos obrigatórios. Abriga também o **Conhecimento da empresa** (aprendizados vinculados às etapas — o método vive aqui). |
| **3. Entregas** | Onde o trabalho acontece. A tela central do produto. |
| **4. Pessoas** | Quem faz. Usuários, papéis/setores, carga atual. |
| **5. Indicadores** | Somente o necessário (visão de gestor): entregas atrasadas, tempo médio por etapa, gargalos. Nada além disso. |

---

## 5. Arquitetura técnica

| Camada | Tecnologia | Papel |
|---|---|---|
| Frontend | **Next.js (React) + Tailwind** | Interface GPS, telas mínimas |
| Autenticação | **Clerk** | Login, sessões, papéis (RBAC via metadata) |
| Backend + Banco | **Convex** | Fonte única de verdade. Queries reativas (tempo real nativo), mutations (transições), crons (SLA), actions (integrações externas) |
| IA (fase 2) | **API Claude** via Convex Action | Resumo de contexto no handoff, redação de alertas. **Camada auxiliar, nunca no caminho crítico.** |
| Notificações | Fase 1: in-app + e-mail · Fase 2: Slack · Fase 3: WhatsApp (Meta Cloud API) | Alertas de prazo e handoff |

### Decisão arquitetural inegociável
O motor de workflow (etapas, transições, validações, SLA, auditoria) é **código determinístico no Convex** — nunca um agente de IA. IA não decide transição, não valida campo obrigatório, não é gatekeeper. IA apenas resume e redige.

### Por que Convex
O requisito nº 1 (handoff instantâneo — a Entrega aparece na tela da próxima pessoa no momento da conclusão) é nativo nas queries reativas do Convex. Zero infraestrutura de WebSocket/filas.

---

## 6. Arquitetura de dados

Entidades (tabelas Convex):

### `empresas`
Multi-tenant desde o início. `nome`, `slug`, `criadoEm`.

### `usuarios`
Espelho do Clerk. `clerkId`, `empresaId`, `nome`, `email`, `papel` (ex.: vendas, cs, implantacao, gestor, admin), `ativo`.

### `clientes`
`empresaId`, `nome`, `responsavelComercial`, `status` (ativo, finalizado, pausado), `criadoEm`.

### `fluxos` (templates — os métodos)
`empresaId`, `nome` (ex.: "Onboarding"), `ativo`, `versao`, `versaoAtualizadaEm?`, e a identidade humana do método:
- `proposito?` — o resultado que o método existe para produzir ("transformar um briefing aprovado em um site publicado, validado pelo cliente"). O usuário não monta etapas; ele entende o que o método entrega.
- `narrativa?` — **Narrativa Operacional**: como a empresa descreve, em texto livre, seu jeito de trabalhar. Pertence ao método, é editável e fica visível ao lado do editor de etapas. Quando o Hermes chegar (fase 2), ele interpreta a narrativa em vez de perguntar de novo — o contexto histórico já existe.
- `principios?` — **Princípios**: poucas frases curtas que valem para tudo ("Sempre deixar contexto", "Nunca concluir sem validar", "Toda decisão importante é registrada"). São o filtro moral do método: na fase 2, o Hermes verifica se cada sugestão de melhoria respeita os princípios da empresa antes de propor.

A identidade completa do método tem quatro elementos, nesta ordem: **Propósito → Narrativa → Princípios → Etapas**.

### `etapasTemplate`
`fluxoId`, `ordem`, `nome`, `objetivo`, `resultadoEsperado?` (critério verificável de pronto — a **linha de chegada**, exibida no topo do campo Objetivo, antes do objetivo e do como chegar; não é um 7º campo), `comoFazer` (passo a passo em markdown; na interface o rótulo é "Como chegar"), `papelResponsavel` (papel, não pessoa — o sistema resolve quem), `prazoHoras` (SLA), `camposObrigatorios[]` (o que precisa estar preenchido para concluir).

### `processos` (instância de um fluxo rodando para um cliente)
`empresaId`, `clienteId`, `fluxoId`, `status` (em_andamento, concluido, pausado), `etapaAtualOrdem`, `iniciadoEm`, `concluidoEm`.

### `entregas` (instância de etapa — a unidade central do produto)
`processoId`, `etapaTemplateId`, `responsavelId`, `status` (aguardando, em_execucao, concluida, atrasada), `prazoEm`, `contexto` (herdado da entrega anterior), `respostasConclusao` ({oQueFiz, problemas, recomendacoes}), `iniciadaEm`, `concluidaEm`.

### `comentarios` (Observações e Decisões)
Sempre vinculados: `entregaId`, `autorId`, `texto`, `tipo` (comentario = observação | decisao), `criadoEm`. **Não existe registro sem Entrega.** Decisões são destacadas na tela e na auditoria. (Nome da tabela mantido por compatibilidade; o conceito no produto é Observação.)

### `conhecimentos`
`empresaId`, `titulo`, `conteudo`, `categoria`, `etapaTemplateId?` (vínculo determinístico com a etapa onde nasceu), `autorId`, `criadoEm`.

### `sugestoes` (hipóteses de melhoria do método)
`empresaId`, `fluxoId`, `etapaTemplateId?`, `processoId?`, `autorId`, `texto`, `status` (pendente | aprovada | recusada), `resolvidaPor?`, `resolvidaEm?`. Nasce na Entrega, vive junto ao método, só o gestor resolve.

### `insights` (percepções operacionais)
`empresaId`, `titulo`, `descricao`, `origem` (de onde veio — obrigatório, pela Regra do Contexto Operacional), `processoId?`, `etapaTemplateId?`, `autorId`, `implementado` (boolean). Hoje criados manualmente pelo gestor (em Indicadores); na fase 2, o Hermes passa a alimentá-los. **A IA só muda quem cria — nunca a arquitetura.**

### `arquivos`
`entregaId` (ou `processoId` para arquivos do processo inteiro), `nome`, `storageId` (Convex File Storage), `enviadoPor`, `criadoEm`.

### `eventos` (auditoria — o "respaldo")
Log imutável, só INSERT: `processoId`, `entregaId?`, `tipo` (criado, iniciado, concluido, handoff, atraso, alerta_enviado, comentario, escalonado), `autorId?`, `dados`, `criadoEm`. Nenhum evento é editado ou apagado.

### `notificacoes`
`usuarioId`, `entregaId`, `tipo` (48h, 24h, 8h, 2h, atrasou, handoff), `canal` (inapp, email, slack, whatsapp), `enviadaEm`, `lidaEm?`. Garante que nenhum alerta é enviado duas vezes.

---

## 7. Fluxos de negócio

### 7.1 Ciclo de vida de um processo
1. Gestor/vendedor cria o cliente e inicia um processo escolhendo o fluxo (ex.: Onboarding). **Únicas decisões humanas do ciclo.**
2. O sistema cria a Entrega da etapa 1, resolve o responsável (pelo papel definido no template), calcula o prazo e notifica.
3. O responsável abre a Entrega: vê os 6 campos. Executa.
4. Ao clicar em **Concluir**: o sistema valida os campos obrigatórios; se faltar algo, bloqueia e diz exatamente o que falta. Se ok, exige as 3 respostas de contexto.
5. O sistema conclui a Entrega, grava evento de auditoria, cria a Entrega da próxima etapa **já com o contexto herdado**, resolve o próximo responsável e notifica. Tela da próxima pessoa atualiza em tempo real.
6. Última etapa concluída → processo `concluido` → evento final → indicador atualizado.

### 7.2 Resolução de responsável
O template define um **papel** (ex.: "implantacao"). Regra de resolução, nesta ordem:
1. Se há apenas uma pessoa ativa com o papel → ela.
2. Se há várias → a com **menos entregas ativas** (balanceamento simples).
3. Empate → a que recebeu entrega há mais tempo.
Zero decisão humana; regra pura.

### 7.3 Fluxos suportados no MVP
Onboarding, Implantação, Suporte, Renovação, Projetos internos — todos são apenas **templates diferentes no módulo Fluxos**. O motor é um só.

### 7.4 Exceções (regras determinísticas, sem julgamento)
- **Pausar processo**: gestor pode pausar (cliente sumiu, aguardando terceiro). Congela prazos. Evento registrado.
- **Devolver etapa**: se o executor não consegue prosseguir por pendência da etapa anterior, pode devolver **uma etapa** com justificativa obrigatória. Evento registrado, responsável anterior notificado.
- **Reatribuir**: apenas gestor reatribui responsável. Evento registrado.

---

## 8. Regras de automação

### 8.1 Alertas de prazo (cadência fixa — e mais nada)
Cron do Convex varre entregas ativas e dispara, por entrega, no máximo estes alertas:

```
vence em 48h → vence em 24h → vence em 8h → vence em 2h → ATRASOU
```

Depois de "atrasou": um único alerta de escalonamento ao gestor. **Fim. Sem notificação recorrente infinita.**

### 8.2 Escalonamento
- Entrega atrasada → responsável recebe alerta "atrasou" + gestor do setor é notificado 1x.
- Entrega atrasada há mais de 50% do SLA original → notificação única ao admin da empresa.

### 8.3 Bloqueios
- Concluir sem campos obrigatórios → bloqueado, com lista exata do que falta.
- Concluir sem as 3 respostas de contexto → bloqueado.
- Editar entrega concluída → proibido (auditoria imutável). Correções viram comentário.

### 8.4 Handoff
- Criação da próxima entrega, herança de contexto, resolução de responsável e notificação: tudo em **uma única mutation atômica**. Ou acontece tudo, ou nada.

---

## 9. Protótipos de telas (wireframe conceitual)

### Tela 1 — Início (o GPS)
```
┌────────────────────────────────────┐
│  Olá, Maria.                       │
│                                    │
│  SUA PRÓXIMA ENTREGA:              │
│  ┌──────────────────────────────┐  │
│  │ Treinar cliente ACME         │  │
│  │ 🟡 Vence em 6h               │  │
│  │           [ABRIR ENTREGA]    │  │
│  └──────────────────────────────┘  │
│                                    │
│  Hoje (2) · Semana (5) · Atrasado (0) │
└────────────────────────────────────┘
```
Ações na tela: **1** (Abrir entrega). Os contadores são navegação, não ação.

### Tela 2 — Entrega (os 6 campos)
```
┌────────────────────────────────────┐
│ ← Voltar        Treinar cliente ACME│
│ 🟡 Vence em 6h · Onboarding, etapa 3/5│
│                                    │
│ RESULTADO ESPERADO                 │
│ Cliente executa as tarefas         │
│ principais sem ajuda, e confirmou. │
│ Objetivo: cliente treinado e apto  │
│ a usar o sistema sozinho.          │
│                                    │
│ COMO CHEGAR           [expandir]   │
│ 1. Agendar sessão... 2. ...        │
│                                    │
│ CONTEXTO (de João, etapa anterior) │
│ "Fiz a configuração X. Cliente     │
│ prefere horário da manhã. Atenção  │
│ ao módulo financeiro."             │
│                                    │
│ ARQUIVOS (3)                       │
│ 📎 contrato.pdf · 📎 acessos.xlsx  │
│                                    │
│ [REGISTRAR]          [✓ CONCLUIR]  │
└────────────────────────────────────┘
```
Ações: **3** (Voltar, Registrar, Concluir). O botão Registrar abre um único compositor onde a pessoa escolhe o nível: observação, decisão ou sugestão de melhoria do método.

### Tela 3 — Conclusão (modal, baseada em pergunta)
O sistema não abre um formulário. Ele pergunta:

```
Você entregou exatamente o que
esta etapa prometia?

   [AINDA NÃO]        [SIM →]
```

- **Sim** → checklist obrigatório + as 3 perguntas de contexto → `[CONFIRMAR ENTREGA]`.
- **Ainda não** → "O que impediu?" → vira **observação registrada** na entrega, que continua em execução. Não existe "conclusão parcial": o motor (handoff determinístico, auditoria imutável) está congelado — a pergunta aproxima o sistema da realidade sem corromper a camada 1.

```
O que você fez?        [________]
Algum problema?        [________]
Alguma recomendação?   [________]
💡 Aprendizado?        [________]  (opcional)
              [CONFIRMAR ENTREGA]
```

### Tela 4 — Fluxos (gestor)
Lista de templates → editor de etapas: ordem, nome, objetivo, como fazer, papel responsável, prazo, campos obrigatórios. Simples, formulário vertical.

### Tela 5 — Indicadores (gestor)
Quatro números grandes: atrasadas · concluídas na semana · tempo médio por etapa · gargalo atual (etapa com maior atraso médio). Sem gráficos elaborados no MVP.

---

## 10. Critérios de aceitação (por funcionalidade do MVP)

| Funcionalidade | Critério de aceitação |
|---|---|
| Handoff automático | João conclui → entrega de Maria aparece na tela dela **sem refresh**, com contexto herdado, em < 2s |
| Contexto automático | Maria abre a entrega e vê as 3 respostas de João sem perguntar nada a ninguém |
| Bloqueio de conclusão | Concluir sem campo obrigatório exibe exatamente o que falta e não transiciona |
| Alertas | Entrega com prazo em 47h recebe alerta de 48h uma única vez; nunca duplica |
| Auditoria | Todo evento do processo aparece na linha do tempo, imutável, com autor e horário |
| GPS | Usuário novo faz login e em ≤ 2 cliques está executando sua entrega |
| Resolução de responsável | Com 2 implantadores, entregas alternam por carga sem intervenção humana |

---

## 11. Plano de testes

### Cenários E2E obrigatórios (validar a cada release)
1. **Fluxo feliz completo**: criar cliente → iniciar Onboarding (3 etapas, 3 papéis) → concluir as 3 em sequência → processo concluído, auditoria completa, contextos herdados.
2. **Handoff em tempo real**: duas sessões abertas (João e Maria); João conclui; a tela de Maria atualiza sem reload.
3. **Bloqueio**: tentar concluir sem campo obrigatório e sem respostas de contexto → ambos bloqueados com mensagem exata.
4. **SLA**: entrega com prazo manipulado para +47h → cron dispara alerta 48h; avançar relógio → 24h, 8h, 2h, atrasou, escalonamento; verificar zero duplicatas em `notificacoes`.
5. **Devolução**: Maria devolve para João com justificativa → João notificado, evento registrado.
6. **Balanceamento**: 4 processos iniciados com 2 implantadores → distribuição 2/2.
7. **Permissões**: executor não edita fluxos; só gestor reatribui; usuário não vê entregas de outra empresa (multi-tenant).
8. **Imutabilidade**: tentar editar entrega concluída → rejeitado.

### Testes de unidade prioritários
Resolução de responsável, cálculo de prazos, validação de campos obrigatórios, cadência de alertas (função pura: dado prazo e agora, qual alerta dispara).

---

## 12. Roadmap

### Fase 1 — MVP (o esqueleto que já entrega valor)
1. Clerk + papéis · 2. Módulo Fluxos (editor de templates) · 3. Motor de handoff (mutation atômica) · 4. Tela GPS + Tela Entrega · 5. Cron de SLA + notificação in-app e e-mail · 6. Linha do tempo/auditoria · 7. Indicadores mínimos.

### Fase 1.5 — Conhecimento operacional (determinístico, sem IA)
Decisões (registro do porquê, destacado e imutável) · Conhecimento (aprendizado vinculado à etapa, reaparece automaticamente na mesma etapa de processos futuros) · Métodos vivos (sugestões pendentes → aprovação do gestor → nova versão do fluxo) · Insights (entidade pronta, alimentada manualmente — a IA da fase 2 só muda quem cria) · Exceções §7.4 (pausar, devolver, reatribuir).

### Fase X — Experience OS (antes do Sistema Nervoso)
O projeto tem três camadas: **Motor** (fases 1 e 1.5 — congelado, maduro), **Experiência** (esta fase) e **Sistema Nervoso** (fase 2). Não estamos "melhorando telas"; estamos desenhando um sistema operacional de experiência — tudo que faz o sistema parecer vivo, **sem IA, sem prompts, sem LLM. Só UX.**

**Sprint 1 — O primeiro minuto do usuário.** Objetivo único: eliminar qualquer sensação de vazio. Saudação personalizada (com hora do dia) · empty states inteligentes (nunca "nenhum X encontrado"; sempre um convite com próximo passo) · renomeação dos módulos (Fluxos → **Como Trabalhamos** · Clientes → **Em andamento** · Indicadores → **Saúde da Operação** · Pessoas → **Equipe**; rotas mantidas) · onboarding guiado com wizard inicial ("Vamos colocar sua operação para funcionar — menos de 5 minutos"), onde a Narrativa Operacional nasce. Nada mais.

**Sprint 2 — Tornar o sistema vivo.** História do Projeto (não "linha do tempo" — todo software tem linha do tempo; história é narrativa: "João concluiu Desenvolvimento → Maria iniciou Homologação → decisão registrada". Os marcos são as etapas do método — componente, nunca entidade paralela; a auditoria `eventos` continua sendo a fonte) · Cartão de saúde do projeto ("Este projeto está saudável. Nenhum risco identificado. Próximo marco: X" — 100% derivado do estado atual, sem IA) · Capa do Projeto (método + versão, responsável, status, última decisão, próximo marco — entendível em 5 segundos) · Identidade do Método (vN · execuções · tempo médio · última melhoria) · destaque do handoff em tempo real no GPS ("⚡ acabou de chegar").

**Candidata (sem sprint definido) — Jornada.** Visão alternativa do método: as etapas agrupadas em fases visuais (Descoberta ○ Planejamento ○ Design ○ …). Não muda o banco, não muda o motor — é só outra forma de visualizar. Útil para empresas maiores; entra quando houver métodos longos o bastante para justificar.

**Sprint 3 — Evolução contínua.** A empresa percebe que aprende: conclusão baseada em pergunta (Tela 3) · evolução visível na Saúde da Operação (versões de método, sugestões, conhecimentos, insights implementados).

**Critério de aceitação da fase**: *uma pessoa que nunca viu o produto, em 15 minutos, entende como a empresa trabalha e executa uma entrega — sem treinamento e sem manual.* Se falhar, o problema é experiência, não código.

### Fase 2 — Sistema Nervoso (Hermes)
O Hermes **não é uma feature. É a camada cognitiva do sistema** — por isso a fase não se chama "IA": toda a arquitetura de registro (decisões, conhecimento, sugestões, insights) já existe e funciona sem ele; o Hermes passa a *alimentar e conectar* o que hoje é manual.

O Hermes **não é um chat**. Chat permanente recria o erro do Slack/Teams: a conversa cresce, ninguém encontra nada, o contexto se perde. O Hermes é um **painel lateral contextual** presente nas telas do sistema, com quatro blocos fixos: **Contexto · Recomendações · Riscos · Pergunte algo**.

Regras inegociáveis do Hermes:
1. **Ele nunca começa perguntando "em que posso ajudar?". Ele começa informando** — status, prazo restante, próxima etapa, última alteração — sem que ninguém pergunte.
2. Toda conversa é **sobre o contexto da tela aberta**. Nunca conversa infinita, nunca canal paralelo.
3. **IA continua fora do caminho crítico** (§5): o Hermes resume, redige e sugere. Nunca decide transição, nunca valida campo, nunca é gatekeeper.
4. Sugestões de melhoria de método ("nas últimas 3 entregas desta etapa houve retrabalho — sugiro adicionar uma validação") **só viram mudança com aprovação explícita do gestor**. O ciclo é: empresa executa → Hermes observa → Hermes propõe → gestor aprova → método melhora → próximo projeto nasce melhor.

Entregas da fase 2:
- **Painel Hermes** nas telas de Entrega, Cliente e Início.
- **Diário do Projeto**: narrativa cronológica gerada pelo Hermes a partir dos `eventos` (a auditoria continua sendo a fonte da verdade; o diário é a leitura humana dela — "o que aconteceu nesse projeto?" respondido em 2 minutos).
- **Memória do Cliente**: histórico, preferências, tom de comunicação, pessoas-chave, riscos e decisões — o próximo projeto do mesmo cliente nunca começa do zero.
- **Memória do Colaborador**: pontos fortes e padrões de trabalho, **para ajudar a alocar e contextualizar, nunca para avaliar ou ranquear pessoas**.
- **Sugestão de conhecimento**: Hermes percebe que um conhecimento interno acelera a entrega aberta e o oferece.
- **Hermes alimenta Insights e Sugestões**: detecção de padrões nos `eventos` ("essa melhoria apareceu em 17 projetos") vira registro nas entidades que já existem desde a fase 1.5 — a aprovação continua humana.
- Resumo de contexto ao concluir · redação de alertas · Slack · anexos com preview.

### Fase 3 — Expansão
WhatsApp (Meta Cloud API) · Portal do cliente (visão externa do progresso) · Métricas de eficiência de handoff.

**Regra do roadmap**: nada da fase 2 começa antes do critério de aceitação da fase 1 passar completo. *Exceção registrada (jul/2026, decisão do fundador): o Painel Hermes da tela de Entrega foi antecipado — Contexto determinístico + Recomendações/Riscos/Pergunte algo via IA sob demanda, fora do caminho crítico. O restante da fase 2 segue a regra.*
