/**
 * Pontos de partida do mandato 2027–2030, a partir do resultado oficial da eleição de 2026.
 * Fontes: TSE e TRE-SP (resultado do 2º turno, 25/10/2026); InfoMoney (1º turno, 04/10/2026);
 * Congresso em Foco e Exame (alianças do 1º e do 2º turno). Posse em 5 de janeiro de 2027 (EC 111/2021).
 *
 * Nos dois cenários, o jogo começa com a chapa real (o nome pode ser trocado na posse). Os acontecimentos do
 * mandato são simulação.
 */
export type ModoInicio = 'eleito' | 'derrotado' | 'livre';

export interface Cenario {
  modo: Exclude<ModoInicio, 'livre'>;
  titulo: string;
  sub: string;
  chapa: string;
  /** nome do presidente e do vice da chapa, usados como padrão na posse */
  presidente: string;
  viceNome: string;
  partido: string;
  vicePartido: string;
  /** Partidos da coligação do 1º turno. */
  coligacao: string[];
  /** Partidos que já estavam no ministério ou apoiaram no 2º turno. */
  apoio: string[];
  turno1: number;
  turno2: number;
  /** Presidente reeleito não pode disputar o terceiro mandato seguido (art. 14, §5º). */
  podeReeleger: boolean;
  d: string;
}

export const ELEICAO_2026 = {
  turno1: '4 de outubro de 2026',
  turno2: '25 de outubro de 2026',
  posse: '5 de janeiro de 2027',
  fonte: 'TSE, com 100% das urnas apuradas',
};

export const CENARIOS: Record<Cenario['modo'], Cenario> = {
  eleito: {
    modo: 'eleito',
    titulo: 'A chapa que venceu',
    sub: 'Governo eleito em 2026',
    chapa: 'Lula (PT) e Geraldo Alckmin (PSB)',
    presidente: 'Lula',
    viceNome: 'Geraldo Alckmin',
    partido: 'PT',
    vicePartido: 'PSB',
    coligacao: ['PT', 'PSB', 'PDT', 'PSOL-Rede'],
    apoio: ['MDB', 'PSD'],
    turno1: 45.16,
    turno2: 51.79,
    podeReeleger: false,
    d: 'Coligação Brasil Pronto para Mais. Venceu o 2º turno com 51,79% dos votos válidos, depois de ficar em segundo no 1º turno. É um segundo mandato seguido: em 2030, o seu campo precisa eleger um sucessor.',
  },
  derrotado: {
    modo: 'derrotado',
    titulo: 'E se o outro lado vencesse',
    sub: 'Cenário hipotético',
    chapa: 'Flávio Bolsonaro (PL) e Alfredo Gaspar (PL)',
    presidente: 'Flávio Bolsonaro',
    viceNome: 'Alfredo Gaspar',
    partido: 'PL',
    vicePartido: 'PL',
    coligacao: ['PL'],
    apoio: ['União-PP'],
    turno1: 47.03,
    turno2: 48.21,
    podeReeleger: true,
    d: 'Liderou o 1º turno com 47,03% e perdeu o 2º com 48,21%. Disputou o 1º turno só com o PL; União Brasil e PP declararam apoio no 2º turno. Aqui você governa como se o resultado tivesse sido o inverso, com o mesmo Congresso eleito.',
  },
};
