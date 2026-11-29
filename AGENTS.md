# AGENTS.md — guia para qualquer IA (ou pessoa) que for mexer neste projeto

Este arquivo é a **fonte única de verdade** sobre como trabalhar na NEXPÚBLICA. `CLAUDE.md`, `GEMINI.md`,
`.github/copilot-instructions.md` e `.cursor/rules/` só apontam para cá. Se mudar uma regra, mude **aqui**.

## 1. O que é

Simulador da Presidência do Brasil (2027–2030), em português. Next.js 14 (App Router) + Supabase (login, banco com
RLS) + um motor de simulação em TypeScript puro, com testes. A NEXPÚBLICA (Nexium Prime) nasceu do República
(`3Rafael3/republica`, que continua publicado em https://republica-mu.vercel.app) e evolui para uma versão 3D.
Vercel e Supabase próprios da NEXPÚBLICA ainda serão criados (ver seção 9).

Antes de mudar qualquer coisa, leia também o `README.md` (o que o jogo faz) e o `HISTORICO.md` (o que já foi feito e por quê).

## 2. Regras de ouro

1. **Responda e escreva em português do Brasil.** Todo texto de interface, comentário e mensagem de commit é em pt-BR.
2. **Rode `npm run verificar` antes de qualquer commit** (tipos + testes + build). Não suba nada vermelho.
3. **Trabalhe numa branch própria**, nunca direto na `main` (ver seção 4). A `main` publica o site sozinha.
4. **Não reescreva histórico** (`push --force`, `rebase` de commits já enviados) na `main` nem em branch de outra IA.
5. **Fatos reais têm regras próprias** (seção 7). Na dúvida sobre um fato, não afirme: marque como estimativa ou pergunte.
6. **Nunca suba segredos.** `.env.local` fica fora do Git. A chave *publishable/anon* do Supabase pode ir para o navegador; a *service role* nunca.
7. **Mudanças pequenas e focadas**, um tema por branch, com o motivo explicado no commit.

## 3. Comandos

```bash
npm ci                      # instala exatamente o que está no package-lock.json (Node 22, ver .nvmrc)
npm run dev                 # http://localhost:3000 ; jogo sem login em /dev/jogo (salva no navegador)
npm test                    # testes do motor (vitest)
npm run typecheck           # tsc --noEmit
npm run build               # build de produção (funciona sem variáveis de ambiente)
npm run verificar           # os três acima, em sequência: o portão antes de qualquer commit
npm run auditar             # auditoria de textos cortados/sobrepostos (precisa do dev server e do Playwright; ver scripts/)
```

Não use `next lint`: o projeto não tem configuração de ESLint e o comando para esperando resposta.

**Não rode `npm run build` (nem `verificar`) com o `npm run dev` aberto**: os dois usam a pasta `.next` e o servidor de
desenvolvimento passa a devolver 404 nos arquivos do site, o que parece bug do jogo mas não é. Pare o dev, rode o
build e, para voltar a desenvolver, apague `.next` (`rm -rf .next`) e suba o dev de novo.

## 4. Fluxo de trabalho entre IAs

```
main ── publica produção na Vercel a cada push
  └── ia/<ferramenta>-<tema>   ex.: ia/claude-eventos-2028, ia/cursor-mapa-estados
```

1. `git fetch origin && git switch -c ia/<ferramenta>-<tema> origin/main`
2. Faça a mudança; rode `npm run verificar`.
3. `git push -u origin ia/<ferramenta>-<tema>` → a Vercel gera uma **prévia** (endereço protegido por login da Vercel)
   e o GitHub Actions roda a verificação (`.github/workflows/verificar.yml`).
4. Com a verificação verde e a prévia conferida pelo dono do projeto, junte na `main`
   (pull request, ou `git switch main && git merge --ff-only ia/...` se a `main` não andou).
5. Apague a branch depois de juntar.

Se duas IAs trabalharem ao mesmo tempo, cada uma na sua branch; quem juntar depois atualiza a sua com a `main`
(`git merge origin/main`) e resolve conflitos **mantendo o trabalho das duas**.

## 5. Arquitetura

```
src/engine/            motor do jogo: TypeScript puro, sem React, testável
  jogo.ts              estado (EstadoJogo), mês a mês, Congresso, STF, eleição, migração de saves
  economia.ts          modelo macroeconômico mensal (PIB, inflação, Copom, câmbio, contas públicas)
  arcabouco.ts         limite de despesas da LC 200/2023
  reforma.ts           reforma tributária do consumo (EC 132/2023, LC 214/2025)
  eleicao.ts           eleição de 2030 por UF (base: 2º turno de 2026, TSE)
  justica.ts           STF real, 8 de janeiro, anistia
  propria.ts           propostas criadas pelo jogador
  reais.ts             políticos e ministros reais (nome, partido, cargo, foto)
  dados.ts             partidos, medidas do catálogo, eventos, grupos sociais, vozes
  processo.ts          ritos legislativos, risco jurídico (JURIDICO), calendário
  instituicoes.ts      STF, PGR, TCU, AGU
  congresso.ts         513 deputados, 81 senadores, votações
  opiniao.ts           aprovação por grupo
  fontes.ts            dados oficiais do ponto de partida, com fonte e data
  robo.ts              jogador automático para os testes
  *.test.ts            testes (vitest)
src/components/jogo/   telas do jogo (JogoApp, Telas, Poderes, Modais, EconomiaPainel, Eleicao)
src/components/ui/     peças visuais (Caricatura, GraficoPro, anima, FundoVideo, basicos)
src/components/landing site de divulgação
src/app/               rotas Next (/, /jogo, /dev/jogo, /entrar, /cadastro, /conta, auth)
src/app/globals.css    todo o CSS (tokens no topo; seções nomeadas; o bloco "REDESENHO" no fim manda)
public/arte            ilustrações e vídeos (OpenArt); public/rostos: caricaturas 3D
supabase/migrations    esquema do banco, RLS e travas (aplicadas em ordem)
preview/               prévia estática antiga (fora do deploy); só precisa continuar compilando
docs/                  ARTE.md (como gerar imagens), FATOS-REAIS.md (o que é real e onde está)
scripts/               auditoria de textos e conversão de imagens e vídeos
```

## 6. Invariantes do motor (não quebre)

- **Funções puras**: as ações recebem um estado e devolvem outro (`clone`). Nada de React, DOM ou `fetch` em `src/engine`.
- **Aleatoriedade só com `comRng(s, r => ...)`**, nunca `Math.random()` no motor. Acrescentar sorteios muda o resultado
  de partidas e de testes de equilíbrio: se precisar de variação sem mexer no sorteio, derive da semente (veja as pesquisas em `jogo.ts`).
- **Saves antigos precisam abrir.** Campo novo no `EstadoJogo` entra **opcional** (`campo?:`) com valor padrão na
  leitura (`s.campo ?? PADRAO`). Só suba `VERSAO_ESTADO` com função de migração em `migrar()`.
- **Propostas do jogador** são registradas em `M` e `JURIDICO` por `registrarPropostas()`, chamada em `migrar()`.
  Qualquer novo caminho de carregar estado precisa passar por `migrar()`.
- **Dados reais do ponto de partida** ficam em `fontes.ts`, com fonte e data; a tela marca "dado real" × "simulado".
- **Medida nova** no catálogo: `dados.ts` (MEDIDAS) + risco em `processo.ts` (JURIDICO) se houver controvérsia constitucional.
- **Testes de sanidade** (`sanidade.test.ts`) simulam 36 mandatos inteiros: se mexer em economia ou equilíbrio, eles precisam passar.

## 7. Fatos reais e conteúdo sensível

O jogo usa pessoas e instituições reais. Regras:

1. **Até o fim de 2026, só fatos verificáveis**; a partir de janeiro de 2027, tudo é simulação e a tela diz isso
   ("falas simuladas · não são declarações reais", "fatos reais até 2026 · depois, simulação").
2. **Nunca atribua crime, escândalo ou corrupção a pessoa real pelo nome** em evento simulado. Escândalos citam
   "o ministro de X", não um nome. Falas simuladas de políticos ficam no campo das ideias e da economia.
3. **Eduardo Bolsonaro**: está nos EUA desde 2025 e foi denunciado pela PGR. **Não escreva "foragido"** sem
   confirmação de mandado de prisão.
4. Caricaturas são respeitosas e bem-humoradas, no estilo de animação 3D (`docs/ARTE.md`), com tom de pele fiel.
5. A lista do que é real, onde está no código e o que falta conferir fica em `docs/FATOS-REAIS.md`. Atualize-a
   quando mudar qualquer fato.

## 8. Design

- Estilo **Nexium Prime**: preto neutro, dourado champanhe e prata, o mesmo padrão da loja (`3Rafael3/nexium-prime-marketplace`).
  Uma só família de letra: Segoe UI Variable com os equivalentes do sistema, por `--display` e `--body`. **Não carregue
  fontes da web** nem acrescente outra família. Títulos em peso 700 com espaçamento negativo; caixa alta só em rótulos
  pequenos (`.lbl`). Tokens em `:root` no topo de `globals.css`; o bloco "Jogo no padrão Nexium Prime", no fim, manda.
  O símbolo da NEXPÚBLICA é o N com orelhas de gato e a faixa presidencial (componente `Simbolo`, SVG; `mono` para
  papel). O monograma NP (`public/marca/nexium-prime.webp`) aparece só na assinatura "Uma produção Nexium Prime".
- Tom: elegante e sério, com graça nos detalhes. Movimento curto e com propósito (orelhas do símbolo, brilho no botão
  dourado, chuva dourada em votação vencida pelo governo). Nada de emoji, cor berrante ou animação em laço que distraia.
- Cores de partido continuam valendo onde significam partido (mapa eleitoral, bancadas). Aprovação usa a escala dourada.
- Celular primeiro: confira em **320px, 390px e computador**. Menu do celular = doca com a cúpula (encerrar o mês).
- **Legibilidade**: nada de reticências cortando rótulo (quebre linha); texto sobre foto sempre com véu e sombra;
  rode `npm run auditar` depois de mexer em tela.
- Animações respeitam `prefers-reduced-motion`; vídeos de fundo não tocam com economia de dados.
- Gráficos: use `GraficoPro` (histórico, projeção, faixa, leitura ao tocar). Números que mudam: `Num` (anima.tsx).

## 9. Infraestrutura

| Serviço | O quê | Observação |
|---|---|---|
| GitHub | `3Rafael3/nexpublica` (privado) | `main` = produção |
| Vercel | projeto `nexpublica` (**a criar**) | quando ligado: push na `main` publica; outras branches viram prévia |
| Supabase | projeto `nexpublica` (**a criar**, região São Paulo) | login + tabelas com RLS; aplicar todas as migrações de `supabase/migrations` em ordem |

O projeto Supabase `republica` (ref `gujpujgkbsqicjzznvnp`) pertence ao República: **não aplique migrações da
NEXPÚBLICA nele**.
| OpenArt | conta do dono | imagens e vídeos; ver `docs/ARTE.md` |

Variáveis de ambiente (ver `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`NEXT_PUBLIC_SITE_URL` (opcional; sem ela o site usa o próprio endereço), `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (opcional).
Configure-as no projeto `nexpublica` da Vercel quando ele existir. Para rodar com login local, copie os valores do painel do Supabase para `.env.local`.

Mudança no banco: crie `supabase/migrations/000N_nome.sql`, aplique no projeto (SQL Editor ou CLI) e mantenha RLS em toda tabela nova.

## 10. Testes

`npm test` roda todas as suítes de `src/engine/*.test.ts`: economia, regras e equilíbrio, processo legislativo e
órgãos, sanidade (36 mandatos), arcabouço, reforma, eleição, justiça e propostas próprias. Teste novo para regra nova.
Testes que dependem de mês: lembre que **janeiro é recesso** (projeto de lei não vota) e que **janeiro de 2027 tem
etapa fixa da reforma** (o evento do mês é sempre o mesmo).

## 11. Sugestões para as próximas entregas

O dono pediu sugestões contínuas para tornar o jogo animado, fluido e dinâmico. Ao concluir uma entrega, inclua até três melhorias concretas e priorizadas de jogabilidade ou interação, deixando claro o que foi publicado e o que é sugestão. Priorize ações, consequências e menos interrupções; não acrescente sistemas ou chamadas pagas automaticamente só por sugeri-los.
