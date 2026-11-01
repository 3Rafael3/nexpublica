/**
 * Congresso Nacional: 513 deputados e 81 senadores, cada um com partido, estado e humor próprio.
 * Quóruns conforme a Constituição (arts. 47, 60, 62, 69 e 86).
 */
import { Rng, clamp } from './rng';
import { NOMES, P, PARTIDOS, SOBRENOMES, UFS, type Instrumento } from './dados';

export interface Parlamentar { nome: string; p: string; uf: string; noise: number }
export type Voto = 's' | 'n' | 'a' | 'x'; // sim, não, abstenção, ausente

export interface ContextoVoto {
  rel: Record<string, number>;
  aprov: number;
  /** Mês do mandato: no primeiro ano o Congresso dá apoio extra a reformas. */
  mes?: number;
}

export function geraDeputados(seed: number): Parlamentar[] {
  const r = new Rng(seed);
  const ufs: string[] = [];
  Object.entries(UFS).forEach(([u, n]) => { for (let i = 0; i < n; i++) ufs.push(u); });
  for (let i = ufs.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [ufs[i], ufs[j]] = [ufs[j], ufs[i]]; }
  let u = 0;
  const out: Parlamentar[] = [];
  [...PARTIDOS].sort((a, b) => a.ideo - b.ideo).forEach((p) => {
    for (let i = 0; i < p.cad; i++) {
      let s = 0; for (let k = 0; k < 4; k++) s += r.next();
      out.push({ nome: `${r.pick(NOMES)} ${r.pick(SOBRENOMES)}`, p: p.id, uf: ufs[u++], noise: (s - 2) * 1.1 });
    }
  });
  return out;
}

/** 81 senadores: três por unidade da federação. */
export function geraSenadores(seed: number): Parlamentar[] {
  const r = new Rng(seed ^ 0x5eaa);
  const ufs: string[] = [];
  Object.keys(UFS).forEach((u) => { for (let i = 0; i < 3; i++) ufs.push(u); });
  for (let i = ufs.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [ufs[i], ufs[j]] = [ufs[j], ufs[i]]; }
  let u = 0;
  const out: Parlamentar[] = [];
  [...PARTIDOS].sort((a, b) => a.ideo - b.ideo).forEach((p) => {
    for (let i = 0; i < p.sen; i++) {
      let s = 0; for (let k = 0; k < 4; k++) s += r.next();
      out.push({ nome: `${r.pick(NOMES)} ${r.pick(SOBRENOMES)}`, p: p.id, uf: ufs[u++], noise: (s - 2) * 0.8 });
    }
  });
  return out;
}

/**
 * Tipos de deliberação. Além das espécies legislativas, o Congresso vota:
 * IMP (autorização na Câmara, 342, e julgamento no Senado, 54), IMPS (admissão no Senado, maioria simples),
 * VETO (derrubada em sessão conjunta: 257 deputados e 41 senadores, art. 66, §4º),
 * PDL (decreto legislativo que susta ato do Executivo, art. 49, V), SAB (aprovação de autoridade pelo Senado, art. 52, III),
 * DEN (autorização para processar o presidente por crime comum, art. 86: 342), MPV (conversão de medida provisória) e
 * RET (Câmara aprecia as emendas do Senado, art. 65, parágrafo único).
 */
export type TipoVotacao = Instrumento | 'IMP' | 'IMPS' | 'VETO' | 'PDL' | 'SAB' | 'DEN' | 'MPV' | 'RET';
/** Votações em que "sim" é contra o governo. */
export const CONTRA_GOVERNO: TipoVotacao[] = ['IMP', 'IMPS', 'VETO', 'PDL', 'DEN'];

/** Probabilidade de um parlamentar votar a favor do governo numa medida de ideologia `ideoM`. */
export function probSim(d: Parlamentar, ideoM: number, tipo: TipoVotacao, c: ContextoVoto): number {
  const p = P[d.p];
  let x = (c.rel[p.id] - 50) / 13 + (1 - Math.abs(ideoM - p.ideo) * 0.7 * (1 - p.fis * 0.5)) + (c.aprov - 40) / 30 + d.noise;
  if (tipo === 'PEC') x -= 0.35;
  if (tipo === 'PLP') x -= 0.15;
  if ((tipo === 'PEC' || tipo === 'PLP') && c.mes != null) x += 0.7 * Math.max(0, 1 - c.mes / 12);
  return 1 / (1 + Math.exp(-x));
}

/** Probabilidade de votar "sim" na deliberação, já invertida quando "sim" é contra o governo. `vies` desloca o logit do "sim". */
export function probVotoSim(d: Parlamentar, ideoM: number, tipo: TipoVotacao, c: ContextoVoto, vies = 0): number {
  const base = probSim(d, ideoM, CONTRA_GOVERNO.includes(tipo) || tipo === 'SAB' || tipo === 'MPV' || tipo === 'RET' ? 'PL' : tipo, c);
  const lg = Math.log(base / (1 - base));
  // sabatinas são menos partidárias: o Senado quase nunca rejeita indicados (a última rejeição ao STF foi em 1894)
  const x = CONTRA_GOVERNO.includes(tipo) ? -lg + (tipo === 'IMP' || tipo === 'DEN' ? -0.9 : 0) + vies : tipo === 'SAB' ? 0.45 * lg + 1.5 + vies : lg + vies;
  return 1 / (1 + Math.exp(-x));
}

export interface Quorum { minPresentes: number; minSim: number | null; maioriaSimples: boolean; turnos: number; rotulo: string; secreto?: boolean }
export function quorum(casa: 'camara' | 'senado', tipo: TipoVotacao): Quorum {
  const total = casa === 'camara' ? 513 : 81;
  const abs = Math.floor(total / 2) + 1;
  const tres5 = Math.ceil((total * 3) / 5);
  const dois3 = Math.ceil((total * 2) / 3);
  switch (tipo) {
    case 'PEC': return { minPresentes: abs, minSim: tres5, maioriaSimples: false, turnos: 2, rotulo: `${tres5} votos sim em dois turnos (art. 60, §2º)` };
    case 'PLP': return { minPresentes: abs, minSim: abs, maioriaSimples: false, turnos: 1, rotulo: `${abs} votos sim, maioria absoluta (art. 69)` };
    case 'VETO': return { minPresentes: abs, minSim: abs, maioriaSimples: false, turnos: 1, rotulo: `${abs} votos para derrubar o veto (art. 66, §4º)` };
    case 'IMP': case 'DEN': return casa === 'camara'
      ? { minPresentes: dois3, minSim: dois3, maioriaSimples: false, turnos: 1, rotulo: `${dois3} votos sim para autorizar (art. 51, I, e art. 86)` }
      : { minPresentes: dois3, minSim: dois3, maioriaSimples: false, turnos: 1, rotulo: `${dois3} votos sim para condenar (art. 52, parágrafo único)` };
    case 'SAB': return { minPresentes: abs, minSim: abs, maioriaSimples: false, turnos: 1, rotulo: `${abs} votos sim, em votação secreta (art. 52, III)`, secreto: true };
    default: return { minPresentes: abs, minSim: null, maioriaSimples: true, turnos: 1, rotulo: `maioria dos presentes, com quórum de ${abs} (art. 47)` };
  }
}

export interface ResultadoVotacao { casa: 'camara' | 'senado'; votos: Voto[]; sim: number; nao: number; abst: number; ausentes: number; aprovada: boolean; quorum: Quorum }

/** Vota numa casa. Em IMP, IMPS, VETO, PDL e DEN, "sim" é contra o presidente. */
export function votar(casa: 'camara' | 'senado', parl: Parlamentar[], ideoM: number, tipo: TipoVotacao, c: ContextoVoto, rng: Rng, vies = 0): ResultadoVotacao {
  const q = quorum(casa, tipo);
  const pAus = tipo === 'IMP' || tipo === 'DEN' ? 0.01 : casa === 'camara' ? 0.06 : 0.05;
  const votos: Voto[] = parl.map((d) => {
    if (rng.next() < pAus) return 'x';
    const q2 = probVotoSim(d, ideoM, tipo, c, vies);
    if (rng.next() < 0.03) return 'a';
    return rng.next() < q2 ? 's' : 'n';
  });
  const sim = votos.filter((v) => v === 's').length;
  const nao = votos.filter((v) => v === 'n').length;
  const abst = votos.filter((v) => v === 'a').length;
  const ausentes = votos.filter((v) => v === 'x').length;
  const presentes = parl.length - ausentes;
  const aprovada = presentes >= q.minPresentes && (q.maioriaSimples ? sim > nao : sim >= (q.minSim ?? 0));
  return { casa, votos, sim, nao, abst, ausentes, aprovada, quorum: q };
}

/** Estimativa analítica (média e chance) usada na articulação, antes de votar. */
export function estimar(casa: 'camara' | 'senado', parl: Parlamentar[], ideoM: number, tipo: TipoVotacao, c: ContextoVoto, vies = 0) {
  const q = quorum(casa, tipo);
  const pres = casa === 'camara' ? 0.94 : 0.95;
  let mean = 0, v = 0;
  for (const d of parl) { const p = probVotoSim(d, ideoM, tipo, c, vies) * 0.97 * pres; mean += p; v += p * (1 - p); }
  const sd = Math.sqrt(v || 1);
  const alvo = q.maioriaSimples ? (parl.length * pres * 0.97) / 2 : (q.minSim ?? 0);
  const chance = phi((mean - alvo + 0.5) / sd);
  return { mean, alvo, chance: q.turnos === 2 ? chance * clamp(chance + 0.08, 0, 1) : chance, quorum: q };
}

export function porPartido(parl: Parlamentar[], ideoM: number, tipo: Instrumento, c: ContextoVoto) {
  const r: Record<string, number> = {};
  PARTIDOS.forEach((p) => (r[p.id] = 0));
  parl.forEach((d) => (r[d.p] += probSim(d, ideoM, tipo, c) * 0.97 * 0.94));
  return r;
}

function erf(x: number) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
}
export const phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
