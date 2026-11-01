/**
 * Opinião pública: modelo transparente.
 * Aprovação de cada grupo = base + soma de fatores com pesos conhecidos.
 * A aprovação nacional é a média dos grupos pesada pelo tamanho no eleitorado.
 * Toda variação de um mês para o outro é decomposta por fator.
 */
import { clamp } from './rng';
import { GRUPOS, type GrupoId } from './dados';
import type { Economia } from './economia';

export const FATORES = ['ideologia', 'inflacao', 'emprego', 'crescimento', 'juros', 'cambio', 'medidas', 'luaDeMel'] as const;
export type Fator = (typeof FATORES)[number];
export const NOME_FATOR: Record<Fator, string> = {
  ideologia: 'Afinidade ideológica', inflacao: 'Inflação e poder de compra', emprego: 'Emprego', crescimento: 'Crescimento e renda',
  juros: 'Juros e crédito', cambio: 'Câmbio', medidas: 'Medidas, crises e comunicação', luaDeMel: 'Lua de mel do início',
};

export interface Opiniao {
  aprov: number;
  ag: Record<GrupoId, number>;
  fatores: Record<Fator, number>; // contribuição nacional de cada fator, em pontos
  margem: number; // margem de erro da pesquisa simulada
}

export function calcOpiniao(e: Economia, ideo: number, mood: Record<GrupoId, number>, lua: number): Opiniao {
  const ag = {} as Record<GrupoId, number>;
  const fatores = Object.fromEntries(FATORES.map((f) => [f, 0])) as Record<Fator, number>;
  let aprov = 0;
  for (const g of GRUPOS) {
    const f: Record<Fator, number> = {
      ideologia: 5 - Math.abs(ideo - g.lean) * 5,
      inflacao: -(e.ipca - 3.5) * g.inf,
      emprego: -(e.desemprego - 6.5) * g.emp,
      crescimento: (e.crescimento - 1.5) * g.cre,
      juros: -(e.selic - 11) * g.jur,
      cambio: g.id === 'agro' ? (e.cambio - 5.2) * 6 : g.id === 'media' ? -(e.cambio - 5.2) * 2 : 0,
      medidas: mood[g.id],
      luaDeMel: lua,
    };
    const bruto = 40 + FATORES.reduce((a, k) => a + f[k], 0);
    const v = clamp(bruto, 3, 96);
    // quando o valor é limitado, reparte o corte proporcionalmente entre os fatores
    const escala = bruto === 40 ? 1 : (v - 40) / (bruto - 40);
    ag[g.id] = v;
    aprov += v * g.peso;
    for (const k of FATORES) fatores[k] += f[k] * escala * g.peso;
  }
  return { aprov, ag, fatores, margem: 2.2 };
}

/** Diferença por fator entre dois meses, ordenada pelo tamanho do efeito. */
export function explicarVariacao(antes: Record<Fator, number>, depois: Record<Fator, number>) {
  return FATORES.map((k) => ({ fator: k, nome: NOME_FATOR[k], delta: depois[k] - antes[k] }))
    .filter((x) => Math.abs(x.delta) >= 0.05)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
}
