import { describe, expect, it } from 'vitest';
import { avancarMes, novoJogo, prepararMes, resolverEvento, situacaoJustica, type EstadoJogo } from './jogo';
import { GRUPOS, M } from './dados';
import { juridico } from './processo';
import { apoioAnistia } from './justica';

const novo = (seed = 5) => novoJogo({ nome: 'Lula', dif: 'normal', comp: ['inflacao', 'pib', 'divida'], modo: 'eleito' }, seed);
const passa = (s: EstadoJogo) => {
  if (s.ev && s.evRes == null) s = resolverEvento(s, 0);
  return prepararMes(avancarMes(s).s);
};

describe('STF, 8 de janeiro e anistia', () => {
  it('o STF começa com os onze ministros reais e as aposentadorias por idade', () => {
    const s = novo();
    const nomes = s.stf.map((m) => m.nome);
    expect(nomes).toHaveLength(11);
    expect(nomes).toContain('Alexandre de Moraes');
    expect(s.stf.find((m) => m.nome === 'Luiz Fux')!.aposenta).toBe(15); // abril de 2028
    expect(s.stf.find((m) => m.nome === 'Cármen Lúcia')!.aposenta).toBe(27); // abril de 2029
    expect(s.stf.find((m) => m.nome === 'Gilmar Mendes')!.aposenta).toBe(47); // dezembro de 2030
  });
  it('o mandato começa com Jair Bolsonaro preso, Eduardo nos EUA e os condenados cumprindo pena', () => {
    expect(situacaoJustica(novo())).toEqual({ bolsonaro: 'preso', oitoJan: 'cumprindo pena', eduardo: 'nos EUA' });
  });
  it('com a anistia ampla em vigor, Bolsonaro e os condenados são soltos', () => {
    const s = novo();
    s.vig.push({ id: 'anistiaAmpla', mes: 0 });
    expect(situacaoJustica(s).bolsonaro).toBe('anistiado');
    expect(situacaoJustica(s).oitoJan).toBe('anistiados');
  });
  it('dosimetria reduz penas sem perdoar; indulto perdoa só o 8 de janeiro', () => {
    const s = novo();
    s.vig.push({ id: 'dosimetria', mes: 0 });
    expect(situacaoJustica(s)).toMatchObject({ bolsonaro: 'preso', oitoJan: 'penas reduzidas' });
    s.vig.push({ id: 'indulto8jan', mes: 0 });
    expect(situacaoJustica(s)).toMatchObject({ bolsonaro: 'preso', oitoJan: 'indultados' });
  });
  it('anistia e indulto são contestados no STF logo que entram em vigor', () => {
    expect(juridico('anistiaAmpla').imediata).toBe(true);
    let s = novo();
    s.vig.push({ id: 'anistiaAmpla', mes: 0 });
    s = passa(s);
    expect(s.acoes.some((a) => a.medida === 'anistiaAmpla')).toBe(true);
  });
  it('com a composição atual, o STF tende a derrubar a anistia ampla, e a situação volta sozinha', () => {
    let derrubadas = 0;
    for (let seed = 1; seed <= 20; seed++) {
      let s = novo(seed);
      s.vig.push({ id: 'anistiaAmpla', mes: 0 });
      for (let i = 0; i < 12; i++) s = passa(s);
      if (!s.vig.some((v) => v.id === 'anistiaAmpla')) {
        derrubadas++;
        expect(situacaoJustica(s).bolsonaro).not.toBe('anistiado');
      }
    }
    expect(derrubadas).toBeGreaterThanOrEqual(12);
  });
  it('a dosimetria corre muito menos risco que a anistia', () => {
    expect(juridico('dosimetria').risco).toBeLessThan(juridico('anistiaAmpla').risco / 3);
    expect(M.anistiaAmpla.tipo).toBe('PL');
    expect(M.indulto8jan.tipo).toBe('Decreto');
  });
  it('o pedido de domiciliar humanitária é decidido pelo STF e não se repete no mesmo ano', () => {
    let s = novo();
    s.ev = { id: 'humanitaria', t: 'Defesa pede prisão domiciliar humanitária para Jair Bolsonaro', x: '', o: [{ t: 'Dizer que a decisão cabe ao Judiciário', d: '', ef: {} }] };
    s.evRes = null;
    s = resolverEvento(s, 0);
    expect(s.justica!.pedidos).toEqual([0]);
    expect(s.feed[1].txt).toMatch(/STF (concede|nega)/);
  });
  it('na média, o apoio estimado à anistia ampla fica abaixo da metade', () => {
    const media = GRUPOS.reduce((a, g) => a + apoioAnistia(g.lean, 45, false) * g.peso, 0) / GRUPOS.reduce((a, g) => a + g.peso, 0);
    expect(media).toBeGreaterThan(30);
    expect(media).toBeLessThan(50);
  });
});
