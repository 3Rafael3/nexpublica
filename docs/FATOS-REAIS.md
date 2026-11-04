# Fatos reais usados no jogo

Tudo o que o jogo apresenta como real, onde está no código e o grau de certeza. A partir de janeiro de 2027, o que
acontece no jogo é simulação. Ao mudar um fato, atualize esta lista.

Legenda: **ok** = conferido em fonte pública · **conferir** = provável, mas confirme antes de tratar como certo.

## Eleição de 2026 e Congresso
| Fato | Onde | Status |
|---|---|---|
| Resultado de 2026: Lula/Alckmin 51,79% no 2º turno; Flávio Bolsonaro/Alfredo Gaspar 48,21% | `engine/cenarios.ts` | ok (TSE) |
| Bancadas eleitas para 2027–2031 | `engine/dados.ts` (PARTIDOS) | ok |
| Hugo Motta (Republicanos-PB) e Davi Alcolumbre (União-AP) presidem Câmara e Senado até fev/2027 | `engine/jogo.ts` (novoJogo) | ok |

## Políticos (`engine/reais.ts`)
| Fato | Status |
|---|---|
| Filiação partidária dos 20 políticos no fim de 2026 | conferir trocas recentes: Ciro Gomes (PSDB), Ronaldo Caiado (União), Simone Tebet (MDB) |
| Cargos de referência (ex.: Tarcísio governador de SP, Paes prefeito do Rio) | ok para 2026 |

## STF (`engine/justica.ts`, `engine/reais.ts`)
| Fato | Status |
|---|---|
| Fachin presidente; Moraes, Gilmar, Fux, Toffoli, Cármen Lúcia, Nunes Marques, Mendonça, Zanin, Dino | ok |
| Jorge Messias na vaga de Luís Roberto Barroso (indicado por Lula em 2025) | **conferir** a aprovação no Senado |
| Aposentadorias aos 75 anos: Fux abr/2028, Cármen Lúcia abr/2029, Gilmar Mendes dez/2030 | ok (datas de nascimento públicas) |
| `ideo` dos ministros | aproximação do jogo pela origem da indicação, não é fato; não aparece na tela |

## 8 de janeiro e os Bolsonaro (`engine/justica.ts`, `components/jogo/Poderes.tsx`)
| Fato | Status |
|---|---|
| Jair Bolsonaro condenado pela 1ª Turma do STF em set/2025 a 27 anos e 3 meses, inclusive por tentativa de golpe | ok |
| Jair Bolsonaro preso desde nov/2025 | ok |
| Jair Bolsonaro inelegível por decisão do TSE de 2023 | ok |
| Eduardo Bolsonaro nos EUA desde 2025; denunciado pela PGR por coação no curso do processo | ok |
| Eduardo Bolsonaro "foragido" | **não usar** sem confirmação de mandado de prisão |
| Centenas de condenados pelo 8/1, penas de até 17 anos; centenas de acordos de não persecução | ok (números aproximados de propósito) |
| Em 2023 o STF anulou a graça concedida a Daniel Silveira | ok |
| Em 2025 os EUA impuseram tarifas a produtos brasileiros e sanções a um ministro do STF | ok |
| Apoio à anistia por grupo (~39% na média) | estimativa do jogo, calibrada pelas pesquisas de 2025 |

## Regras e leis
| Fato | Onde | Status |
|---|---|---|
| Arcabouço (LC 200/2023): 70% / 50% da receita, entre 0,6% e 2,5% | `engine/arcabouco.ts` | ok |
| Crescimento real do limite de 2027 = 2,5% | `engine/arcabouco.ts` (CRESC_2027) | estimativa (igual a 2025 e 2026) |
| Reforma do consumo: cronograma 2026–2033, cashback, trava de 26,5% | `engine/reforma.ts` | ok |
| Alíquota de referência inicial de 27,5% | `engine/reforma.ts` | estimativa |
| Eleição: votos de 2026 por UF e eleitorado (TSE) | `engine/eleicao.ts` | ok |
| Dados econômicos do ponto de partida | `engine/fontes.ts` | ok, com fonte e data em cada item |

## Mapa geográfico da interface
- Contornos das 27 UFs: [IBGE, BR_UF_2025.zip](https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_municipais/municipio_2025/Brasil/BR_UF_2025.zip), obtido em 02/11/2026, SIRGAS 2000. Simplificação cartográfica para exibição, sem finalidade de medição.
- Conversão reproduzível em `scripts/converte-mapa.py`; saída em `components/jogo/malha-uf.ts`. O script usa pyshp na preparação, sem dependência adicional no aplicativo.
- Antes de julho de 2029, o mapa mostra os percentuais de Lula no 2º turno de 2026 já registrados em `engine/eleicao.ts`, com identificação histórica. Não se trata de aprovação atual nem de pesquisa da partida. Depois disso, o mapa usa os valores simulados do motor.

## Base nominal e eleitoral de 2026 (corte em 02/11/2026)
- Câmara: 513 eleitos, extraídos de `consulta_cand_2026_BRASIL.csv` do [TSE](https://dadosabertos.tse.jus.br/dataset/candidatos-2026), situações ELEITO, ELEITO POR QP e ELEITO POR MÉDIA.
- Senado: 54 eleitos na mesma base do TSE + 27 ocupantes de mandatos até 31/01/2031, na [API do Senado](https://legis.senado.leg.br/dadosabertos/senador/lista/atual.json). A composição considera o corte informado, sem antecipar substituições futuras. A filiação dos 54 eleitos é a do registro eleitoral; a dos 27 remanescentes é a da consulta em 02/11/2026.
- Os agrupamentos das federações usados no motor preservam as siglas originais na base nominal. Bancadas do Senado corrigidas: PL 28, PT 9, PSD 5 e Republicanos 6. As outras bancadas não mudaram.
- UF: percentuais e eleitorado do arquivo oficial EA20, eleição 6258, cargo 1, 2º turno presidencial de 2026. O modelo pondera o padrão regional pelo eleitorado; a totalização nacional oficial (51,79%) não é confundida com essa ponderação.
- Fontes, data de corte e hashes dos arquivos ficam em `BASE_CONGRESSO_2026`; o script `scripts/importa-base-2026.py` reproduz as exportações. Somente identidade pública, partido, UF e sexo para o avatar são exportados.
- Apoio, votos, nomeações, falas, ideologia e acontecimentos após a posse são simulados. A interface de votação diz explicitamente que não são votos ou declarações reais.
- `DESTAQUES_20` é seleção editorial para as caricaturas, sem pretensão de ranking de fama ou popularidade. Arthur Lira é eleito senador por AL e Michelle Bolsonaro por DF para a legislatura iniciada em fevereiro de 2027.

## Ritos e cenas presidenciais
- O painel de cenas reaproveita os ritos de `engine/processo.ts`: Constituição, arts. 47, 60–66, 69 e 84. Fonte conferida em 02/11/2026: https://www4.planalto.gov.br/legislacao/legis-federal/constituicao .
- Pronunciamentos no período eleitoral: Lei 9.504/1997, art. 73, VI, c, admite exceção para matéria urgente/relevante reconhecida pela Justiça Eleitoral. A partida não simula esse reconhecimento excepcional e informa essa limitação. Fonte: https://www.planalto.gov.br/ccivil_03/leis/l9504.htm .
- Custo de oito pontos, intervalo de quatro meses, assinatura mensal e efeitos de popularidade são regras do jogo, não exigências legais. Prazos em dias e comissões são condensados em rodadas mensais.
- Todos os vídeos do mandato são ilustrações de acontecimentos ficcionais a partir de 2027, nunca prova de ato ou declaração real.

## Federação, agenda e tramitação persistente

- Governadores eleitos em 2026: `docs/dados/governadores-2026.json`,27 registros com códigos públicos, partido real, fonte e data de corte 02/11/2026. Fonte primária: consulta_cand_2026.zip do TSE, hash registrado. Posse:06/01/2027; não são descritos como ocupantes em novembro de2026.
- Flávio Bolsonaro: PL, conforme perfil do Senado (https://www25.senado.leg.br/web/senadores/senador/-/perfil/5894). O PSL não é usado como filiação atual. Vermelho e azul são identidades visuais da partida, não uma pesquisa nem definição oficial para todas as siglas.
- Aprovação por UF é simulada: pesos regionais estimados, afinidade histórica moderada, economia/opinião pública e cooperação local. Não se apresenta eleição anterior como aprovação. A média ponderada das 27 UFs reproduz o indicador nacional do motor. As contribuições são explicadas e arredondadas na tela.
- Diálogos, relação institucional, prazos de acordos técnicos e influência em votos são ficcionais. Acordos não representam repasses ou obras executadas. Atraso reduz a avaliação local; conclusão exige outra ação em rodada posterior.
- Três compromissos por mês e custo em CP são limites de jogabilidade; substituem a antiga única assinatura na interface atual. Crises, sanções, MP e controles conservam seus ritos.
- Comissões são condensadas em um parecer simulado, sem votação nominal de comissão ou relatores fictícios apresentados como reais. Interstícios são aproximados por rodadas; projetos do governo passam a ser votados em etapas persistentes. Matérias autônomas já existentes do Congresso,MPs e processos especiais ainda usam o rito condensado anterior.
- Caricaturas: Tarcísio já usa seu retrato3D; demais governadores exibem avatar provisório identificado até geração e revisão. Primeiro lote usa seis fotografias oficiais documentadas em `docs/arte/governadores-lote-1.json`.


## Laboratório econômico e Brasil 2035 (2026-11-02)
Brasil 2035 é um programa fictício do jogador, não uma política pública real. O custo em reais deriva do PIB nominal da partida; a autorização PPA/LDO/LOA é condensada no rito legislativo, sem simulação detalhada de licitações e execução orçamentária. O motor agrega sete receitas e oito despesas: as variações de carga efetiva não são alíquotas nominais legais de cada imposto. Ganhos defasados de produtividade são estimativas do modelo, sem meta implícita de IDH, saneamento ou renda de país rico. Revogar leis exige procedimento legislativo; decretos elegíveis podem ser revogados por decreto. Fontes para os limites: Constituição, arts. 150,153,154 e165, <https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm>.


## Realismo de jogabilidade (2026-11-03)
Necessidades e capacidade das UFs, interesses programáticos e sensibilidade partidária são parâmetros fictícios do cenário, não retratos estatísticos ou declarações dos políticos. Não foram acrescentadas novas estatísticas oficiais. Consultas não transferem recursos nem garantem votos. A resposta territorial mede percepção simulada, não obras executadas ou IDH. Financiamento tributário é cobertura estática, sujeita a anterioridade, limites e arrecadação posterior. Calendário de divulgação, margem de pesquisa e revisão de PIB são convenções fictícias; confiança no governo é um índice retrospectivo distinto de confiança empresarial, aprovação e voto.


## Financiamento misto (2026-11-03)
Recuperação de base por revisão de benefícios é uma aproximação de simulação, limitada a10% da receita-base por proposta. Não há inventário oficial de renúncias por setor, cadastro de benefícios ou garantia de recuperação. “Outras” inclui receitas não tributárias e não admite essa opção genérica. Tributos operam nas rubricas agregadas existentes; o painel informa percentuais relativos à base, não alíquotas legais nominais. Implantação e prazos são convenções de jogo, em dois estágios de despesa anual. Tributos não são faseados com a despesa e podem valer antes ou depois dela conforme as defasagens existentes. Não são apresentados novos fatos oficiais.


## Base estadual fundamentada e limites (2026-11-03)
Substitui a variação arbitrária anterior de educação/infraestrutura:54 observações do Censo2022 para27UFs, tabelas9543 (alfabetização, variável2513, totais de sexo/cor/idade) e6805 (percentual de domicílios, variável1000381, classificação11558/categoria46290). Metadados e consultas de origem constam de `docs/dados/indicadores-uf.json`, respostas originais em `docs/dados/ibge` e importação em `scripts/importa-indicadores-uf.py`. Não são dados de2026 ou observações durante o mandato. Ausência de ligação à rede não equivale a esgoto inadequado, nem informa tratamento. Prioridade educacional=35+3×nãoalfabetização, infraestrutura=30+0,65×semrede, ambas limitadas a20–90: transformações de jogabilidade. Capacidade de execução65 e prioridade de saúde60 são parâmetros neutros, não medições oficiais. Índices não significam capacidade inferior real de um governo ou escolha declarada de parlamentar.
Negociações são hipotéticas e não atribuem exigências reais a pessoas nomeadas. A limitação de três programas é administrativa do jogo, não regra legal. O balanço explica componentes do modelo sem identificar efeito causal de cada decisão ou prometer resultados.

## Gabinete generativo · 03/11/2026

- Titulares vêm da nomeação simulada e da base nominal já usada no jogo; a IA não escolhe nomes nem filiações. O histórico conserva o gabinete de cada reunião.
- Os pareceres de ministros e AGU são inteiramente ficcionais, identificados na interface; não são declarações reais nem resultados de pesquisa. A AGU é consultiva e não promete julgamentos do STF.
- Nenhuma nova estatística real é criada pela geração. Custos e conversões usam o PIB e as rubricas agregadas da partida; limitações de execução e de serviço são explícitas.


## Ampliação de retratos — consulta em 3/11/2026

Fonte primária: [Câmara dos Deputados, eleitos de 2026 para a posse de 2027](https://especial.camara.leg.br/posse2027/deputados-eleitos/). O cadastro nominal dos 513 deputados foi preservado. O elenco visual aponta para essas mesmas identidades.

| Nome oficial | Sigla individual / UF | Referência |
| --- | --- | --- |
| Erika Hilton | PSOL / SP | Deputada federal reeleita |
| Sâmia Bomfim | PSOL / SP | Deputada federal reeleita |
| Natália Boulos | PSOL / SP | Eleita deputada federal; posse em fevereiro de 2027 |
| Guilherme Cortez | PSOL / SP | Deputado estadual eleito federal; posse em fevereiro de 2027 |
| Lucas Pavanato | PL / SP | Vereador eleito federal; posse em fevereiro de 2027 |
| Tabata Amaral | PSB / SP | Deputada federal reeleita |
| Duda Salabert | PSOL / MG | Deputada federal reeleita, filiação de 2026 |
| André Janones | REDE / MG | Deputado federal reeleito, filiação de 2026 |

Natália Boulos é Natalia Szermeta, conforme nome completo da base TSE já importada; não é Natália Bonavides. A grafia encontrada para o nome solicitado como “Guilherme Córtex” foi Guilherme Cortez. Busca aceita “Érika Hilton”, “Sâmia Bonfim” e “Lucas Pavannato”; a apresentação usa os nomes oficiais.

PSOL e REDE continuam agregados em `PSOL-Rede` nas relações partidárias do motor; os oito novos cartões preservam a sigla individual da fonte. A galeria não altera filiações, cadeiras, votos ou ministérios do estado salvo.

O [perfil da Secretaria-Geral](https://www.gov.br/secretariageral/pt-br/composicao/ministro/guilherme-castro-boulos) identifica Guilherme Boulos como ministro em 2026. Seu contexto foi corrigido na galeria. Desde janeiro de 2027, nomeações e falas continuam simuladas.

Retratos são interpretações artísticas 3D geradas por IA a partir de fotos oficiais, não fotografias, endossos ou declarações. Fontes e rastreabilidade dos ativos: `arte/elenco-ampliado-2026.json`.
