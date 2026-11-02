import { describe, expect, it } from 'vitest';
import { novoJogo, projetarEstado, type EstadoJogo } from './jogo';
import { MEDIDAS } from './dados';
import { jogarMes } from './robo';
import { Rng } from './rng';

/**
 * Sanidade do motor: em mandatos inteiros, com estratégias diferentes, nenhum indicador pode virar NaN, infinito
 * ou sair de uma faixa economicamente possível. Pega erros de conta que os testes de regra não cobrem.
 */
const FAIXAS: Record<string, [number, number]> = {
  ipca: [-5, 60], expectativa: [-5, 60], selic: [2, 45], cambio: [2, 25], risco: [0, 3000], desemprego: [2, 35],
  informalidade: [15, 70], dbgg: [30, 250], dlsp: [-20, 250], primario: [-20, 12], juros: [-5, 25], crescimento: [-15, 15],
  reservas: [0, 600], credibilidadeBC: [0, 100], confianca: [0, 100], rendaMedia: [500, 20000], salarioMinimo: [1000, 20000],
  commodities: [10, 400], fbcf: [5, 40], pibNominal: [5000, 60000],
};

function confere(s: EstadoJogo, rotulo: string) {
  const e = s.econ as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(e)) {
    if (typeof v === 'number') expect(Number.isFinite(v), `${rotulo}: ${k} = ${v}`).toBe(true);
  }
  for (const [k, [mn, mx]] of Object.entries(FAIXAS)) {
    const v = e[k] as number;
    expect(v, `${rotulo}: ${k} = ${v} fora de [${mn}, ${mx}]`).toBeGreaterThanOrEqual(mn);
    expect(v, `${rotulo}: ${k} = ${v} fora de [${mn}, ${mx}]`).toBeLessThanOrEqual(mx);
  }
  for (const [k, v] of Object.entries(s.econ.receita)) expect(v, `${rotulo}: receita ${k} = ${v}`).toBeGreaterThanOrEqual(0);
  for (const [k, v] of Object.entries(s.econ.despesa)) expect(v, `${rotulo}: despesa ${k} = ${v}`).toBeGreaterThanOrEqual(0);
  expect(s.op.aprov, `${rotulo}: aprovação`).toBeGreaterThanOrEqual(0);
  expect(s.op.aprov, `${rotulo}: aprovação`).toBeLessThanOrEqual(100);
  for (const [k, arr] of Object.entries(s.hist)) for (const v of arr) expect(Number.isFinite(v), `${rotulo}: hist.${k}`).toBe(true);
}

const estrategias: Record<string, (r: Rng, s: EstadoJogo) => string | null> = {
  parado: () => null,
  aleatorio: (r) => r.pick(MEDIDAS).id,
  gastador: (r) => r.pick(MEDIDAS.filter((m) => (m.ef.despesa && Object.values(m.ef.despesa).some((x) => (x ?? 0) > 0)) || m.ef.g)).id,
};

describe('sanidade da economia', () => {
  for (const [nome, escolhe] of Object.entries(estrategias)) {
    it(`mandatos inteiros sem valores impossíveis: ${nome}`, () => {
      for (let seed = 1; seed <= 12; seed++) {
        const r = new Rng(seed * 97);
        let s = novoJogo({ nome: 'Teste', esp: 'centro', dif: seed % 3 === 0 ? 'dificil' : 'normal', comp: ['inflacao', 'pib', 'divida'] }, seed);
        confere(s, `${nome} seed ${seed} início`);
        while (!s.fim) {
          s = jogarMes(s, escolhe(r, s));
          confere(s, `${nome} seed ${seed} mês ${s.mes}`);
        }
      }
    });
  }
  it('a projeção de 12 meses também fica dentro das faixas', () => {
    let s = novoJogo({ nome: 'Teste', esp: 'centro', dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, 5);
    for (let i = 0; i < 20 && !s.fim; i++) {
      s = jogarMes(s, MEDIDAS[i % MEDIDAS.length].id);
      for (const e of projetarEstado(s, 12)) confere({ ...s, econ: e }, `projeção mês ${s.mes}`);
    }
  });
});
