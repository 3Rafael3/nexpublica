/**
 * STF, os processos do 8 de janeiro e a anistia.
 *
 * Ponto de partida real (até o fim de 2026):
 * - Jair Bolsonaro foi condenado pela Primeira Turma do STF em setembro de 2025 a 27 anos e 3 meses de prisão, entre
 *   outros crimes por tentativa de golpe de Estado, e está preso desde novembro de 2025. Segue inelegível por decisão
 *   do TSE de 2023.
 * - Eduardo Bolsonaro mudou-se para os Estados Unidos em 2025 e foi denunciado pela PGR por coação no curso do processo.
 * - Centenas de pessoas foram condenadas pelo STF pelos atos de 8 de janeiro de 2023, com penas de até 17 anos, e
 *   centenas fizeram acordo de não persecução penal.
 * Tudo o que acontece com eles a partir de janeiro de 2027 é simulação do jogo.
 *
 * A situação de cada caso é derivada das medidas em vigor: se o Supremo derruba uma anistia, a situação volta sozinha.
 */
import type { MinistroSTF } from './instituicoes';

/**
 * Composição do STF no início de 2027. `ideo` é uma aproximação do jogo pela origem da indicação, usada só para a
 * deferência ao governo; `aposenta` é o mês da aposentadoria compulsória aos 75 anos (0 = janeiro de 2027).
 */
export const STF_REAL: (MinistroSTF & { indicadoPor: string; ano: number })[] = [
  { nome: 'Edson Fachin', fem: false, ideo: -0.3, voce: false, aposenta: null, indicadoPor: 'Dilma Rousseff', ano: 2015 },
  { nome: 'Alexandre de Moraes', fem: false, ideo: 0, voce: false, aposenta: null, indicadoPor: 'Michel Temer', ano: 2017 },
  { nome: 'Gilmar Mendes', fem: false, ideo: 0.1, voce: false, aposenta: 47, indicadoPor: 'Fernando Henrique Cardoso', ano: 2002 },
  { nome: 'Luiz Fux', fem: false, ideo: 0.2, voce: false, aposenta: 15, indicadoPor: 'Dilma Rousseff', ano: 2011 },
  { nome: 'Dias Toffoli', fem: false, ideo: -0.1, voce: false, aposenta: null, indicadoPor: 'Lula', ano: 2009 },
  { nome: 'Cármen Lúcia', fem: true, ideo: -0.2, voce: false, aposenta: 27, indicadoPor: 'Lula', ano: 2006 },
  { nome: 'Nunes Marques', fem: false, ideo: 1.0, voce: false, aposenta: null, indicadoPor: 'Jair Bolsonaro', ano: 2020 },
  { nome: 'André Mendonça', fem: false, ideo: 1.1, voce: false, aposenta: null, indicadoPor: 'Jair Bolsonaro', ano: 2021 },
  { nome: 'Cristiano Zanin', fem: false, ideo: -0.6, voce: false, aposenta: null, indicadoPor: 'Lula', ano: 2023 },
  { nome: 'Flávio Dino', fem: false, ideo: -0.8, voce: false, aposenta: null, indicadoPor: 'Lula', ano: 2024 },
  { nome: 'Jorge Messias', fem: false, ideo: -0.6, voce: false, aposenta: null, indicadoPor: 'Lula', ano: 2025 },
];

export interface EstadoJustica {
  /** prisão domiciliar humanitária concedida pelo STF */
  domiciliar: boolean;
  /** onde está Eduardo Bolsonaro */
  eduardo: 'eua' | 'brasil';
  /** meses em que já houve pedido de domiciliar, para não repetir */
  pedidos: number[];
}
export const JUSTICA_INICIAL: EstadoJustica = { domiciliar: false, eduardo: 'eua', pedidos: [] };

export const MEDIDAS_ANISTIA = ['anistiaAmpla', 'anistia8jan', 'dosimetria', 'indulto8jan'] as const;

export interface Situacao {
  bolsonaro: 'preso' | 'domiciliar' | 'anistiado';
  oitoJan: 'cumprindo pena' | 'penas reduzidas' | 'indultados' | 'anistiados';
  eduardo: 'nos EUA' | 'de volta ao Brasil';
}

/** Situação atual dos casos, a partir das medidas em vigor e do que o STF já decidiu. */
export function situacao(vigentes: string[], j: EstadoJustica): Situacao {
  const tem = (id: string) => vigentes.includes(id);
  return {
    bolsonaro: tem('anistiaAmpla') ? 'anistiado' : j.domiciliar ? 'domiciliar' : 'preso',
    oitoJan: tem('anistiaAmpla') || tem('anistia8jan') ? 'anistiados' : tem('indulto8jan') ? 'indultados' : tem('dosimetria') ? 'penas reduzidas' : 'cumprindo pena',
    eduardo: j.eduardo === 'brasil' ? 'de volta ao Brasil' : 'nos EUA',
  };
}

/**
 * Apoio à anistia ampla por grupo, em %: estimativa do jogo a partir da inclinação política de cada grupo. Na média
 * ponderada fica perto de 40%, na faixa das pesquisas de 2025, em que a maioria se dizia contra.
 */
export function apoioAnistia(lean: number, aprovGrupo: number, govDireita: boolean): number {
  const base = 40 + lean * 18;
  // quem aprova um governo de direita tende a apoiar mais a anistia; de esquerda, menos
  const ajuste = (aprovGrupo - 45) * 0.12 * (govDireita ? 1 : -1);
  return Math.max(5, Math.min(92, base + ajuste));
}
