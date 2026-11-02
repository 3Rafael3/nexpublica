import { describe, expect, it } from 'vitest';
import { avancarMes, novoJogo, prepararMes, resolverEvento, type EstadoJogo } from './jogo';
import { MES_REFORMA, REFORMA_INICIAL, TRAVA, aliquotaReferencia, eventoReforma } from './reforma';
import { NOME_RECEITA } from './economia';

const novo = (seed = 11) => novoJogo({ nome: 'Teste', esp: 'centro', dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, seed);
/** Avança até o mês pedido resolvendo qualquer evento com a primeira opção possível. */
function ate(s: EstadoJogo, mes: number) {
  while (s.mes < mes) {
    if (s.ev && s.evRes == null) s = resolverEvento(s, Math.max(0, s.ev.o.findIndex((o) => !o.cpMin || s.cp >= o.cpMin)));
    s = prepararMes(avancarMes(s).s);
  }
  return s;
}

describe('reforma tributária do consumo', () => {
  it('em janeiro de 2027 a CBS substitui PIS e Cofins e o Imposto Seletivo pede alíquotas', () => {
    const s = prepararMes(novo());
    expect(s.ev?.id).toBe('reforma-seletivo');
    expect(NOME_RECEITA.contrib).toContain('CBS');
    expect(NOME_RECEITA.contrib).not.toContain('PIS');
  });
  it('a escolha do Seletivo muda a receita e fica registrada', () => {
    const s0 = prepararMes(novo());
    const alto = resolverEvento(s0, 1);
    expect(alto.reforma?.seletivo).toBe('alto');
    expect(alto.pol.aliquota.ipi).toBeGreaterThan(s0.pol.aliquota.ipi);
  });
  it('as etapas chegam nos meses do cronograma', () => {
    let s = prepararMes(novo());
    const vistos: Record<string, number> = {};
    for (let m = 0; m <= MES_REFORMA.trava; m++) {
      s = ate(s, m);
      if (s.ev?.id.startsWith('reforma-')) vistos[s.ev.id] = s.mes;
    }
    expect(vistos['reforma-excecoes']).toBe(MES_REFORMA.excecoes);
    expect(vistos['reforma-cashback']).toBe(MES_REFORMA.cashback);
    expect(vistos['reforma-transicao']).toBe(24); // janeiro de 2029
  });
  it('cada regime favorecido a mais sobe a alíquota de referência', () => {
    expect(aliquotaReferencia({ ...REFORMA_INICIAL, excecoes: 'ampliadas' })).toBeGreaterThan(aliquotaReferencia(REFORMA_INICIAL));
    expect(aliquotaReferencia({ ...REFORMA_INICIAL, excecoes: 'enxutas' })).toBeLessThan(aliquotaReferencia(REFORMA_INICIAL));
  });
  it('a revisão de 2030 só cobra corte de benefícios acima da trava', () => {
    const acima = { ...REFORMA_INICIAL, excecoes: 'ampliadas' as const };
    expect(aliquotaReferencia(acima)).toBeGreaterThan(TRAVA);
    expect(eventoReforma(MES_REFORMA.trava, acima)?.id).toBe('reforma-trava');
    // com a trava já resolvida por corte e exceções enxutas, a alíquota cai abaixo de 26,5% e não há cobrança
    const abaixo = { ...REFORMA_INICIAL, excecoes: 'enxutas' as const, trava: 'cortar' as const };
    expect(aliquotaReferencia(abaixo)).toBeLessThan(TRAVA);
    expect(eventoReforma(MES_REFORMA.trava, abaixo)).toBeNull();
  });
  it('mandatos salvos antes da reforma continuam funcionando', () => {
    const s = prepararMes(novo());
    delete (s as Partial<EstadoJogo>).reforma;
    const n = resolverEvento(s, 0);
    expect(n.reforma?.seletivo).toBe('moderado');
  });
});
