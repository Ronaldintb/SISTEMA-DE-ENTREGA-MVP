# ADR-002 — Identidade Visual Minimalista

**Status**: Aceito (decisão do fundador)
**Data**: 2026-07-14
**Decide sobre**: a paleta e a identidade visual da interface — substituição da regra "apenas 6 cores" pelo princípio do minimalismo visual
**Relação com o PRD**: atualiza o princípio de UX nº 6 (§3). O PRD foi atualizado junto com este ADR, conforme sua própria regra de governança.

---

## 1. Contexto

O PRD original fixava uma regra rígida: a interface usaria **apenas 6 cores** (cinza, branco, preto, verde, amarelo, vermelho). A intenção era boa — impedir que a interface virasse um painel colorido e confuso, e garantir que cor significasse **status** (semáforo: verde = no prazo, amarelo = vencendo, vermelho = atrasado).

Em jul/2026, o fundador aprovou um mockup de referência para a tela do operador ([docs/referencias/interface_mvp_tela_do_operador.html](../referencias/interface_mvp_tela_do_operador.html)) com identidade visual inspirada na Apple: azul (#0071E3) como cor de ação primária, gradiente azul→ciano na marca Hermes, cards brancos com sombras suaves, tipografia Inter e animações de transição suaves.

O mockup respeita todos os princípios de UX do PRD (GPS, foco total, uma decisão por vez, Próximo Movimento) — exceto a contagem literal de 6 cores.

## 2. Decisão

**A regra deixa de ser uma contagem de cores e passa a ser um princípio: minimalismo visual.**

1. **Base neutra**: cinza, branco e preto dominam a interface (fundos, textos, bordas).
2. **Uma cor de ação primária**: azul (#0071E3), usada em botões primários, links e na identidade do Hermes (gradiente azul→ciano permitido na marca).
3. **Cores de status são sagradas**: verde = concluído/no prazo · amarelo = atenção/vencendo · vermelho = atrasado. O significado **nunca** muda e essas cores **nunca** são usadas como decoração — se algo está verde, é porque está bem; se está vermelho, é porque atrasou.
4. **Nada além disso sem novo ADR.** A paleta serve à clareza, não à estética pela estética.

O mockup da tela do operador passa a ser a **referência oficial de identidade visual** para a Fase X (Experience OS).

## 3. Alternativas consideradas

- **(a) Manter a regra das 6 cores e adaptar o mockup** (verde como cor de ação): rejeitada pelo fundador. Verde como ação conflitaria com verde como status "concluído" — a mesma cor significaria duas coisas.
- **(b) Liberar a paleta totalmente**: rejeitada. Sem restrição nenhuma, a interface tende ao painel colorido que o PRD proíbe desde a primeira versão.
- **(c) Minimalismo com azul de ação + status semântico** (escolhida): mantém a função original da regra (cor = informação) e libera a identidade visual aprovada.

## 4. Consequências

- O PRD §3.6 foi reescrito (mesmo commit deste ADR).
- Botão primário de ação: azul. Botão/estado de sucesso: verde. Isso desfaz a ambiguidade "ação vs. concluído".
- Todo trabalho de frontend (Fase X) deve derivar tokens de design do mockup de referência: tipografia Inter, cards com raio 24px e sombra suave, fundo #F5F5F7, texto #1D1D1F, azul #0071E3.
- A regra do semáforo continua testável: nenhum componente pode usar verde/amarelo/vermelho fora do significado de status.
