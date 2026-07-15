import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { exigirGestor, usuarioAtual } from "./autenticacao";

export const listar = query({
  args: {},
  handler: async (ctx) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return [];
    const fluxos = await ctx.db
      .query("fluxos")
      .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
      .collect();
    const resultado = [];
    for (const f of fluxos) {
      const etapas = await ctx.db
        .query("etapasTemplate")
        .withIndex("por_fluxo", (q) => q.eq("fluxoId", f._id))
        .collect();
      resultado.push({ ...f, etapas: etapas.sort((a, b) => a.ordem - b.ordem) });
    }
    return resultado;
  },
});

// Lista só os fluxos ativos — usada no seletor de "iniciar processo".
export const listarAtivos = query({
  args: {},
  handler: async (ctx) => {
    const usuario = await usuarioAtual(ctx);
    if (!usuario) return [];
    const fluxos = await ctx.db
      .query("fluxos")
      .withIndex("por_empresa", (q) => q.eq("empresaId", usuario.empresaId))
      .collect();
    return fluxos.filter((f) => f.ativo);
  },
});

export const criar = mutation({
  args: {
    nome: v.string(),
    proposito: v.optional(v.string()),
    narrativa: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    if (!args.nome.trim()) throw new ConvexError("Informe o nome do fluxo");
    return await ctx.db.insert("fluxos", {
      empresaId: gestor.empresaId,
      nome: args.nome.trim(),
      ativo: true,
      versao: 1,
      proposito: args.proposito?.trim() || undefined,
      narrativa: args.narrativa?.trim() || undefined,
    });
  },
});

// Identidade humana do método (PRD §6): propósito e Narrativa Operacional.
// Editar identidade não muda etapas — não gera nova versão do método.
export const atualizarIdentidade = mutation({
  args: {
    fluxoId: v.id("fluxos"),
    proposito: v.optional(v.string()),
    narrativa: v.optional(v.string()),
    principios: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    const fluxo = await ctx.db.get(args.fluxoId);
    if (!fluxo || fluxo.empresaId !== gestor.empresaId) throw new ConvexError("Fluxo não encontrado");
    const principios = args.principios
      ?.map((p) => p.trim())
      .filter(Boolean);
    await ctx.db.patch(args.fluxoId, {
      ...(args.proposito !== undefined ? { proposito: args.proposito.trim() || undefined } : {}),
      ...(args.narrativa !== undefined ? { narrativa: args.narrativa.trim() || undefined } : {}),
      ...(principios !== undefined
        ? { principios: principios.length > 0 ? principios : undefined }
        : {}),
    });
  },
});

// Modelos prontos: fluxo completo em um clique, editável depois. O 80/20
// para a empresa começar a operar sem montar etapa por etapa.
const MODELOS: Record<
  string,
  {
    nome: string;
    etapas: {
      nome: string;
      objetivo: string;
      resultadoEsperado?: string;
      comoFazer: string;
      papelResponsavel: string;
      prazoHoras: number;
      camposObrigatorios: string[];
    }[];
  }
> = {
  site: {
    nome: "Criação de Site",
    etapas: [
      {
        nome: "Venda e briefing",
        objetivo:
          "Negócio fechado e briefing completo: referências visuais, conteúdo, domínio e prazo combinados com o cliente.",
        resultadoEsperado:
          "Briefing anexado nesta entrega, com materiais do cliente e prazo registrado — quem desenvolve não precisa perguntar nada.",
        comoFazer:
          "1. Confirmar fechamento e pagamento/sinal\n2. Preencher briefing com o cliente (objetivo do site, páginas, referências)\n3. Coletar logo, textos e imagens\n4. Confirmar domínio e hospedagem\n5. Anexar tudo nesta entrega",
        papelResponsavel: "vendas",
        prazoHoras: 24,
        camposObrigatorios: ["Briefing preenchido", "Materiais do cliente anexados", "Prazo combinado com o cliente"],
      },
      {
        nome: "Desenvolvimento",
        objetivo: "Site desenvolvido conforme o briefing, navegável em link de homologação.",
        resultadoEsperado:
          "Site responsivo, publicado em homologação, sem erros críticos.",
        comoFazer:
          "1. Ler o briefing e os materiais anexados\n2. Montar estrutura e páginas\n3. Aplicar identidade visual\n4. Revisar em celular e desktop\n5. Publicar em link de homologação e anexar aqui",
        papelResponsavel: "implantacao",
        prazoHoras: 120,
        camposObrigatorios: ["Link de homologação anexado", "Testado em celular e desktop"],
      },
      {
        nome: "Revisão com o cliente",
        objetivo: "Cliente revisou o site e aprovou, ou pediu ajustes específicos e registrados.",
        resultadoEsperado:
          "Aprovação por escrito do cliente, ou lista de ajustes registrada ponto a ponto nesta entrega.",
        comoFazer:
          "1. Enviar o link de homologação ao cliente\n2. Coletar feedback ponto a ponto\n3. Registrar cada ajuste pedido no comentário desta entrega\n4. Obter aprovação final por escrito",
        papelResponsavel: "vendas",
        prazoHoras: 48,
        camposObrigatorios: ["Aprovação do cliente registrada"],
      },
      {
        nome: "Publicação e entrega",
        objetivo: "Site no ar no domínio final, acessos entregues ao cliente.",
        resultadoEsperado:
          "Site acessível no domínio final e cliente com todos os acessos em mãos.",
        comoFazer:
          "1. Aplicar ajustes aprovados\n2. Publicar no domínio final\n3. Testar tudo em produção\n4. Enviar acessos e orientações ao cliente",
        papelResponsavel: "implantacao",
        prazoHoras: 24,
        camposObrigatorios: ["Site no ar no domínio final", "Acessos entregues ao cliente"],
      },
    ],
  },
  onboarding: {
    nome: "Onboarding de Cliente",
    etapas: [
      {
        nome: "Coleta de informações",
        objetivo: "Todas as informações do cliente coletadas: contrato, dados de acesso e expectativas alinhadas.",
        resultadoEsperado:
          "Contrato e acessos anexados; próxima etapa começa sem nenhuma pendência de informação.",
        comoFazer:
          "1. Confirmar assinatura do contrato\n2. Coletar dados de acesso e contatos\n3. Registrar expectativas e prazos combinados\n4. Anexar contrato e documentos",
        papelResponsavel: "vendas",
        prazoHoras: 24,
        camposObrigatorios: ["Contrato assinado anexado", "Dados de acesso coletados"],
      },
      {
        nome: "Configuração inicial",
        objetivo: "Ambiente do cliente configurado e pronto para o treinamento.",
        resultadoEsperado:
          "Todos os usuários do cliente conseguem fazer login e os módulos contratados estão ativos.",
        comoFazer:
          "1. Criar ambiente do cliente\n2. Cadastrar usuários\n3. Ativar módulos contratados\n4. Testar login de cada usuário",
        papelResponsavel: "cs",
        prazoHoras: 48,
        camposObrigatorios: ["Ambiente configurado", "Usuários criados e testados"],
      },
      {
        nome: "Treinamento",
        objetivo: "Cliente treinado e apto a usar o produto sozinho.",
        resultadoEsperado:
          "Cliente executa as tarefas principais sem ajuda, e confirmou isso.",
        comoFazer:
          "1. Agendar sessão de treinamento\n2. Conduzir com o roteiro padrão\n3. Validar que o cliente executa as tarefas principais sem ajuda",
        papelResponsavel: "implantacao",
        prazoHoras: 72,
        camposObrigatorios: ["Treinamento realizado", "Cliente confirmou aptidão"],
      },
      {
        nome: "Acompanhamento da primeira semana",
        objetivo: "Cliente usando ativamente, dúvidas iniciais resolvidas, sem risco de abandono.",
        resultadoEsperado:
          "Uso ativo verificado e nenhuma dúvida pendente após o contato de acompanhamento.",
        comoFazer:
          "1. Verificar uso nos primeiros dias\n2. Contatar o cliente para colher dúvidas\n3. Resolver pendências\n4. Registrar situação final",
        papelResponsavel: "cs",
        prazoHoras: 168,
        camposObrigatorios: ["Contato de acompanhamento feito"],
      },
    ],
  },
  suporte: {
    nome: "Suporte",
    etapas: [
      {
        nome: "Triagem",
        objetivo: "Chamado entendido, classificado e com todas as informações para resolver.",
        resultadoEsperado:
          "Quem for resolver consegue começar sem voltar a perguntar nada ao cliente.",
        comoFazer:
          "1. Ler o pedido do cliente\n2. Reproduzir/entender o problema\n3. Registrar prints e detalhes\n4. Classificar urgência",
        papelResponsavel: "cs",
        prazoHoras: 4,
        camposObrigatorios: ["Problema descrito com detalhes"],
      },
      {
        nome: "Resolução",
        objetivo: "Problema resolvido ou solução de contorno aplicada e documentada.",
        resultadoEsperado:
          "Correção testada e o que foi feito está documentado nesta entrega.",
        comoFazer:
          "1. Analisar o contexto da triagem\n2. Aplicar a correção\n3. Testar\n4. Documentar o que foi feito",
        papelResponsavel: "implantacao",
        prazoHoras: 24,
        camposObrigatorios: ["Solução aplicada e testada"],
      },
      {
        nome: "Confirmação com o cliente",
        objetivo: "Cliente confirmou que o problema foi resolvido.",
        resultadoEsperado:
          "Confirmação do cliente registrada — o chamado só termina quando ele diz que terminou.",
        comoFazer: "1. Avisar o cliente\n2. Pedir confirmação\n3. Registrar a confirmação aqui",
        papelResponsavel: "cs",
        prazoHoras: 24,
        camposObrigatorios: ["Confirmação do cliente registrada"],
      },
    ],
  },
};

export const listarModelos = query({
  args: {},
  handler: async () => {
    return Object.entries(MODELOS).map(([chave, m]) => ({
      chave,
      nome: m.nome,
      etapas: m.etapas.map((e) => e.nome),
    }));
  },
});

export const criarDeModelo = mutation({
  args: {
    modelo: v.string(),
    // O wizard de onboarding passa a identidade que o gestor escreveu — o
    // modelo entrega as etapas, mas o método é da empresa.
    nome: v.optional(v.string()),
    proposito: v.optional(v.string()),
    narrativa: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    const modelo = MODELOS[args.modelo];
    if (!modelo) throw new ConvexError("Modelo não encontrado");

    const fluxoId = await ctx.db.insert("fluxos", {
      empresaId: gestor.empresaId,
      nome: args.nome?.trim() || modelo.nome,
      ativo: true,
      versao: 1,
      proposito: args.proposito?.trim() || undefined,
      narrativa: args.narrativa?.trim() || undefined,
    });
    for (let i = 0; i < modelo.etapas.length; i++) {
      await ctx.db.insert("etapasTemplate", {
        fluxoId,
        ordem: i + 1,
        ...modelo.etapas[i],
      });
    }
    return fluxoId;
  },
});

export const alternarAtivo = mutation({
  args: { fluxoId: v.id("fluxos") },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    const fluxo = await ctx.db.get(args.fluxoId);
    if (!fluxo || fluxo.empresaId !== gestor.empresaId) throw new ConvexError("Fluxo não encontrado");
    await ctx.db.patch(args.fluxoId, { ativo: !fluxo.ativo });
  },
});

export const adicionarEtapa = mutation({
  args: {
    fluxoId: v.id("fluxos"),
    nome: v.string(),
    objetivo: v.string(),
    resultadoEsperado: v.optional(v.string()),
    comoFazer: v.string(),
    papelResponsavel: v.string(),
    prazoHoras: v.number(),
    camposObrigatorios: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    const fluxo = await ctx.db.get(args.fluxoId);
    if (!fluxo || fluxo.empresaId !== gestor.empresaId) throw new ConvexError("Fluxo não encontrado");
    if (!args.nome.trim() || !args.objetivo.trim()) {
      throw new ConvexError("Nome e objetivo da etapa são obrigatórios");
    }
    if (args.prazoHoras <= 0) throw new ConvexError("Prazo precisa ser maior que zero");

    const existentes = await ctx.db
      .query("etapasTemplate")
      .withIndex("por_fluxo", (q) => q.eq("fluxoId", args.fluxoId))
      .collect();
    const proximaOrdem = existentes.length + 1;

    const etapaId = await ctx.db.insert("etapasTemplate", {
      fluxoId: args.fluxoId,
      ordem: proximaOrdem,
      nome: args.nome.trim(),
      objetivo: args.objetivo.trim(),
      resultadoEsperado: args.resultadoEsperado?.trim() || undefined,
      comoFazer: args.comoFazer.trim(),
      papelResponsavel: args.papelResponsavel,
      prazoHoras: args.prazoHoras,
      camposObrigatorios: args.camposObrigatorios.filter((c) => c.trim()).map((c) => c.trim()),
    });
    // Métodos vivos (PRD §2): o método evolui — toda mudança gera nova versão.
    await ctx.db.patch(args.fluxoId, { versao: fluxo.versao + 1 });
    return etapaId;
  },
});

export const removerEtapa = mutation({
  args: { etapaId: v.id("etapasTemplate") },
  handler: async (ctx, args) => {
    const gestor = await exigirGestor(ctx);
    const etapa = await ctx.db.get(args.etapaId);
    if (!etapa) throw new ConvexError("Etapa não encontrada");
    const fluxo = await ctx.db.get(etapa.fluxoId);
    if (!fluxo || fluxo.empresaId !== gestor.empresaId) throw new ConvexError("Fluxo não encontrado");

    await ctx.db.delete(args.etapaId);
    // Reordena as etapas restantes para não deixar buraco na sequência.
    const restantes = await ctx.db
      .query("etapasTemplate")
      .withIndex("por_fluxo", (q) => q.eq("fluxoId", etapa.fluxoId))
      .collect();
    const ordenadas = restantes.sort((a, b) => a.ordem - b.ordem);
    for (let i = 0; i < ordenadas.length; i++) {
      if (ordenadas[i].ordem !== i + 1) {
        await ctx.db.patch(ordenadas[i]._id, { ordem: i + 1 });
      }
    }
    // Métodos vivos (PRD §2): o método evolui — toda mudança gera nova versão.
    await ctx.db.patch(fluxo._id, { versao: fluxo.versao + 1 });
  },
});
