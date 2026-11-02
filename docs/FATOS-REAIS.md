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
| Eleição: votos de 2022 por UF e eleitorado (TSE) | `engine/eleicao.ts` | ok |
| Dados econômicos do ponto de partida | `engine/fontes.ts` | ok, com fonte e data em cada item |

## Mapa geográfico da interface
- Contornos das 27 UFs: [IBGE, BR_UF_2025.zip](https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_municipais/municipio_2025/Brasil/BR_UF_2025.zip), obtido em 02/11/2026, SIRGAS 2000. Simplificação cartográfica para exibição, sem finalidade de medição.
- Conversão reproduzível em `scripts/converte-mapa.py`; saída em `components/jogo/malha-uf.ts`. O script usa pyshp na preparação, sem dependência adicional no aplicativo.
- Antes de julho de 2029, o mapa mostra os percentuais de Lula no 2º turno de 2022 já registrados em `engine/eleicao.ts`, com identificação histórica. Não se trata de aprovação atual nem de pesquisa da partida. Depois disso, o mapa usa os valores simulados do motor.
