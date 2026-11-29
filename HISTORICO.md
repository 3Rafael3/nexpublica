# Histórico do projeto

## 2026-11-29 · Painel de comando na tela Agora
- Direção escolhida pelo dono: "painel de comando premium", para o jogo deixar de parecer site e ganhar impacto visual.
- `jogo/PainelComando.tsx` substitui o cabeçalho da rodada (`ComecoRodada`, removido): faixa de cena com o gabinete, o mês em letra grande, ação principal (Decidir agora ou Encerrar o mês), linha do tempo dos 48 meses com a eleição marcada; seis medidores (aprovação, inflação com aviso de fora da meta, PIB, desemprego, Selic, dólar) com variação no mês e gráfico do histórico desde a posse; NEX ao lado; régua da Câmara com as linhas de 257 e 308; cinco comandos do mês.
- Todos os números vêm de `s.hist`, `s.op` e `previsao()`; nada é calculado à parte. A aprovação mostra o valor de agora, que pode ter mudado depois do último fechamento.
- Topo do jogo como barra de instrumentos (vidro escuro, fio dourado). Conferido em 1440px e 390px.

## 2026-11-29 · Modo visitante
- Nova rota pública `/jogar`: o jogo completo sem conta, salvando só no navegador (mesma persistência local do `/dev/jogo`, que continua só em desenvolvimento). Gabinete com IA e capítulos narrativos seguem exigindo login e avisam isso.
- Enquanto o Supabase não estiver configurado, os botões da landing levam ao modo visitante em vez do cadastro.

## 2026-11-29 · NEX em 3D, mapa em relevo e capa de fim de mandato
- **NEX, assessor de gabinete** (`ui/Nex3D.tsx`, `jogo/NexAssessor.tsx`): um gato modelado em 3D só com formas do Three.js (sem arquivo de modelo), com a faixa presidencial. Pisca, acompanha o cursor, mexe orelhas e rabo, e muda o olhar conforme o tom do conselho. Fica na tela Agora e apresenta, um por vez, os conselhos que `dicas(s)` já calculava. Não gera texto novo nem altera a partida. Sem WebGL, aparece o símbolo no lugar.
- **Mapa em relevo na aba País** (`jogo/MapaRelevo.tsx`): reaproveita o `MapaBrasil3D` da landing, agora com a aprovação estadual da partida como altura (20% no chão, 75% no topo). Seleção sincronizada com o mapa plano; pode ser ocultado e a escolha fica no aparelho (`nex-mapa-relevo`). `MapaBrasil3D` ganhou `zoom`.
- **Fim de mandato como capa de revista** (`Final`, em `Modais.tsx`): nota em letra metálica, manchete, seis números, carimbos e chuva dourada em caso de vitória. Botão "Compartilhar resultado" usa o compartilhamento do aparelho ou copia um resumo. Os números continuam vindo de `notaFinal()`.
- Landing: "Em obras" marca o mapa em relevo e o NEX como no ar.
- Conferido no navegador de teste em 1366px e 390px; a capa foi vista com um mandato jogado até o fim pelo jogador automático (`robo.ts`) numa página temporária, já removida.

## 2026-11-29 · Logo própria e polimento do estilo
- Logo nova da NEXPÚBLICA (`Simbolo`, SVG): um N dourado cujas torres terminam em orelhas de gato, cortado pela faixa presidencial em branco. Substitui o monograma NP no jogo, na landing e no ícone do site (`public/icon.svg`); o NP fica só na assinatura "Uma produção Nexium Prime".
- O símbolo tem vida: a faixa se desenha ao carregar e as orelhas mexem quando o cursor passa.
- Polimento geral: grão fino no fundo, cartões com fio dourado e sombra macia, botão dourado com relevo e brilho que atravessa, mola ao apertar, foco e seleção dourados, barras de rolagem finas, campos com realce ao focar.
- `ChuvaDourada`: lâminas douradas e prateadas caem uma vez quando o governo vence a votação final (não em impeachment, denúncia, veto derrubado ou decreto sustado). Posições fixas por índice, sem sorteio.
- Tudo respeita movimento reduzido. Só aparência: motor, regras e saves não mudaram.

## 2026-11-28 · Jogo na identidade Nexium Prime
- As telas do jogo deixaram o verde-noite e as fontes Unbounded/Instrument Sans. Os tokens escuros em `:root` passaram para preto neutro, dourado champanhe e prata, e `--display`/`--body` para Segoe UI e equivalentes do sistema. O link do Google Fonts saiu do `layout.tsx`: o site não baixa mais nenhuma fonte.
- `Simbolo` agora é o monograma NP; o logotipo virou "Nexpública" em caixa normal. Ícone do site em `public/icon.png`.
- Mapa de aprovação por estado em escala dourada (antes usava a cor do partido do presidente e ficava todo vermelho). O mapa eleitoral mantém as cores partidárias.
- Login e cadastro: a bandeira em verde, amarelo e azul deu lugar à foto do Planalto com véu escuro; campos e botões em preto e dourado.
- Só aparência: motor, regras, saves e textos não mudaram. O tema claro continua existindo e não foi redesenhado nesta entrega.
- AGENTS.md, seção 8, atualizado com o novo padrão.

## 2026-11-28 · Landing no padrão de letra da Nexium Prime
- A pedido do dono, a landing deixou a Cinzel em caixa alta. Passa a seguir a regra do site da Nexium Prime (`nexium-prime-marketplace`, AGENTS.md): uma só família, Segoe UI Variable com os equivalentes do sistema (San Francisco no iPhone, Roboto no Android), sem fonte baixada, títulos em peso 700 com espaçamento negativo. Os pacotes `@fontsource` foram removidos.
- Caixa alta só nos rótulos pequenos das seções. Menu, botões, títulos e legendas em caixa normal; botões com canto de 0.5rem e dourado chapado, como na loja.
- Dourado ajustado para o tom champanhe da marca e gradiente metálico dourado-prata nos números.
- Títulos animados: componente `Titulo` em `LandingNex.tsx` faz as palavras subirem uma a uma e aplica um brilho metálico que percorre o trecho marcado com asteriscos. O texto inteiro vai no `aria-label`; com menos movimento, nada se mexe.

## 2026-11-28 · Landing refeita na identidade Nexium Prime
- A primeira versão (ciano e violeta, cartões arredondados) foi descartada a pedido do dono: parecia genérica. A nova usa preto e dourado da Nexium Prime, Cinzel nos títulos e Montserrat no texto (fontes servidas pelo próprio site via `@fontsource`), fios finos em vez de cartões e numeração romana.
- Abertura com o vídeo do Congresso à noite (`public/arte/video/congresso.mp4`; imagem parada com menos movimento ou economia de dados) e faixa de manchetes simuladas.
- **I · Plenário**: cena 3D fixa em que a rolagem da página conduz a câmera e faz os 513 votos entrarem; painel com a linha dos 308. É encenação com semente fixa, identificada como tal. `Plenario3D` ganhou as opções `tema="ouro"`, `progresso`, `classe` e `ativo`; o uso dentro do jogo não mudou.
- **II · Federação**: mapa 3D do Brasil (`src/components/ui/MapaBrasil3D.tsx`) extrudado da malha do IBGE já usada no jogo; a altura de cada UF segue eleitorado (TSE 2026), alfabetização ou rede de esgoto (IBGE, Censo 2022), os mesmos dados de partida do motor. Seleção por toque ou pela lista.
- **III · Despacho**: folha de papel com o texto sendo escrito, trâmite e carimbo. **IV · Conta**: controles que rodam o motor econômico real em 24 meses. **V**: fita de crises com as ilustrações existentes. **VI**: o que está no ar e o que está em desenvolvimento. **VII**: perguntas.
- As cenas 3D param de desenhar fora da tela. Sem WebGL, o plenário vira um fundo estático e o mapa fica só com a ficha e a lista de estados.
- Conferida em 1440px e 390px, sem rolagem lateral e sem erros no console. O botão "Topo" do jogo fica oculto na landing.

## 2026-11-28 · Landing page da NEXPÚBLICA
- Nova página inicial (`src/components/landing/LandingNex.tsx`, estilos `.nx-*` no fim do `globals.css`): visual escuro com ciano e violeta, grade de luz e assinatura "uma produção Nexium Prime" (`public/marca/nexium-prime.webp`).
- Abertura com votação de demonstração no plenário 3D (blocos partidários apagados que acendem com o voto), placar e resultado; sem WebGL, usa o Hemiciclo 2D. A demonstração sorteia no navegador e diz que não é o motor.
- Seções: como funciona (4 passos), Congresso (ritos e quóruns), economia, país e poderes com ilustrações de crises, gabinete com IA, "O que vem aí" (só o plenário 3D marcado como disponível) e perguntas frequentes.
- Textos descrevem apenas o que o motor já faz (README); nenhum político real citado. A landing antiga (`Landing.tsx`) continua no código porque a prévia estática (`preview/`) a usa.
- Conferida em 1366px e 390px, sem rolagem lateral e sem erros no console.

## 2026-11-28 · Nasce a NEXPÚBLICA
- Repositório `3Rafael3/nexpublica` criado a partir do República, com todo o histórico; o República segue publicado à parte.
- Marca visível trocada para NEXPÚBLICA (título do site, logotipos, cabeçalhos de documentos e imprensa, rodapé "uma produção Nexium Prime"). Motor, saves e chaves internas de armazenamento não mudaram.
- AGENTS.md e README apontam a nova infraestrutura: Vercel e Supabase próprios ainda a criar; o Supabase do República não deve receber migrações daqui.

## 2026-11-28 · Plenário 3D na votação
- A contagem de votos da Câmara e do Senado agora acontece num plenário 3D (Three.js + React Three Fiber): anfiteatro em degraus, mesa diretora e linhas de luz; cada cadeira acende com o voto já calculado pelo motor e pulsa ao votar. Toque numa cadeira mostra o parlamentar, como no 2D.
- Mesmas cores e mesma função `cores(i)` do Hemiciclo 2D; o motor e os sorteios não mudaram. As posições vêm de `assentos()` (exportado de `basicos.tsx`).
- Botão "Ver em 2D / Ver em 3D", guardado no aparelho (`nex-plenario`). Sem WebGL, com economia de dados ou se a cena falhar, volta sozinho para o 2D. Com menos movimento, a câmera fica parada e não há pulso.
- A cena 3D é carregada só no navegador e só quando a votação abre, sem pesar no resto do site.

## 2026-11-05 · Acontecimentos com continuidade e aprender jogando
- Cinco tipos de decisão voltam como diálogo ou cobrança em meses livres, com escolha original, prazo e um retorno de revisão; efeitos pequenos, explícitos e aplicados uma vez.
- Orientação jogável em quatro passos nos novos mandatos, opcional, persistente e reabrível; nenhuma proposta ou chamada de IA obrigatória.
- Transições curtas para seleção, confirmação e orientação, respeitando movimento reduzido.


## 2026-11-05 · Agenda e conversas com continuidade
- Três prioridades derivadas de eventos, sanções, projetos e acordos estaduais, com destinos diretos e prazos reais do save.
- Compromissos acompanháveis, incluindo pendências, atrasos, etapas futuras e conclusões registradas.
- Recuperação de consultas novas tolera reordenação JSONB com assinatura canônica versionada; assinatura legada válida continua aceita.
- Discussões do gabinete encadeadas por referência assinada à consulta anterior; condições dos ministros viram pedidos explícitos de contraproposta.
- Negociação do texto com alternativas comparáveis e confirmação de custo; recibo de despacho na tela, com cena e documento apenas por escolha.


## 2026-11-05 · Escuro nativo
- Escuro desde o HTML e sem seguir a aparência do sistema. Preferências antigas são substituídas pelo novo padrão; claro continua disponível por escolha manual.
- Preferência manual versionada, campos com color-scheme correspondente e cor da barra do navegador sincronizada ao alternar.


## 2026-11-05 · Jogar com clareza
- Três entradas principais: Agora, Governo e País; ferramentas avançadas preservadas por contexto.
- Rodada orientada por decisão, proposta e resultados, com atalhos reais, pendências e ações após a resposta.
- Governo reúne investimento, negociação, nomeações e repercussão; experiências ficam recolhidas.
- Escrita livre compacta e pedidos de revisão de custo, etapas e financiamento; revisão não envia a IA automaticamente.
- Balanço curto das variações, detalhes sob demanda e transições com movimento reduzido.


## 2026-11-05 · Leitura compacta dos relatos
- Resumo da IA visível com análise completa recolhida, acessível por toque ou teclado. Preserva opiniões e alertas separados, reduzindo a rolagem após respostas longas.
- Campos da Central usam a mesma fonte de leitura da interface.

## 2026-11-04 · Integração do pacote de experiências
- Central com 17 destinos e atalhos protegidos reutilizando o mesmo mandato. Dados de exemplo substituídos por estado, histórico, efeitos e titulares da partida.
- Relatos de Justiça, Social, Diário, Ministros, Documentário e Podcast com API real, contratos, cache assinado, recuperação e cotas existentes; sem nova tabela ou privilégio.
- Cartas, notas, metas e vínculo de legado persistidos no estado opcional. Debate de legado único em mês tranquilo; cópia isolada para o modo espectador.
- Caneta em CSS 3D/SVG, perspectiva do mapa e leitura em voz alta com início manual. Limites de Gini/IDH, áudio/vídeo e continuidade entre partidas explicitados em docs/INTEGRACAO-PACOTE.md.

## 2026-11-04 · Publicação oficial da IA
- PR13 integrado à main, commit 242bb3c. Chave da IA configurada como segredo em produção.
- Geração autenticada do capítulo da CBS com vozes do gabinete e recuperação sem duplicação verificadas no endereço oficial.

## 2026-11-03 · Ciclo narrativo e gabinete compacto — rascunho
- Agora, Gabinete IA e Indicadores em áreas preservadas; histórico de pareceres e detalhes recolhidos. Doca de uma faixa no celular e acontecimento mensal antes dos relatórios.
- Narrativa generativa por mês, com memória de decisões, vozes dos titulares, cenário e balanço anterior. Efeitos e índices continuam no motor; sem novos sorteios ou deltas executáveis vindos da IA.
- Endpoint autenticado, operação mensal estável, cache assinado e um slot de repetição manual. Reutiliza RLS/reserva/cotas existentes; fallback explícito quando a IA não estiver disponível.
- Rótulos de ajuda emergencial não fixam uma quantia nominal diferente da verba calculada pelo PIB.
- Geração real testada com GPT-6 Astra. Ativação de IA na prévia da Vercel e importação das seis imagens/dois vídeos concluídos no OpenArt permanecem pendentes; ver docs/CICLO-NARRATIVO.md e docs/PERFIS-E-CENAS.md.

## 2026-11-03 · Perfis 3D, números e cenas por ato — rascunho
- Removido o fallback SVG: nomes personalizados, perfis de conta e personagens sem imagem dedicada usam retratos 3D estáveis. Gênero e variação dos saves preservados.
- Instrument Sans com números tabulares em indicadores, placares e gráficos, atendendo à mudança de tipografia solicitada.
- Registro da posse e do pronunciamento separado da galeria. Player automático de uma passagem, com pausa/repetição, sem retrato sobreposto e respeitando movimento reduzido/economia de dados. Recibos de despacho preparados para cena própria.
- Seis retratos e duas cenas solicitados no OpenArt. Download bloqueado por HTTP 403 e ERR_BLOCKED_BY_CLIENT; mídias novas não inseridas no registro de publicadas. Coleção 3D anterior mantida apenas como fallback provisório na prévia, com origem explícita. Substituição OpenArt pendente; ver docs/PERFIS-E-CENAS.md.

## 2026-11-03 · Governo vivo e elenco ampliado
- Gabinete com presidente jogável, ambiente em vídeo opcional e acesso ao conselho: titulares vêm do mandato e não de nomes inventados na interface. Fichas de pasta não executam reuniões nem fazem chamadas de IA.
- Recibo visual após despacho bem-sucedido, com assinatura ilustrativa, carimbo de protocolo/edição e caminho institucional. Não confunde projeto protocolado com lei aprovada nem repete efeitos.
- Mapa com zoom animado na UF, prioridades e programas direcionados, atualização de governador e indicação explícita do que ainda está em tramitação. Não representa obras entregues.
- Votação com progresso, últimos votos contados e resultado por etapa; ordem visual determinística sem sorteio adicional. Voto secreto não revela nomes ou votos individuais.
- Imprensa editorial com filtros e galeria pesquisável de 28 retratos. Oito novos personagens verificados na Câmara em 2026; Boulos e Nikolas ficaram mais visíveis, sem duplicação cadastral. Siglas individuais preservadas dentro das federações usadas pelo motor.
- Oito gerações concluídas no OpenArt (2K quadrado, estimativa de 120 créditos), mas o ambiente bloqueou sua importação. Ativos aplicados foram gerados localmente com image_gen e referências oficiais, revisados e exportados em WebP384. Histórico de ambas as origens preservado em docs/arte/elenco-ampliado-2026.json.
- Preferência manual de efeitos persistida; sistema e economia de dados continuam respeitados. Notificações de rodada aguardam o fechamento das janelas para iniciar seu tempo de leitura.

## 2026-11-03 · Celular, navegação e movimento
- Menu em grade com seis seções, resumo de aprovação/capital/base e atalhos para propostas, assessoria, mandatos e conta. Voltar/avançar por histórico de interface, preservando a leitura e painéis abertos, sem alterar o estado da simulação.
- Cabeçalho das janelas com voltar por etapa e fechar, rolagem independente, foco recuperado e trava de fundo compartilhada. A votação continua sem saída antecipada durante seu processamento.
- Tabelas de orçamento, partidos, consequências e fontes viram cartões rotulados em telas pequenas. Indicadores econômicos em grade, nomes e valores com quebra de linha e alvos de toque maiores.
- Altura útil do teclado por VisualViewport, áreas seguras, navegação compacta em paisagem, menu do site público e botão de retorno ao topo. Transições de seção, janela e botões respeitam movimento reduzido.
- Seis testes do histórico de navegação; revisão visual com dados sintéticos nos componentes reais em 320/390/768/1366 px e paisagem 844×390. Limites da verificação em `docs/REVISAO-CELULAR.md`.

## 2026-11-03 · Gabinete generativo e decisão presidencial
- Proposta livre por texto, discussão de ajustes e 13 pareceres distintos: 12 ministérios do mandato e AGU. Nomes e partidos vêm do estado salvo, não de invenção do modelo. As falas são ficcionais e a AGU é consultiva.
- Responses API com GPT-6 Astra, schema fechado, validação de rubricas e unidades, limites de escala e revisão determinística do instrumento. Acesso confirmado pela API da conta e análise real conferida, sem gravar credenciais no repositório.
- O jogador revisa e confirma uma minuta por vez. PL/PLP/PEC entram na tramitação persistente; decretos e MPs mantêm regras próprias. Parecer não dá bônus de aprovação, não aplica gasto, não garante votos e não ocupa agenda.
- Alterações no estado tornam pareceres antigos indisponíveis para encaminhamento até nova análise. Histórico preserva os titulares da reunião; recuperação não reabre decisão já encaminhada.
- Autenticação no servidor, autorização do mandato, estado lido no banco, validação de origem, tamanho máximo do pedido e cotas duráveis (30 por conta/dia; 300 no conjunto, America/Sao_Paulo). Idempotência evita gerar novamente a mesma operação.
- Consulta concluída fica disponível para recuperação após perda de conexão, assinada e vinculada à conta/mandato. Sem repetição automática de chamada paga. Saves antigos seguem compatíveis, com histórico limitado por tamanho.
- Migração `20261103141744_gabinete_generativo.sql` aplicada e verificada no Supabase República. Cotas privadas não podem ser apagadas pelo cliente nem liberadas ao excluir um mandato.
- Limite explícito: efeitos fiscais são agregados; construir escolas, prestar serviços específicos, executar contratos e simular todos os detalhes administrativos ainda exige as próximas etapas. Ideias sem efeitos implementados permanecem discutíveis, sem um botão que finja executá-las.

O que já foi feito, em ordem, e as decisões que não devem ser desfeitas sem conversar com o dono do projeto.
Acrescente uma entrada no topo a cada entrega.

## 2026-11-03 · Texto negociado, evidência estadual e balanço de consequências
- Comparação de versões: alcance 25% menor, implantação alongada ou retirada de aumento de receita. Nova versão preserva original, custa4 CP/agenda, refaz comissão/pauta e retorna à Câmara se alterada no Senado. Uma mudança por Casa; sem apoio automático uniforme.
- Recortes oficiais das27UFs do Censo2022: alfabetização (SIDRA9543) e esgotamento em rede (6805), com respostas originais, hash, importador e data. Índices de prioridade são derivados explicitamente; saúde/capacidade sem medição permanecem neutras.
- Balanço persistente da última rodada: comparação antes/depois do processamento, decisões, vigências, pressões do modelo e pendências, com limites de inferência causal. Disponível no resumo e Gabinete após recarregar.
- Equilíbrio: limite de três programas de desenvolvimento vigentes (regra de jogo), reserva de cortes futuros, teto de três pontos na resposta territorial e consultas/renegociações não repetíveis. Testes verificam troca entre atividade e dívida e passagem do texto negociado até sanção.

## 2026-11-03 · Financiamento misto e implantação em etapas
- Composição de sete rubricas de receita, recuperação estimada de base tributável em seis rubricas e cortes de custeio/investimento. Painel distingue custo bruto, cobertura potencial e saldo sem cobertura.
- Recuperação de benefícios é aproximação agregada, não inventário de renúncias reais. Ambos os componentes de arrecadação afetam os grupos contribuintes; limites e defasagens do motor continuam valendo.
- Implantação em dois estágios: 100% imediato, 50% mais restante após 12 meses, ou 25% mais restante após24. Tributos têm seu próprio calendário e não se confundem com a implantação da despesa.
- Revogação cancela efeitos futuros e reverte somente a despesa maturada. Registro opcional no save guarda a despesa diferida efetivamente aplicada, incluindo após recarregar.

## 2026-11-03 · Financiamento, interesses e informação
- Programa com cobertura estática por IR, corte de custeio ou déficit; compensações alteram efeitos reais do motor e passam por impedimentos e defasagens existentes.
- Consultas programáticas a até três bancadas por projeto, com custo de CP/agenda e efeito limitado no voto. Tema, necessidade territorial e sensibilidade fiscal partidária pesam na deliberação.
- Capacidades e necessidades estaduais são calibrações fictícias explícitas. Programas próprios vigentes têm resposta local gradual conforme destino, sem multiplicar o custo federal; média de aprovação permanece calibrada.
- Observatório distingue aprovação corrente, pesquisa eleitoral datada e índice de confiança retrospectiva. Projeção eleitoral é marcada como estimativa interna.
- Inflação publicada com uma rodada de atraso, PIB e emprego com duas. PIB preliminar e revisão fictícia da referência anterior sem alteração retroativa da economia. Diagnóstico técnico completo fica recolhido na Economia.
- Campos de destino e consultas são opcionais; propostas e consultas continuam serializáveis nos saves existentes.

## 2026-11-02 · Direção editorial da interface
- Central de mandatos com composição tipográfica, ilustração arquitetônica existente e contraste entre marfim e verde. Laboratório econômico com superfícies planas, linhas estruturais e controles sem brilhos.
- Mantidos os fluxos, cálculos, temas e preferências de movimento. A revisão visual desta segunda direção aguarda disponibilidade do navegador conectado.

## 2026-11-02 · Central de comando e desenvolvimento nacional
- Nova hierarquia visual dos mandatos, progresso de 48 meses, ações principais e laboratório econômico responsivo.
- Valores monetários passam a usar a unidade correspondente ao montante; percentuais e eixos de gráficos mantêm unidades próprias.
- Programa fictício Brasil 2035 com carteira de oito rubricas de despesa anual e comparação com a folga fiscal. Investimento e educação contribuem para ganho potencial estimado após 12 meses; a conclusão não garante renda de país desenvolvido.
- Propostas nas sete rubricas tributárias agregadas, com custo estático explicitado, rito legislativo e defasagens existentes.
- Revogação de medidas vigentes: leis exigem lei; matérias complementares, PLP. Efeitos tributários ainda não vigentes são cancelados sem reduzir a carga corrente; efeitos modelados reversíveis são desfeitos e custos passados permanecem.
- Novos campos opcionais das propostas preservam saves antigos. Carteiras de despesas respeitam as vedações eleitorais existentes.

## 2026-11-02 · Agenda, tramitação persistente e Federação
- Base nominal dos 27 governadores eleitos em 2026, com partido real, código TSE, fonte e posse em6/1/2027.
- Agenda de três compromissos estratégicos por rodada: múltiplos despachos, comissões, pauta e cooperação por UF. Saves antigos continuam compatíveis.
- Projetos próprios do governo persistem entre meses. Votos são calculados somente na etapa executada, com pareceres condensados, pauta sujeita à relação com aMesa, Câmara, Senado, dois turnos de PEC, retorno de alterações e sanção separada.
- Mapa de aprovação estadual desde o início, distinto do mapa eleitoral, com decomposição e sugestões. Média ponderada das UFs coincide com a aprovação nacional; pesos regionais são estimativas do modelo.
- Diálogos ficcionais, acordos técnicos com prazo, cobrança por atraso e conclusão em rodada posterior. Governadores exercem influência limitada e não comandam votos.
- Lula/PT em vermelho; Flávio/PL em azul. Retratos novos de governadores aguardam geração e conferência; avatares provisórios são identificados.

## 2026-11-02 · Cenas e ritos da Presidência
- Área de cenas com identidade do jogador, reprodução voluntária, controles nativos e retorno imediato ao mandato.
- A posse abre depois de salvar o mandato; pronunciamento abre somente após a ação aceita pelo motor. Rever cenas não repete efeitos.
- Ritos institucionais consultáveis e limites da simulação mensal explícitos, com fontes oficiais.
- Vídeos de fundo pausam fora da tela e na aba oculta; acompanham as preferências de movimento e economia de dados.
- Duas cenas OpenArt de Lula aplicadas (posse e gabinete), com pôster próprio e exportação H.264/720p. Quatro cenas do plano ainda aguardam envio individual.
- No celular, o vídeo preserva o quadro inteiro em 16:9. Os ambientes com avatar próprio continuam disponíveis para personagens sem clipe.

## 2026-11-02 · Vinte caricaturas do OpenArt aplicadas
- Importados e revisados os 20 originais concluídos, em 2048×2048, sem gerar imagens adicionais.
- Nova série em `public/rostos/2026/`, otimizada em WebP 384×384; a anterior permanece disponível. A rota própria evita cache da série antiga.
- Enquadramentos normalizados para leitura em avatar circular; Haddad e Marina têm ajustes próprios de enquadramento.
- Manifesto preserva IDs, recursos, prompts e hashes; script de exportação reproduzível. Os demais nomes reais continuam com rostos genéricos.

## 2026-11-02 · Base nominal de 2026 e votação nas duas Casas
- Importados 513 deputados eleitos em 2026 e 81 senadores (54 eleitos e 27 mandatos até 2031) de fontes oficiais. Nomes aleatórios foram retirados do Congresso; partidos e UFs ficam ligados à identidade correta.
- Bancadas do Senado corrigidas pela composição nominal, com reflexos reais no equilíbrio da simulação.
- Mapa e modelo eleitoral passam a usar resultados e eleitorado do 2º turno de 2026, em vez da base de 2022.
- A votação animada percorre todas as etapas calculadas pelo motor: Câmara, Senado, dois turnos de PEC e retorno à Câmara quando necessário. Votos secretos continuam sem identificação individual.
- Senado ganha painel próprio com hemiciclo, seleção nominal e previsões; a página inicial apresenta os 20 destaques editoriais, mantendo os demais retratos genéricos.
- Testes cobrem a integridade nominal, três senadores por UF, bancadas, fontes eleitorais e contagens nas duas Casas.

## 2026-11-02 · Central de comando e desenvolvimento nacional
- Nova hierarquia visual dos mandatos, progresso de 48 meses, ações principais e laboratório econômico responsivo.
- Valores monetários passam a usar a unidade correspondente ao montante; percentuais e eixos de gráficos mantêm unidades próprias.
- Programa fictício Brasil 2035 com carteira de oito rubricas de despesa anual e comparação com a folga fiscal. Investimento e educação contribuem para ganho potencial estimado após 12 meses; a conclusão não garante renda de país desenvolvido.
- Propostas nas sete rubricas tributárias agregadas, com custo estático explicitado, rito legislativo e defasagens existentes.
- Revogação de medidas vigentes: leis exigem lei; matérias complementares, PLP. Efeitos tributários ainda não vigentes são cancelados sem reduzir a carga corrente; efeitos modelados reversíveis são desfeitos e custos passados permanecem.
- Novos campos opcionais das propostas preservam saves antigos. Carteiras de despesas respeitam as vedações eleitorais existentes.

## 2026-11-02 · Agenda presidencial e interface intuitiva
- Novo Gabinete com indicadores reais da partida, variação mensal e agenda que aponta a próxima ação.
- Navegação móvel com quatro destinos e menu complementar; passagem de mês separada e com revisão.
- Respostas às crises e assinaturas exigem confirmação explícita; filtros e busca no catálogo mantêm as restrições do motor.
- Superfícies sólidas, tipografia legível, alvos de toque e foco de teclado nos diálogos. Início reorganizado com arte existente do OpenArt, sem geração nova.
- Mapa com contornos simplificados da malha IBGE 2025, seleção por toque/teclado e leitura por estado. Antes das pesquisas, a base de 2022 aparece identificada como histórica, nunca como aprovação atual.
- Motor, equilíbrio e formato dos saves preservados. A migração de salvamento da entrega anterior já foi aplicada e validada no Supabase República.
- Verificação visual em 320px, 390px e computador feita pela prévia estática, com auditoria do DOM no navegador disponível; o script de auditoria foi atualizado para o novo menu.

## 2026-11-02 · Recuperação de senha e salvamento consistente
- Corrigido o retorno PKCE da recuperação: `/redefinir-senha` passa pelo filtro de destinos internos.
- Fila de salvamento com uma gravação por vez, repetição automática com espera progressiva e retomada ao voltar a conexão.
  O mesmo lote mantém seu identificador nas tentativas; ações novas aguardam a confirmação do lote anterior.
- Migração `20261102141717_salvamento_atomico.sql`: estado, decisões e conquistas numa transação, sem duplicação após
  resposta perdida. Revisão por mandato impede uma aba antiga de sobrescrever outra; as políticas RLS continuam valendo.
- Aviso visível no celular quando há falha ou conflito; sair para a lista, perfil, logout ou novo mandato aguarda a gravação.
- Testes da fila e testes PostgreSQL com PGlite cobrindo rollback, encerramento, repetição e acesso de outro usuário.
- **Publicação pendente**: aplicar a migração no projeto República correto e validar na prévia antes de juntar na main.

## 2026-11-02 · STF real, 8 de janeiro e anistia; propostas próprias (`77724d1`)
- STF com os 11 ministros reais e aposentadorias por idade (Fux abr/2028, Cármen Lúcia abr/2029, Gilmar Mendes dez/2030).
- Situação real do fim de 2026 como ponto de partida (Jair Bolsonaro preso, Eduardo Bolsonaro nos EUA, condenados do 8/1).
  A situação é **derivada das medidas em vigor** (`situacaoJustica`): se o STF derruba uma anistia, ela volta sozinha.
- Área Justiça no catálogo (anistia ampla, anistia parcial, dosimetria, indulto, PECs do STF, defesa da democracia).
- Propostas próprias: o jogador monta qualquer medida; o motor calcula efeitos e risco pelas regras do instrumento.
- Decisão: não chamar Eduardo Bolsonaro de "foragido" sem confirmação de mandado.

## 2026-11-02 · Regras reais: arcabouço, reforma tributária, eleição por estado (`6fb3aa7`)
- Arcabouço (LC 200/2023): limite anual = anterior + inflação + 70% (ou 50%) da alta real da receita, entre 0,6% e 2,5%.
  Substituiu o teto fixo de 0,3% do PIB. Bloqueio bimestral automático; decreto não amplia verba além da folga.
- Reforma do consumo: CBS e Seletivo em 2027, ICMS/ISS → IBS a partir de 2029, trava de 26,5% em 2030.
- Eleição 2030 por UF a partir do 2º turno de 2022; adversário real; pesquisas mensais desde julho de 2029.

## 2026-11-02 · Vídeos de fundo (`178d994`)
- Quatro vídeos do OpenArt (posse, gabinete, Congresso, eleição), em loop de ida e volta, sem som.
- Corrigida a ordem das camadas das cenas (imagem, vídeo, véu, texto).

## 2026-11-02 · Políticos reais em caricatura 3D (`25576f2`)
- 20 políticos reais (`reais.ts`) com caricatura 3D; Hugo Motta e Davi Alcolumbre nas Mesas até fev/2027;
  ministros reais por partido da pasta; vozes da Imprensa viraram políticos reais com falas marcadas como simulação.
- Auditoria de textos (sem reticências cortando rótulos, véu sobre fotos). Seis séries econômicas novas.

## 2026-11-02 · Redesenho Brasília modernista (`b6ae5e0`)
- Doca flutuante com a cúpula que encerra o mês; cenas por aba; virada de mês animada; números que contam;
  painel de indicadores com `GraficoPro`; orçamento em barras; 23 ilustrações do OpenArt.

## 2026-11-02 · Jogo no celular (`74bcd6e`)
- Corrigida a barra de abas que cobria o cabeçalho (o `backdrop-filter` do cabeçalho prendia o `position: fixed`).

## 2026-11-01 · Versão inicial (`9c50d0f`)
- Motor econômico, Congresso, processo legislativo, STF/TCU/PGR, opinião pública, login com Supabase.

## Pendências conhecidas
- Conferir em `docs/FATOS-REAIS.md` os itens marcados "conferir".
- Ideias de próximos passos: gráficos nas abas Congresso, País e Imprensa; eventos em cadeia; emendas impositivas
  com valor real; inflação por grupos (alimentos, administrados, serviços); trilha sonora.
