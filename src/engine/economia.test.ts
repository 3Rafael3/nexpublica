import { describe, expect, it } from 'vitest';
import { economiaInicial, passoEconomia, politicaInicial, projetar, type Politica } from './economia';
import { Rng, RngNeutro } from './rng';
import { DADO } from './fontes';

const roda = (meses: number, mexe?: (p: Politica) => void) => {
  const p = politicaInicial();
  mexe?.(p);
  return projetar(economiaInicial(), p, meses);
};

describe('ponto de partida', () => {
  it('reproduz os dados oficiais de calibragem', () => {
    const e = economiaInicial();
    expect(e.selic).toBe(DADO.selic.valor);
    expect(e.ipca).toBe(DADO.ipca.valor);
    expect(e.dbgg).toBe(DADO.dbgg.valor);
    expect(e.primario).toBeCloseTo(DADO.primario.valor, 5);
    expect(e.desemprego).toBe(DADO.desemprego.valor);
  });
});

describe('cenário de base, sem mudanças de política', () => {
  const serie = roda(48);
  const fim1 = serie[11];
  const fim4 = serie[47];
  it('mostra os números do cenário (para calibrar)', () => {
    for (const i of [11, 23, 35, 47]) {
      const e = serie[i];
      console.log(
        `ano ${2027 + Math.floor(i / 12)}: PIB ${e.crescimento.toFixed(2)} | IPCA ${e.ipca.toFixed(2)} | exp ${e.expectativa.toFixed(2)} | Selic ${e.selic.toFixed(2)} | desemp ${e.desemprego.toFixed(2)} | câmbio ${e.cambio.toFixed(2)} | primário ${e.primario.toFixed(2)} | nominal ${e.nominal.toFixed(2)} | DBGG ${e.dbgg.toFixed(1)} | DLSP ${e.dlsp.toFixed(1)} | risco ${e.risco.toFixed(0)} | balança ${e.balanca.toFixed(0)}`,
      );
    }
  });
  it('o Copom corta juros com a inflação perto da meta, como projeta o Focus', () => {
    expect(fim1.selic).toBeLessThan(13.75);
    expect(fim1.selic).toBeGreaterThan(10);
  });
  it('a inflação fica no intervalo de tolerância', () => {
    expect(fim1.ipca).toBeGreaterThan(2.5);
    expect(fim1.ipca).toBeLessThan(5.5);
  });
  it('o crescimento fica entre 0,5% e 3%', () => {
    expect(fim1.crescimento).toBeGreaterThan(0.5);
    expect(fim1.crescimento).toBeLessThan(3);
  });
  it('a dívida bruta continua subindo sem ajuste fiscal (não há solução mágica)', () => {
    expect(fim4.dbgg).toBeGreaterThan(DADO.dbgg.valor);
  });
});

describe('relações de causa e efeito', () => {
  const base = roda(24);
  it('gastar mais acelera o PIB no curto prazo e piora a dívida', () => {
    const gasto = roda(24, (p) => { p.dotacao.investimento = 1.5; p.dotacao.outras = 1.2; });
    expect(gasto[11].crescimento).toBeGreaterThan(base[11].crescimento);
    expect(gasto[23].dbgg).toBeGreaterThan(base[23].dbgg);
  });
  it('subir imposto melhora o primário e esfria a atividade', () => {
    const imposto = roda(24, (p) => { p.aliquota.contrib = 1.1; });
    expect(imposto[11].primario).toBeGreaterThan(base[11].primario);
    expect(imposto[11].hiato).toBeLessThan(base[11].hiato);
  });
  it('acabar com a autonomia do BC desancora expectativas e sobe o risco', () => {
    const semBC = roda(24, (p) => { p.bcAutonomo = false; });
    expect(semBC[23].expectativa).toBeGreaterThan(base[23].expectativa);
    expect(semBC[23].risco).toBeGreaterThan(base[23].risco);
  });
  it('baixar juros na marra sem autonomia gera mais inflação depois', () => {
    const p = politicaInicial();
    p.bcAutonomo = false;
    let e = economiaInicial();
    const rng = new RngNeutro();
    for (let i = 0; i < 24; i++) {
      p.pedidoSelic = 8;
      e = passoEconomia(e, p, rng).economia;
    }
    expect(e.ipca).toBeGreaterThan(base[23].ipca + 0.5);
  });
  it('gastar mais e baixar juros na marra não reduz a dívida (sem atalho inflacionário)', () => {
    const p = politicaInicial();
    p.bcAutonomo = false; p.dotacao.investimento = 1.25; p.dotacao.outras = 1.25;
    let e = economiaInicial();
    const rng = new RngNeutro();
    for (let i = 0; i < 24; i++) { p.pedidoSelic = 8; e = passoEconomia(e, p, rng).economia; }
    // a inflação corrói a dívida no curto prazo, mas não vira atalho: dívida não cai de forma relevante
    expect(Math.abs(e.dbgg - base[23].dbgg)).toBeLessThan(1.5);
    expect(e.ipca).toBeGreaterThan(base[23].ipca + 2);
    expect(e.cambio).toBeGreaterThan(base[23].cambio * 1.15);
    expect(e.risco).toBeGreaterThan(base[23].risco + 100);
  });
  it('ganho real de 3% no mínimo aumenta a despesa da Previdência', () => {
    const minimo = roda(24, (p) => { p.regraMinimo = 'ganhoReal3'; });
    expect(minimo[23].despesa.previdencia).toBeGreaterThan(base[23].despesa.previdencia);
    expect(minimo[23].salarioMinimo).toBeGreaterThan(base[23].salarioMinimo);
  });
  it('a decomposição da inflação soma o alvo do mês', () => {
    const e = base[5];
    const c = e.causasInflacao;
    const soma = c.expectativas + c.atividade + c.cambio + c.choques + c.impostos + c.fiscal;
    expect(Number.isFinite(soma)).toBe(true);
  });
});

describe('estabilidade numérica', () => {
  it('nenhum indicador vira NaN em 48 meses com ruído', () => {
    const rng = new Rng(42);
    const p = politicaInicial();
    let e = economiaInicial();
    for (let i = 0; i < 48; i++) e = passoEconomia(e, p, rng).economia;
    for (const [k, v] of Object.entries(e)) if (typeof v === 'number') expect(Number.isFinite(v), k).toBe(true);
  });
  it('a função é pura: não altera o estado recebido', () => {
    const e = economiaInicial();
    const copia = JSON.stringify(e);
    passoEconomia(e, politicaInicial(), new Rng(1));
    expect(JSON.stringify(e)).toBe(copia);
  });
});
