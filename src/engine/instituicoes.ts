/**
 * Órgãos de controle e Poder Judiciário: STF, PGR, TCU e AGU.
 * As regras são as reais. O STF tem os ministros reais; PGR e candidatos a vagas têm nomes gerados.
 */
import { Rng, clamp } from './rng';
import { pessoa, hashTexto } from './pessoas';
import type { Efeito } from './dados';
import { STF_REAL } from './justica';

/* ===================== STF ===================== */
export interface MinistroSTF { nome: string; fem: boolean; ideo: number; voce: boolean; aposenta: number | null; vaga?: boolean }
/**
 * Onze ministros, nomeados pelo presidente depois de aprovados pela maioria absoluta do Senado (art. 101).
 * Aposentadoria compulsória aos 75 anos (art. 40, §1º, II, e EC 88/2015). No mandato do jogo, duas vagas abrem
 * por idade, em abril de 2028 e em abril de 2029, como prevê o calendário da composição atual.
 */
export function geraSTF(_seed: number): MinistroSTF[] {
  // composição real no início de 2027 (justica.ts); as vagas por idade abrem com Fux (abril de 2028),
  // Cármen Lúcia (abril de 2029) e Gilmar Mendes (dezembro de 2030)
  return STF_REAL.map(({ nome, fem, ideo, aposenta }) => ({ nome, fem, ideo, voce: false, aposenta }));
}
/** Composição sorteada, mantida para comparações e testes antigos. */
export function geraSTFSorteado(seed: number): MinistroSTF[] {
  const r = new Rng(seed ^ 0x57f);
  const usados = new Set<string>();
  return Array.from({ length: 11 }, (_, i) => {
    let p = pessoa(`stf:${seed}:${i}`);
    for (let k = 1; usados.has(p.nome); k++) p = pessoa(`stf:${seed}:${i}:${k}`);
    usados.add(p.nome);
    return { nome: p.nome, fem: p.fem, ideo: Math.round((r.next() * 2.4 - 1.2) * 10) / 10, voce: false, aposenta: i === 3 ? 15 : i === 7 ? 27 : null };
  });
}
/** Quanto o tribunal tende a dar razão ao governo (0 a 1): proximidade ideológica e ministros indicados por você. */
export function deferenciaSTF(m: MinistroSTF[], ideoGov: number) {
  const at = m.filter((x) => !x.vaga);
  const v = at.reduce((a, x) => a + (x.voce ? 0.85 : clamp(0.6 - Math.abs(x.ideo - ideoGov) * 0.18, 0.2, 0.7)), 0) / Math.max(1, at.length);
  return clamp(v, 0, 1);
}

/** Ação de controle concentrado (art. 102, I, a; art. 103; Leis 9.868/1999 e 9.882/1999). */
export interface AcaoSTF {
  n: number;
  classe: 'ADI' | 'ADPF' | 'ADC';
  /** Medida (id), lei do Congresso ou dispositivo questionado. */
  alvo: string;
  titulo: string;
  autor: string;
  relator: string;
  mes: number;
  /** Liminar do relator, que precisa ser referendada pelo plenário (Emenda Regimental 58/2022). */
  liminar: 'pendente' | 'deferida' | 'negada';
  julga: number;
  risco: number;
  agu: boolean;
  /** true quando o governo é o autor (ADC para manter a norma, ou ADI contra trecho promulgado). */
  doGoverno: boolean;
  /** Medida do catálogo questionada, ou o efeito da lei questionada. */
  medida?: string;
  ef?: Efeito;
  suspensa: boolean;
}

/** Legitimados para propor ADI e ADPF (art. 103). */
export const LEGITIMADOS = [
  'Conselho Federal da OAB', 'Procuradoria-Geral da República', 'Confederação Nacional da Indústria',
  'Confederação Nacional da Agricultura', 'governadores de oposição', 'Mesa da Assembleia Legislativa de São Paulo',
];

/* ===================== PGR ===================== */
export type PerfilPGR = 'lista' | 'carreira' | 'alinhado';
export interface PGR { nome: string; fem: boolean; perfil: PerfilPGR; ate: number }
/** PGR: escolhido entre integrantes da carreira com mais de 35 anos, aprovado pelo Senado, mandato de dois anos (art. 128, §1º). */
export const pgrInicial = (seed: number): PGR => { const p = pessoa(`pgr:${seed}:0`); return { ...p, perfil: 'carreira', ate: 11 }; };
export const PERFIS_PGR: Record<PerfilPGR, { nome: string; d: string; investiga: number; imprensa: number; senado: number }> = {
  lista: { nome: 'Primeiro da lista tríplice', d: 'Eleito pelos procuradores. Independente: investiga quem for preciso, inclusive o governo.', investiga: 1.5, imprensa: 4, senado: 0.2 },
  carreira: { nome: 'Procurador de carreira, fora da lista', d: 'Discreto e técnico. Nem aliado, nem adversário.', investiga: 1, imprensa: 0, senado: 0.5 },
  alinhado: { nome: 'Nome de confiança do governo', d: 'Arquiva mais e denuncia menos. A imprensa vai chamar de engavetador.', investiga: 0.45, imprensa: -5, senado: 0.1 },
};

/* ===================== INDICAÇÕES ===================== */
export interface Candidato { nome: string; fem: boolean; perfil: string; d: string; ideo: number; vies: number; ef: { imprensa: number }; pgr?: PerfilPGR }
export interface Indicacao { cargo: 'STF' | 'PGR'; vaga: string; candidatos: Candidato[]; tentativa: number }

export function candidatosSTF(seed: number, mes: number, ideoGov: number): Candidato[] {
  const p = (k: number) => pessoa(`cand-stf:${seed}:${mes}:${k}`);
  return [
    { ...p(0), perfil: 'Advogado-Geral da União', d: 'Da sua confiança, alinhado ao governo. A oposição no Senado resiste.', ideo: ideoGov, vies: -0.25, ef: { imprensa: -2 } },
    { ...p(1), perfil: 'Ministro do STJ, de carreira', d: 'Perfil técnico, trânsito fácil no Senado. Vota com independência.', ideo: clamp(ideoGov * 0.3, -1, 1), vies: 0.45, ef: { imprensa: 2 } },
    { ...p(2), perfil: 'Jurista indicado pelo Centrão', d: 'Agrada os partidos do centro e facilita a sabatina. Cobra depois.', ideo: 0.6, vies: 0.7, ef: { imprensa: -1 } },
  ];
}
export function candidatosPGR(seed: number, mes: number, atual: PGR): Candidato[] {
  const p = (k: number) => pessoa(`cand-pgr:${seed}:${mes}:${k}`);
  return [
    { ...p(0), perfil: PERFIS_PGR.lista.nome, d: PERFIS_PGR.lista.d, ideo: 0, vies: 0.2, ef: { imprensa: 4 }, pgr: 'lista' },
    { nome: atual.nome, fem: atual.fem, perfil: 'Reconduzir o atual procurador-geral', d: 'Continuidade. O Senado costuma aprovar reconduções.', ideo: 0, vies: 0.6, ef: { imprensa: 0 }, pgr: atual.perfil },
    { ...p(2), perfil: PERFIS_PGR.alinhado.nome, d: PERFIS_PGR.alinhado.d, ideo: 0, vies: 0.1, ef: { imprensa: -5 }, pgr: 'alinhado' },
  ];
}

/* ===================== TCU ===================== */
export type ResultadoParecer = 'regular' | 'ressalvas' | 'irregular';
export interface Parecer { ano: number; resultado: ResultadoParecer; motivos: string[]; mes: number }
/** Parecer prévio sobre as contas do presidente (art. 71, I). O julgamento é do Congresso (art. 49, IX). `primarioFinal` já é o primário para fins de meta. */
export function avaliarContas(x: { ano: number; primarioFinal: number; meta: number; furouTeto: boolean; congelou: boolean; emendaPix: boolean; alertasIgnorados: number }): { resultado: ResultadoParecer; motivos: string[] } {
  const motivos: string[] = [];
  let peso = 0;
  const alvo = x.meta;
  if (x.furouTeto) { motivos.push('Despesa acima do limite da Lei Complementar 200/2023'); peso += 2; }
  if (x.primarioFinal < alvo - 0.25) { motivos.push(`Resultado primário abaixo da meta da LDO, fora da margem de 0,25 ponto (meta de ${x.meta.toLocaleString('pt-BR')}% do PIB)`); peso += 1; }
  if (x.congelou) { motivos.push('Uso de estatal para segurar preços, com prejuízo a acionistas minoritários'); peso += 1; }
  if (x.emendaPix) { motivos.push('Emendas sem plano de trabalho, contra as regras de transparência'); peso += 1; }
  if (x.alertasIgnorados >= 2) { motivos.push('Alertas bimestrais do TCU sem contingenciamento (LRF, art. 9º)'); peso += 1; }
  return { resultado: peso >= 3 ? 'irregular' : peso >= 1 ? 'ressalvas' : 'regular', motivos };
}

/** Relator sorteado entre os ministros. */
export const sorteiaRelator = (stf: MinistroSTF[], semente: string) => { const at = stf.filter((m) => !m.vaga); return at[hashTexto(semente) % at.length].nome; };
