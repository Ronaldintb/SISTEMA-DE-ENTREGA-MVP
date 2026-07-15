import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  empresas: defineTable({
    nome: v.string(),
    slug: v.string(),
  }).index("por_slug", ["slug"]),

  usuarios: defineTable({
    empresaId: v.id("empresas"),
    // clerkId fica opcional até a integração do Clerk (fase de auth real)
    clerkId: v.optional(v.string()),
    nome: v.string(),
    email: v.string(),
    papel: v.string(), // vendas | cs | implantacao | gestor | admin
    ativo: v.boolean(),
    // Perfil livre: o que a pessoa faz — vira contexto para o handoff e,
    // futuramente, para uma IA sugerir/explicar (fase 2).
    descricao: v.optional(v.string()),
  })
    .index("por_empresa", ["empresaId"])
    .index("por_clerk", ["clerkId"]),

  clientes: defineTable({
    empresaId: v.id("empresas"),
    nome: v.string(),
    status: v.string(), // ativo | finalizado | pausado
  }).index("por_empresa", ["empresaId"]),

  fluxos: defineTable({
    empresaId: v.id("empresas"),
    nome: v.string(),
    ativo: v.boolean(),
    versao: v.number(),
    versaoAtualizadaEm: v.optional(v.number()),
    // Identidade humana do método (PRD §6): o resultado que ele produz…
    proposito: v.optional(v.string()),
    // …a Narrativa Operacional: como a empresa descreve o próprio jeito de
    // trabalhar. Na fase 2, o Hermes interpreta em vez de perguntar de novo.
    narrativa: v.optional(v.string()),
    // …e os Princípios: poucas frases curtas que valem para tudo. Filtro
    // moral do método — na fase 2, o Hermes checa sugestões contra eles.
    principios: v.optional(v.array(v.string())),
  }).index("por_empresa", ["empresaId"]),

  etapasTemplate: defineTable({
    fluxoId: v.id("fluxos"),
    ordem: v.number(),
    nome: v.string(),
    objetivo: v.string(),
    // Critério verificável de pronto — exibido dentro do campo Objetivo
    // como "Pronto quando…" (não é um 7º campo).
    resultadoEsperado: v.optional(v.string()),
    comoFazer: v.string(),
    papelResponsavel: v.string(),
    prazoHoras: v.number(),
    camposObrigatorios: v.array(v.string()),
  }).index("por_fluxo", ["fluxoId", "ordem"]),

  processos: defineTable({
    empresaId: v.id("empresas"),
    clienteId: v.id("clientes"),
    fluxoId: v.id("fluxos"),
    status: v.string(), // em_andamento | concluido | pausado
    etapaAtualOrdem: v.number(),
    concluidoEm: v.optional(v.number()),
  })
    .index("por_empresa", ["empresaId"])
    .index("por_cliente", ["clienteId"])
    .index("por_status", ["empresaId", "status"]),

  entregas: defineTable({
    processoId: v.id("processos"),
    etapaTemplateId: v.id("etapasTemplate"),
    empresaId: v.id("empresas"),
    responsavelId: v.id("usuarios"),
    status: v.string(), // aguardando | em_execucao | concluida | atrasada
    prazoEm: v.number(),
    contexto: v.string(), // herdado da entrega anterior
    respostasConclusao: v.optional(
      v.object({
        oQueFiz: v.string(),
        problemas: v.string(),
        recomendacoes: v.string(),
      })
    ),
    iniciadaEm: v.optional(v.number()),
    concluidaEm: v.optional(v.number()),
  })
    .index("por_responsavel", ["responsavelId", "status"])
    .index("por_processo", ["processoId"])
    .index("por_status", ["status"])
    .index("por_empresa", ["empresaId"]),

  comentarios: defineTable({
    entregaId: v.id("entregas"),
    autorId: v.id("usuarios"),
    texto: v.string(),
    // Três níveis de registro (PRD §2): comentário livre ou decisão (o
    // porquê de uma escolha, destacada e permanente). Ausente = comentario.
    tipo: v.optional(v.string()), // comentario | decisao
  }).index("por_entrega", ["entregaId"]),

  // Conhecimento (PRD §2): aprendizado operacional que sobrevive ao projeto.
  // Vinculado à etapa do template onde nasceu — volta automaticamente quando
  // a mesma etapa aparece em outro processo (determinístico, sem IA).
  conhecimentos: defineTable({
    empresaId: v.id("empresas"),
    titulo: v.string(),
    conteudo: v.string(),
    categoria: v.string(),
    etapaTemplateId: v.optional(v.id("etapasTemplate")),
    autorId: v.id("usuarios"),
  })
    .index("por_empresa", ["empresaId"])
    .index("por_etapa", ["etapaTemplateId"]),

  arquivos: defineTable({
    entregaId: v.optional(v.id("entregas")),
    processoId: v.id("processos"),
    nome: v.string(),
    storageId: v.id("_storage"),
    enviadoPor: v.id("usuarios"),
  }).index("por_processo", ["processoId"]),

  // Sugestão (PRD §2, métodos vivos): hipótese de melhoria do método. Nasce
  // na Entrega, vive junto ao fluxo, só o gestor resolve. Aprovada → gestor
  // ajusta as etapas e o fluxo ganha nova versão.
  sugestoes: defineTable({
    empresaId: v.id("empresas"),
    fluxoId: v.id("fluxos"),
    etapaTemplateId: v.optional(v.id("etapasTemplate")),
    processoId: v.optional(v.id("processos")),
    autorId: v.id("usuarios"),
    texto: v.string(),
    status: v.string(), // pendente | aprovada | recusada
    resolvidaPor: v.optional(v.id("usuarios")),
    resolvidaEm: v.optional(v.number()),
  })
    .index("por_empresa", ["empresaId", "status"])
    .index("por_fluxo", ["fluxoId", "status"]),

  // Insight (PRD §2): percepção operacional com origem declarada (Regra do
  // Contexto Operacional). Hoje o gestor cria manualmente; na fase 2 o Hermes
  // alimenta — a IA só muda quem cria, nunca a arquitetura.
  insights: defineTable({
    empresaId: v.id("empresas"),
    titulo: v.string(),
    descricao: v.string(),
    origem: v.string(),
    processoId: v.optional(v.id("processos")),
    etapaTemplateId: v.optional(v.id("etapasTemplate")),
    autorId: v.id("usuarios"),
    implementado: v.boolean(),
  }).index("por_empresa", ["empresaId"]),

  // Log de auditoria imutável: somente INSERT, nunca UPDATE/DELETE.
  eventos: defineTable({
    processoId: v.id("processos"),
    entregaId: v.optional(v.id("entregas")),
    tipo: v.string(), // criado | iniciado | concluido | handoff | atraso | alerta_enviado | comentario | decisao | conhecimento | sugestao | escalonado
    autorId: v.optional(v.id("usuarios")),
    dados: v.string(),
  }).index("por_processo", ["processoId"]),

  notificacoes: defineTable({
    usuarioId: v.id("usuarios"),
    entregaId: v.id("entregas"),
    tipo: v.string(), // handoff | 48h | 24h | 8h | 2h | atrasou | escalonamento | escalonamento_admin
    canal: v.string(), // inapp | email | slack | whatsapp
    lidaEm: v.optional(v.number()),
  })
    .index("por_usuario", ["usuarioId"])
    .index("por_entrega_tipo", ["entregaId", "tipo"]),
});
