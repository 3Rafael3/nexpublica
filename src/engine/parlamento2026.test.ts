import { describe, expect, it } from 'vitest';
import { geraDeputados, geraSenadores } from './congresso';
import { DEPUTADOS_2026, SENADORES_2027 } from './parlamentares2026';
import { PARTIDOS, UFS } from './dados';
import { FONTE_RESULTADO_2026, RESULTADO_UF_2026 } from './resultado2026';
import { novoJogo, parlamento, tramitar, tramitarEspecial } from './jogo';
import { DESTAQUES_20, ministroReal } from './reais';

const jogo = (seed = 1) => novoJogo({ nome: 'Lula', modo: 'eleito', dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, seed);

describe('base nominal de 2026', () => {
  it('tem 513 deputados e 81 senadores sem repetir identidade, com três senadores por UF', () => {
    const dep = geraDeputados(47), sen = geraSenadores(47);
    expect(dep).toHaveLength(513); expect(sen).toHaveLength(81);
    for (const casa of [dep, sen]) {
      expect(new Set(casa.map((p) => p.codigo)).size).toBe(casa.length);
      expect(new Set(casa.map((p) => p.nome)).size).toBe(casa.length);
      expect(casa.every((p) => p.nome && p.p && p.uf && Number.isFinite(p.noise))).toBe(true);
    }
    for (const uf of Object.keys(UFS)) expect(sen.filter((p) => p.uf === uf)).toHaveLength(3);
    expect(SENADORES_2027.filter((p) => p.origem === 'eleito2026')).toHaveLength(54);
    expect(SENADORES_2027.filter((p) => p.origem === 'mandato2031')).toHaveLength(27);
  });
  it('as bancadas exibidas coincidem com os parlamentares que realmente votam', () => {
    const { dep, sen } = parlamento(jogo());
    for (const p of PARTIDOS) {
      expect(dep.filter((d) => d.p === p.id).length, p.id).toBe(p.cad);
      expect(sen.filter((d) => d.p === p.id).length, p.id).toBe(p.sen);
    }
    expect(dep.find((p) => p.nome === 'Hugo Motta')?.uf).toBe('PB');
    expect(sen.find((p) => p.nome === 'Arthur Lira')?.uf).toBe('AL');
    expect(dep.some((p) => p.nome === 'Arthur Lira')).toBe(false);
    expect(sen.find((p) => p.nome === 'Michelle Bolsonaro')?.uf).toBe('DF');
  });
  it('a semente muda o comportamento simulado, preservando nomes, partidos e UFs', () => {
    const a = geraDeputados(1), b = geraDeputados(2);
    expect(a.map(({ noise, ...p }) => p)).toEqual(b.map(({ noise, ...p }) => p));
    expect(a.map((p) => p.noise)).not.toEqual(b.map((p) => p.noise));
  });
  it('os ministros simulados e os 20 destaques têm nomes reais da base', () => {
    expect(DESTAQUES_20).toHaveLength(20);
    expect(new Set(DESTAQUES_20.map((p) => p.id)).size).toBe(20);
    const reais = new Set([...DEPUTADOS_2026, ...SENADORES_2027, ...DESTAQUES_20].map((p) => p.nome));
    const pastas = ['a', 'b', 'c', 'd'];
    for (const p of PARTIDOS) for (const pasta of pastas) {
      const m = ministroReal(Object.fromEntries(pastas.map((id) => [id, p.id])), pastas, pasta, []);
      expect(m, p.id).not.toBeNull(); expect(reais.has(m!.nome)).toBe(true);
    }
  });
  it('a eleição regional usa resultados e eleitorado de 2026, sem rótulo de 2022', () => {
    expect(FONTE_RESULTADO_2026.ano).toBe(2026);
    expect(FONTE_RESULTADO_2026.percentualNacional).toBe(51.79);
    expect(Object.keys(RESULTADO_UF_2026)).toHaveLength(27);
    expect(RESULTADO_UF_2026.SP.esq2026).toBeCloseTo(46.153802212, 7);
    expect(RESULTADO_UF_2026.SP.eleitores).toBeCloseTo(34.123591, 6);
    for (const r of Object.values(RESULTADO_UF_2026)) {
      expect(r.esq2026).toBeGreaterThan(0); expect(r.esq2026).toBeLessThan(100);
      expect(r.eleitores).toBeGreaterThan(0); expect(r.votosValidos).toBeGreaterThan(0);
    }
  });
});

describe('tramitação entre as duas Casas', () => {
  it('uma PEC aprovada contém contagens próprias de 513 e 81 votos em dois turnos', () => {
    const s = jogo(14); s.mes = 1; Object.keys(s.rel).forEach((p) => { s.rel[p] = 99; }); s.op.aprov = 95;
    const t = tramitar(s, s.ideo, 'PEC');
    expect(t.aprovada).toBe(true);
    const contagens = t.etapas.filter((e) => e.r);
    expect(contagens.slice(0, 4).map((e) => e.casa)).toEqual(['camara', 'camara', 'senado', 'senado']);
    for (const e of contagens) {
      const r = e.r!;
      expect(r.votos.length).toBe(e.casa === 'camara' ? 513 : 81);
      expect(r.sim + r.nao + r.abst + r.ausentes).toBe(r.votos.length);
    }
  });
  it('a sabatina só tem Senado e protege a identidade dos votos secretos', () => {
    const t = tramitarEspecial(jogo(), 'SAB', 0);
    const etapas = t.etapas.filter((e) => e.r);
    expect(etapas).toHaveLength(1);
    expect(etapas[0].r!.casa).toBe('senado');
    expect(etapas[0].r!.votos).toHaveLength(81);
    expect(etapas[0].r!.quorum.secreto).toBe(true);
  });
});
