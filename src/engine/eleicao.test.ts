import { describe, expect, it } from 'vitest';
import { ESQ2026_NACIONAL, SIGLAS_UF, UF_DADOS, porRegiao, votoPorUF, desvioRegional } from './eleicao';
import { candidatos2030, novoJogo } from './jogo';
import { jogarMes } from './robo';

const zeroRegiao = { Norte: 0, Nordeste: 0, 'Centro-Oeste': 0, Sudeste: 0, Sul: 0 };
const media = (uf: Record<string, number>) => {
  const tot = SIGLAS_UF.reduce((a, k) => a + UF_DADOS[k].eleitores, 0);
  return SIGLAS_UF.reduce((a, k) => a + uf[k] * UF_DADOS[k].eleitores, 0) / tot;
};

describe('eleição de 2030', () => {
  it('a base usa os 27 resultados de 2026, com centro regional compatível com a totalização', () => {
    expect(SIGLAS_UF).toHaveLength(27);
    expect(ESQ2026_NACIONAL).toBeGreaterThan(51);
    expect(ESQ2026_NACIONAL).toBeLessThan(53);
  });
  it('o mapa por UF soma exatamente o resultado nacional', () => {
    const uf = votoPorUF(47, 1, zeroRegiao);
    expect(media(uf)).toBeCloseTo(47, 1);
  });
  it('governo de esquerda vai melhor no Nordeste; de direita, no Sul', () => {
    const esq = porRegiao(votoPorUF(50, 1, zeroRegiao));
    const dir = porRegiao(votoPorUF(50, -1, zeroRegiao));
    expect(esq.Nordeste).toBeGreaterThan(esq.Sul + 15);
    expect(dir.Sul).toBeGreaterThan(dir.Nordeste + 15);
  });
  it('grupos que aprovam acima da média puxam a região deles', () => {
    const ag = { pobres: 70, trab: 50, media: 50, evang: 50, jovens: 50, serv: 50, agro: 50, empres: 50 };
    const d = desvioRegional(ag, 50);
    expect(d.Nordeste).toBeGreaterThan(d.Sul);
  });
  it('chapa eleita em 2026: Lula não concorre, Haddad enfrenta Tarcísio', () => {
    const s = novoJogo({ nome: 'Lula', dif: 'normal', comp: ['inflacao', 'pib', 'divida'], modo: 'eleito' }, 9);
    const c = candidatos2030(s);
    expect(c.candidato.nome).toBe('Fernando Haddad');
    expect(c.oponente.nome).toBe('Tarcísio de Freitas');
  });
  it('cenário hipotético: Flávio Bolsonaro tenta a reeleição contra Haddad', () => {
    const s = novoJogo({ nome: 'Flávio Bolsonaro', dif: 'normal', comp: ['inflacao', 'pib', 'divida'], modo: 'derrotado' }, 9);
    const c = candidatos2030(s);
    expect(c.candidato.nome).toBe('Flávio Bolsonaro');
    expect(c.oponente.nome).toBe('Fernando Haddad');
  });
  it('um mandato inteiro termina com pesquisas mensais e resultado nos 27 estados', () => {
    let s = novoJogo({ nome: 'Lula', dif: 'normal', comp: ['inflacao', 'pib', 'divida'], modo: 'eleito' }, 21);
    while (!s.fim) s = jogarMes(s, null);
    if (s.fim.tipo === 'impeachment') return; // sem eleição para conferir
    expect(s.pesquisas!.length).toBeGreaterThanOrEqual(14);
    expect(Object.keys(s.urna!.uf!)).toHaveLength(27);
    expect(s.urna!.oponente).toBe('Tarcísio de Freitas');
    const decisivo = s.urna!.turno2 ?? s.urna!.turno1;
    expect(media(s.urna!.uf!)).toBeCloseTo(decisivo, 0);
  });
});
