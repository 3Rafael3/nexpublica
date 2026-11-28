# NEXPÚBLICA — Simulador da Presidência do Brasil

Uma produção **Nexium Prime**. A NEXPÚBLICA parte do código completo do **República** (`3Rafael3/republica`, mantido
no ar separadamente) e evolui para uma versão em 3D: plenário com os 513 deputados votando ao vivo, mapa holográfico
dos 27 estados, gabinete futurista e o assessor NEX. As seções abaixo descrevem a base herdada; trechos sobre o
projeto Supabase `republica` e o endereço `republica-mu.vercel.app` valem para o República, não para esta cópia.

A versão oficial inclui ciclo narrativo mensal e gabinete generativo com IA, ativados em produção em 4/11/2026. A expansão do pacote acrescenta uma Central com Justiça, Social, Diário, Ministros, Cartas, legado, metas e experiências de memória. Consulte [a integração e seus limites](docs/INTEGRACAO-PACOTE.md). As novas mídias OpenArt ainda aguardam importação; não foram apresentadas como publicadas.


> **Vai mexer no código (pessoa ou IA)?** Comece pelo [AGENTS.md](./AGENTS.md): regras, comandos, arquitetura e fluxo de trabalho.

Next.js 14 + Supabase (login, banco de dados e segurança) + motor de simulação em TypeScript com testes.

## O que já funciona

- **Jogar com clareza:** Agora, Governo e País organizam a partida. A rodada guia decisão, proposta e resultados; ferramentas, histórico e experiências continuam disponíveis por contexto.


- **Governo vivo:** gabinete com presidente, conselho de ministros navegável, recibo animado de decisões já registradas, mapa com aproximação por UF, contagem de votos com progresso e registros recentes, imprensa com filtros e galeria pesquisável de 28 caricaturas. Efeitos respeitam movimento reduzido e podem ser reduzidos no menu.

- **Celular e navegação:** seis seções em menu completo, atalhos, histórico de voltar/avançar com posição de leitura, janelas com comandos fixos, tabelas em cartões, campos e botões próprios para toque. Layout considera teclado, áreas seguras e paisagem; animações respeitam movimento reduzido. Verificação e limites em [Revisão de celular](docs/REVISAO-CELULAR.md).

- **Gabinete generativo:** escreva uma proposta livre, receba pareceres dos 12 ministérios e da AGU, discuta ajustes e escolha cada minuta a encaminhar. Usa o gabinete e os números do mandato salvo, sem alterar a partida durante a análise. O motor valida os efeitos e o instrumento, mantém o rito legislativo e bloqueia análises desatualizadas. Custos e limites não modelados aparecem antes da decisão.

- **Negociação e evidências:** versões comparáveis de projetos com custos e novo rito,27UFs com alfabetização e esgotamento em rede do Censo2022/IBGE, índices derivados explícitos e balanço persistente das consequências. Capacidade administrativa e saúde clínica não são inferidas dessas bases. Travas e testes limitam repetição de concessões e reutilização de cortes comprometidos.

- **Financiamento misto:** combinação de tributos, revisão agregada de benefícios e remanejamento entre custeio/investimento, saldo sem cobertura e implantação em dois estágios. Cobertura é estimativa estática; arrecadação, aprovação e espaço fiscal não são garantidos.

- **Financiamento e informação:** programas com corte de custeio, proposta de IR ou déficit, consultas programáticas por bancada, condições territoriais de cenário e observatório que distingue avaliação do governo, pesquisa eleitoral e confiança retrospectiva. Divulgação macroeconômica com atrasos e revisão fictícia; diagnóstico completo opcional.

- **Central de comando e laboratório econômico:** mandatos com progresso, valores monetários em mil/milhões/bilhões/trilhões, propostas tributárias nas sete rubricas do motor, revogações com instrumento compatível e programa fictício Brasil 2035. Carteira com oito despesas, custo anual em % do PIB e reais, folga fiscal e maturação estimada da produtividade após 12 meses. Não substitui a simulação mensal nem promete indicadores que o motor não calcula.

- **Federação e gestão:** aprovação por UF com explicação e recomendações,27 governadores eleitos com fonteTSE e diálogos simulados, acordos técnicos com prazo e agenda de três compromissos estratégicos. Projetos do governo persistem entre rodadas, com votos por etapa e sanção separada. Retratos novos de governadores continuam em preparação; a interface identifica os provisórios.


- **Interface orientada à partida**: agenda com a próxima ação, indicadores com variação mensal, navegação móvel com rótulos e revisão antes de responder crises, assinar medidas ou encerrar o mês. Catálogo com busca, instrumento e disponibilidade; mapa geográfico interativo por UF.
- **Site de divulgação** nas cores do Brasil, com simulador econômico, opinião pública, crises e personagens interativos rodando o motor real.
- **Contas de verdade**: login com Google, cadastro com confirmação de e-mail, login, recuperação de senha, captcha opcional (Cloudflare Turnstile), sair de um aparelho ou de todos.
- **Progresso na nuvem**: salvamento automático a cada ação, até seis mandatos em andamento por conta, histórico permanente de decisões e conquistas.
  O salvamento usa uma transação para o estado, as decisões e as conquistas; repete falhas de conexão sem duplicar o
  histórico e bloqueia uma aba desatualizada quando outro aparelho já salvou. Para isso, aplique a migração
  `20261102141717_salvamento_atomico.sql` **antes de publicar esta versão do aplicativo**.
- **Motor econômico** (`src/engine/economia.ts`): hiato do produto e PIB potencial, inflação com expectativas, Copom com regra de Taylor e calendário de oito reuniões, câmbio, 7 rubricas de receita e 8 de despesa da União, juros da dívida, dívida bruta e líquida, balança, reservas, desemprego, informalidade, renda e salário mínimo. Cada mês devolve a decomposição das causas de inflação e atividade.
- **Regras constitucionais**: quóruns de lei, lei complementar, PEC em dois turnos e impeachment nas duas Casas; noventena do IPI; anterioridade do IR; pisos de saúde e educação; autonomia do Banco Central (LC 179/2021).
- **Opinião pública transparente** (`src/engine/opiniao.ts`): aprovação por grupo social decomposta por fator, com margem de erro.
- **Arcabouço fiscal real** (`src/engine/arcabouco.ts`, LC 200/2023): o limite de despesa de cada ano é o do ano anterior corrigido pela inflação, mais 70% do crescimento real da receita até junho (50% se a meta foi descumprida), entre 0,6% e 2,5%. A despesa obrigatória cresce sozinha e espreme custeio e obras; nos relatórios bimestrais o governo bloqueia despesas discricionárias; decreto não amplia verba além do limite; criar gasto sem folga estoura a regra e sobe o risco-país.
- **Reforma tributária do consumo** (`src/engine/reforma.ts`, EC 132/2023 e LC 214/2025): CBS no lugar de PIS e Cofins e Imposto Seletivo em 2027, transição do ICMS e do ISS para o IBS de 2029 a 2032 e revisão da alíquota de referência em 2030, com a trava de 26,5%. Cada etapa é uma decisão: alíquotas do Seletivo, regimes favorecidos, cashback, cronograma da transição e resposta à trava.
- **Eleição de 2030 estado por estado** (`src/engine/eleicao.ts`): o mapa parte do 2º turno real de 2026 em cada UF (TSE) e soma a força do governo e o humor dos grupos de cada região. Adversário real do campo oposto (Tarcísio de Freitas contra um governo de esquerda, Fernando Haddad contra um de direita); sem reeleição possível, o partido lança um nome real. Pesquisas mensais de 2º turno desde julho de 2029 e resultado com os dois turnos e o mapa dos 27 estados.
- **STF, 8 de janeiro e anistia** (`src/engine/justica.ts`): o Supremo tem os onze ministros reais, com as aposentadorias por idade de Luiz Fux (abril de 2028), Cármen Lúcia (abril de 2029) e Gilmar Mendes (dezembro de 2030). O jogo começa com a situação real do fim de 2026: Jair Bolsonaro preso, cumprindo pena de 27 anos e 3 meses; Eduardo Bolsonaro nos EUA, denunciado pela PGR; centenas de condenados pelo 8 de janeiro. Na área Justiça do catálogo: anistia ampla, anistia sem líderes, revisão das penas (dosimetria), indulto, PECs sobre o STF e lei de defesa da democracia, cada uma com o risco real no Supremo. Anistia e indulto são contestados assim que entram em vigor, e a situação dos casos muda sozinha quando o STF derruba uma norma. Eventos: pedido de domiciliar humanitária, sanções dos EUA, atos pela anistia, volta de Eduardo.
- **Propostas próprias** (`src/engine/propria.ts`): o jogador cria qualquer medida (instrumento, gasto, tributo e público). O motor calcula ideologia, efeitos e risco jurídico pelas regras de cada instrumento: decreto não cria despesa nem tributo, imposto novo exige lei complementar, ano eleitoral veda ampliar benefício. A proposta segue o rito como qualquer outra e fica salva no mandato.
- **Jogabilidade com escolhas difíceis**: agradar o mesmo grupo de novo rende menos; a raiva do eleitor dura mais que a gratidão; reformas têm apoio extra no primeiro ano; em 2030 a lei eleitoral veda ampliar benefícios e, a partir de julho, pronunciamentos.
- **Congresso com memória**: partidos que perdem ministério ou são recusados ficam ressentidos por meses; emendas viram fatura que o partido cobra; o presidente da Câmara pode engavetar projetos.
- **Políticos reais em caricatura 3D** (`src/engine/reais.ts`, imagens em `public/rostos`): uma seleção editorial de 28 políticos aparece com nome, partido e caricatura no estilo de animação, gerada no OpenArt. Lula e Alckmin (ou Flávio Bolsonaro, no cenário hipotético) abrem o mandato; Hugo Motta e Davi Alcolumbre presidem Câmara e Senado até fevereiro de 2027; ministérios vão para políticos reais do partido que recebe a pasta; oito deles comentam o governo na Imprensa. Os 594 parlamentares têm nomes, partidos e UFs de fontes oficiais. Uma seleção editorial de 28 políticos tem caricaturas 3D; os demais usam rostos genéricos. Autoridades futuras do STF e da PGR continuam sendo personagens simulados, identificados como tal (`src/components/ui/Caricatura.tsx`).
- **Ilustrações** (`public/arte`): cena de cada aba, posse, eleição e uma imagem por tipo de crise, geradas no OpenArt, sem pessoas.
- **Prévias**: antes de decretar ou assinar, o jogo projeta o efeito em 6 e 12 meses sobre IPCA, PIB, primário e dívida.

## Mandato e pontos de partida

- **48 meses**: posse em 5 de janeiro de 2027 (EC 111/2021), eleição em 6 e 27 de outubro de 2030 e dois meses de transição.
- **Três modos**: a chapa eleita em 2026 (segundo mandato seguido, então em 2030 o seu campo elege um sucessor), a chapa derrotada como hipótese, ou um personagem criado do zero com partido, vice e coligação.
- **Congresso real**: bancadas eleitas em 2026 para a legislatura 2027–2031 (513 deputados e 81 senadores). Os personagens em destaque aparecem com nome real; tudo o que acontece no mandato é simulação.

## Segurança

- Sessões do Supabase renovadas no middleware; rotas `/jogo` e `/conta` exigem login.
- RLS em todas as tabelas, limites de tamanho e de registros (`0003_seguranca.sql`) e mandato encerrado travado contra alteração.
- Redirecionamento depois do login só para caminhos internos conhecidos (`src/lib/destino.ts`).
- A recuperação de senha aceita `/redefinir-senha` no retorno PKCE e mantém o bloqueio de destinos externos.
- Cabeçalhos: CSP, HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy` e `Permissions-Policy` (`next.config.mjs`).
- No painel do Supabase, ative também: proteção contra senhas vazadas, senha mínima de 8 caracteres, confirmação de e-mail, limites de envio de e-mail e o captcha (Turnstile).
- A nota é calculada no navegador. Antes de criar um ranking público, recalcule a nota no servidor a partir das decisões salvas.

## Processo legislativo e órgãos de controle

As regras seguem a Constituição, a Resolução 1/2002 do Congresso e os regimentos. O código fica em `src/engine/processo.ts` (ritos, calendário, prazos), `src/engine/instituicoes.ts` (STF, PGR, TCU) e `src/engine/jogo.ts` (tramitação e efeitos).

- **Projeto de lei e lei complementar** (arts. 61, 64 a 69): Câmara como casa iniciadora, Senado como revisora, volta à Câmara se o Senado emendar, sanção ou veto em 15 dias úteis, sanção tácita. O Congresso inclui dispositivos no texto e a AGU aponta os inconstitucionais. Urgência constitucional de 45 dias por Casa. Projeto rejeitado só volta na sessão legislativa seguinte (art. 67).
- **PEC** (art. 60): três quintos em dois turnos por Casa, volta à Câmara se o Senado mudar o mérito, promulgação pelas Mesas, sem sanção.
- **Medida provisória** (art. 62): vale na hora, 60 + 60 dias, prazo suspenso no recesso, tranca a pauta da Câmara para lei ordinária depois de 45 dias, comissão mista, projeto de lei de conversão vai à sanção, emenda sem pertinência temática é inconstitucional (ADI 5.127), sem reedição na mesma sessão.
- **Decreto** (art. 84): pode ser sustado por decreto legislativo (art. 49, V); o governo pode ir ao STF por ADC.
- **Veto** (art. 66): sessão conjunta em 30 dias, derrubada com 257 deputados e 41 senadores, sobrestamento da pauta, promulgação em 48 horas. Vetos parados atrasam o Orçamento (duodécimos).
- **Calendário**: recesso em janeiro, posse da legislatura em 1º de fevereiro de 2027, eleição das Mesas em 2027 e 2029, convocação extraordinária, LDO em abril, LOA em dezembro.
- **STF**: onze ministros, aposentadorias compulsórias em 2028 e 2029, indicação com sabatina e 41 votos secretos no Senado, ADI, ADPF e ADC propostas pelos legitimados do art. 103, liminar com referendo do plenário, AGU na defesa.
- **TCU**: alertas bimestrais da LRF, parecer prévio sobre as contas em junho, gatilho do arcabouço quando a meta é descumprida, fiscalização de concessões e desestatizações.
- **PGR**: mandato de dois anos, lista tríplice ou nome alinhado, denúncia por crime comum com autorização de 342 deputados (art. 86).
- **Impeachment**: precisa de base em crime de responsabilidade e do aceite do presidente da Câmara; 342 votos na Câmara, admissão por maioria simples no Senado e condenação com 54 votos.

## Projeto Supabase já criado

- Projeto `republica` (ref `gujpujgkbsqicjzznvnp`), região São Paulo, organização "República Simulator".
- Migrações 0001 a 0004 aplicadas e testadas (RLS, travas e limites). O arquivo `.env.local` já tem a URL e a chave publicável.
- Falta configurar no painel (Authentication): URL do site e de retorno, provedor Google, proteção contra senhas vazadas e senha mínima. Os passos estão abaixo.

### Atualização de acesso e salvamento

- Projeto esperado: `republica`, ref `gujpujgkbsqicjzznvnp`, organização "República Simulator".
- A conexão do ChatGPT precisa ter acesso a esse projeto. Uma conexão que só lista "NexCat Golden Box" não serve
  para administrar o República; reautorize a conta/organização correta antes de aplicar alterações.
- Migração nova: `supabase/migrations/20261102141717_salvamento_atomico.sql`. Ela adiciona revisão e identificador de
  operação aos mandatos e a função `salvar_mandato`, executada com as permissões do jogador e RLS. Não apaga partidas.
- Ordem de publicação: confirmar o projeto, aplicar a migração, verificar RLS e a função, testar na prévia e então
  publicar o aplicativo. Sem a migração, a nova versão não consegue carregar nem salvar mandatos na nuvem.
- O teste `src/lib/salvamento-banco.test.ts` executa as migrações em PostgreSQL isolado via PGlite. Isso verifica
  transações, repetição sem duplicação e isolamento entre usuários; não substitui o teste do login real por e-mail.

## Publicar (cerca de 20 minutos, sem custo)

### 1. Criar o projeto no Supabase
1. Crie uma conta em [supabase.com](https://supabase.com) e clique em **New project**. Região: **South America (São Paulo)**.
2. Abra **SQL Editor → New query**, cole o conteúdo de `supabase/migrations/0001_inicial.sql` e clique em **Run**. Depois rode, do mesmo jeito, `0003_seguranca.sql` (limites de tamanho e trava de mandato encerrado).

### 2. Configurar o login
1. **Authentication → Sign In / Providers → Email**: deixe ligados *Enable Email provider* e *Confirm email*.
2. **Authentication → URL Configuration**:
   - *Site URL*: o endereço final (ex.: `https://republica.vercel.app`).
   - *Redirect URLs*: adicione `https://SEU-DOMINIO/auth/callback` e `http://localhost:3000/auth/callback`.
3. **Authentication → Emails → Templates** (opcional, para e-mails em português): em *Confirm signup* e *Reset password*, troque o texto e use o link `{{ .ConfirmationURL }}`.
4. **Login com Google**:
   - No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), crie um projeto, configure a *Tela de consentimento OAuth* (tipo Externo, nome "República") e crie uma credencial **ID do cliente OAuth** do tipo *Aplicativo da Web*.
   - Em *URIs de redirecionamento autorizados*, cole o endereço que o Supabase mostra em **Authentication → Sign In / Providers → Google** (algo como `https://SEU-PROJETO.supabase.co/auth/v1/callback`).
   - Copie o *Client ID* e o *Client secret* para essa mesma tela do Supabase e ligue o provedor Google.
   - Rode também `supabase/migrations/0002_login_google.sql` no SQL Editor, para o nome da conta Google virar o nome do perfil.
5. **Proteção contra robôs (recomendado)**: crie um site gratuito no [Cloudflare Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile), ative em **Authentication → Attack Protection → CAPTCHA** com a chave secreta e coloque a chave do site em `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
6. Para produção, configure um SMTP próprio em **Authentication → Emails → SMTP Settings** (o servidor de e-mail padrão do Supabase envia poucas mensagens por hora).

### 3. Publicar na Vercel
1. Suba esta pasta para um repositório no GitHub.
2. Em [vercel.com](https://vercel.com) → **Add New → Project**, importe o repositório.
3. Em *Environment Variables*, preencha as variáveis de `.env.example` (URL e chave *anon* ficam em Supabase → Project Settings → API).
4. Clique em **Deploy**. Depois, aponte seu domínio em **Settings → Domains**.

## Rodar no seu computador

### Assessoria de IA

Configure `OPENAI_API_KEY` apenas no servidor (arquivo ignorado `.env.local` no desenvolvimento; variável protegida no ambiente publicado). `OPENAI_MODEL` é opcional e usa `gpt-6-astra` por padrão. O cliente não recebe credenciais nem escolhe o modelo. A API exige login real e um mandato salvo na nuvem; `/dev/jogo` não inicia chamadas pagas.

Aplique `supabase/migrations/20261103141744_gabinete_generativo.sql` antes de habilitar o endpoint. Cada consulta reserva uma operação no banco: máximo de 30 por conta e 300 no total por dia em São Paulo, incluindo tentativas que já iniciaram a chamada. Recuperar a consulta concluída não gera novamente. O limite global é de proteção de uso; não representa franquia ou preço da OpenAI. Uma consulta interrompida deve ser recuperada antes de uma nova tentativa.

O histórico no save guarda até oito reuniões, com limite de tamanho; o banco conserva as consultas do mandato. Ritos e efeitos são os implementados no motor, não uma execução irrestrita do texto da IA. Veja [docs/GABINETE-IA.md](docs/GABINETE-IA.md).

```bash
npm install
cp .env.example .env.local   # preencha com os dados do Supabase
npm run dev                  # http://localhost:3000
npm test                     # motor, acesso, fila de salvamento e transações PostgreSQL com RLS
```

Sem Supabase configurado, `http://localhost:3000/dev/jogo` abre o jogo salvando só no navegador. Essa rota não existe em produção.

## Organização

```
src/engine/      motor do jogo (sem React, testável)
  fontes.ts      dados oficiais de calibragem, com fonte e data
  economia.ts    modelo macroeconômico mensal
  congresso.ts   513 deputados, 81 senadores, quóruns e votações
  opiniao.ts     aprovação por grupo, decomposta por fator
  dados.ts       partidos e bancadas reais de 2026, medidas e crises
  cenarios.ts    resultado da eleição de 2026 e modos de início
  jogo.ts        orquestra o mandato; projeções e prévias
src/components/  interface (site, login, jogo)
src/app/         páginas e rotas de autenticação
supabase/        esquema do banco com segurança por linha (RLS)
```

## Separação de dados

| Tipo | Onde aparece | Marca na tela |
|---|---|---|
| Dado real | Ponto de partida (`fontes.ts`) | "dado real", com fonte e data |
| Projeção de mercado | Focus para câmbio e Selic | "projeção" |
| Simulado | Tudo a partir de janeiro de 2027 | "simulado" |
| Real | Partidos, bancadas eleitas em 2026, resultado da eleição | fonte na tela de posse |
| Real, em caricatura | Os 20 políticos de `reais.ts` (nome, partido, cargo de referência) | caricatura 3D |
| Simulação | O que os políticos fazem e dizem no jogo, manchetes, eventos | "falas simuladas · não são declarações reais" |
| Gerado | Demais parlamentares, STF, PGR | rosto desenhado por código |

Atualize `src/engine/fontes.ts` quando sair um dado oficial novo; os testes confirmam que o ponto de partida reproduz esses números.

## Próximas etapas do prompt master

- IA generativa para assessores e medidas escritas em texto livre, sem alterar os cálculos do motor.
- Evoluir o mapa em quadrados dos 27 estados para o mapa geográfico; campanha regional e comparação com governos anteriores.
- Ampliar comissões, CPI e eventos institucionais. Vetos, TCU, PGR e eleição estado a estado já estão implementados.

## Sobre "login com Claude"

Não existe um botão "Entrar com Claude" para sites de terceiros: a Anthropic não permite que outros serviços ofereçam login com conta do Claude. Outras opções prontas no Supabase, se quiser além do Google: Apple, Microsoft, GitHub e Discord (Authentication → Sign In / Providers).

## Políticos reais

`src/engine/reais.ts` guarda os 20 políticos, com a filiação conhecida no fim de 2026. Confira quando alguém trocar de partido.
As falas atribuídas a eles na Imprensa são inventadas pelo jogo, ficam no campo das ideias e da economia e vêm marcadas como simulação.
Os acontecimentos negativos (escândalos, CPI, denúncias) nunca citam nomes reais.
