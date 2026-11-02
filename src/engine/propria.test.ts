import { describe, expect, it } from 'vitest';
import { assinar, criarPropria, custoTeto, impedimento, migrar, novoJogo } from './jogo';
import { M } from './dados';
import { juridico } from './processo';
import { montarPropria } from './propria';

const novo = () => novoJogo({ nome: 'Teste', esp: 'centro', dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, 3);

describe('propostas próprias', () => {
  it('gasto social puxa a proposta para a esquerda; corte de imposto, para a direita', () => {
    const social = montarPropria({ titulo: 'Creches', tipo: 'PL', gasto: { k: 'educacao', delta: 0.2 }, publico: 'jovens' }, 'x');
    expect(social.medida.ideo).toBeLessThan(-0.3);
    expect(social.medida.ef.despesa).toEqual({ educacao: 0.2 });
    expect(social.medida.ef.g!.jovens).toBeGreaterThan(0);
    const corte = montarPropria({ titulo: 'Menos IR', tipo: 'PL', tributo: { k: 'ir', delta: -10 } }, 'y');
    expect(corte.medida.ideo).toBeGreaterThan(0.3);
    expect(corte.medida.ef.aliquota).toEqual({ ir: 0.9 });
  });
  it('decreto não cria gasto nem mexe em imposto de renda: o risco no STF dispara', () => {
    const p = montarPropria({ titulo: 'Bolsa por decreto', tipo: 'Decreto', gasto: { k: 'bolsa', delta: 0.1 } }, 'z');
    expect(p.juridico.risco).toBeGreaterThanOrEqual(0.7);
    expect(p.juridico.pdl).toBe(true);
    const ipi = montarPropria({ titulo: 'IPI menor', tipo: 'Decreto', tributo: { k: 'ipi', delta: -10 } }, 'w');
    expect(ipi.juridico.risco).toBeLessThan(0.2);
  });
  it('imposto novo exige lei complementar', () => {
    expect(montarPropria({ titulo: 'Imposto novo', tipo: 'PL', tributo: { k: 'outras', delta: 10 } }, 'a').juridico.risco).toBeGreaterThan(0.4);
    expect(montarPropria({ titulo: 'Imposto novo', tipo: 'PLP', tributo: { k: 'outras', delta: 10 } }, 'b').juridico.risco).toBeLessThan(0.2);
  });
  it('a proposta entra no catálogo e segue o rito do instrumento', () => {
    const { s, id } = criarPropria(novo(), { titulo: 'Programa de creches', tipo: 'PL', gasto: { k: 'educacao', delta: 0.05 } });
    expect(M[id].n).toBe('Programa de creches');
    expect(juridico(id).motivo).toBeTruthy();
    expect(custoTeto(s, id).custo).toBeCloseTo(0.05);
    s.mes = 2; // março: em janeiro o Congresso está em recesso
    const r = assinar(s, id);
    expect(r.precisaVotar).toBe(true); // projeto de lei vai ao Congresso
  });
  it('a proposta sobrevive ao salvar e carregar o mandato', () => {
    const { s, id } = criarPropria(novo(), { titulo: 'Corte de IOF', tipo: 'Decreto', tributo: { k: 'iof', delta: -10 } });
    const salvo = JSON.parse(JSON.stringify(s));
    delete (M as Record<string, unknown>)[id];
    migrar(salvo);
    expect(M[id].n).toBe('Corte de IOF');
  });
  it('em 2030 não dá para ampliar programa que distribui benefício', () => {
    const { s, id } = criarPropria(novo(), { titulo: 'Bolsa maior', tipo: 'PL', gasto: { k: 'bolsa', delta: 0.1 } });
    expect(impedimento({ ...s, mes: 2 }, id)).toBeNull(); // março de 2027
    expect(impedimento({ ...s, mes: 38 }, id)).toMatch(/elei|vedad/i); // março de 2030
  });
});
