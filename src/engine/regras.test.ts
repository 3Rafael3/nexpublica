import { describe, expect, it } from 'vitest';
import {
  aplicarEfeito, aplicarMP, aplicarTramitacao, assinar, avancarMes, chanceGaveta, custoTeto, deveTerminar, eleicao, emendas,
  medidaBloqueada, mpsVencendo, notaFinal, novoJogo, prepararMes, previsao, pronunciamento, resolverEvento, tramitar, trocaMin, folgaFiscal, limiteFiscal, ajustarDotacao,
  type EstadoJogo,
} from './jogo';
import { M, MEDIDAS } from './dados';

const novo = (seed = 777) => novoJogo({ nome: 'Teste', esp: 'centro', dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, seed);

describe('equilíbrio', () => {
  it('o segundo agrado ao mesmo grupo rende menos que o primeiro', () => {
    const s = novo();
    const a0 = s.mood.pobres;
    aplicarEfeito(s, { g: { pobres: 10 } });
    const primeiro = s.mood.pobres - a0;
    aplicarEfeito(s, { g: { pobres: 10 } });
    const segundo = s.mood.pobres - a0 - primeiro;
    expect(segundo).toBeLessThan(primeiro * 0.75);
  });
  it('a raiva dura mais que a gratidão', () => {
    let s = novo();
    aplicarEfeito(s, { g: { media: 10 } });
    aplicarEfeito(s, { g: { trab: -10 } });
    for (let i = 0; i < 6; i++) s = avancarMes(s).s;
    expect(Math.abs(s.moodNeg.trab)).toBeGreaterThan(Math.abs(s.mood.media));
  });
  it('criar despesa sem folga no limite estoura o arcabouço e sobe o risco-país', () => {
    const s = novo();
    const r0 = s.econ.risco;
    aplicarEfeito(s, { despesa: { bolsa: folgaFiscal(s) + 0.1 } }, 'bolsa');
    expect(s.furouTeto).toBe(2027);
    expect(s.econ.risco).toBeGreaterThan(r0 + 20);
  });
  it('gasto que cabe na folga não estoura', () => {
    const s = novo();
    aplicarEfeito(s, { despesa: { saude: folgaFiscal(s) * 0.5 } }, 'medicos');
    expect(s.furouTeto).toBeNull();
  });
  it('o catálogo avisa quando a medida não cabe na folga', () => {
    const s = novo();
    s.econ.despesaEstrutural.outras += folgaFiscal(s) - 0.1; // sobra 0,1% do PIB
    expect(custoTeto(s, 'pac').estoura).toBe(true); // 0,3% do PIB
    expect(custoTeto(s, 'medicos').estoura).toBe(false); // 0,05% do PIB
  });
  it('decreto não amplia verba além do limite', () => {
    const s = novo();
    s.econ.despesaEstrutural.outras += folgaFiscal(s); // folga zero
    const n = ajustarDotacao(s, 'investimento', 1.3);
    expect(n.pol.dotacao.investimento).toBe(1);
    expect(folgaFiscal(n)).toBeGreaterThan(-1e-9);
  });
  it('o limite de 2027 cresce 2,5% reais e o dos anos seguintes fica entre 0,6% e 2,5%', () => {
    let s = novo();
    expect(limiteFiscal(s).cresc).toBe(2.5);
    for (let i = 0; i < 36; i++) s = avancarMes(prepararMes(s)).s;
    const l = limiteFiscal(s);
    expect(l.ano).toBe(2030);
    expect(l.cresc).toBeGreaterThanOrEqual(0.6);
    expect(l.cresc).toBeLessThanOrEqual(2.5);
    expect(l.fator === 0.7 || l.fator === 0.5).toBe(true);
  });
  it('com a despesa acima do limite, o relatório bimestral bloqueia custeio e investimento', () => {
    let s = novo();
    s.econ.despesaEstrutural.previdencia += folgaFiscal(s) + 0.2; // despesa obrigatória passa do limite
    for (let i = 0; i < 2; i++) s = avancarMes(prepararMes(s)).s;
    expect(s.pol.dotacao.outras).toBeLessThan(1);
  });
});

describe('ciclo eleitoral', () => {
  it('reformas têm mais chance no primeiro ano', () => {
    const s = novo();
    const cedo = previsao(s, 0.5, 'PEC').camara.chance;
    const tarde = previsao({ ...s, mes: 20 }, 0.5, 'PEC').camara.chance;
    expect(cedo).toBeGreaterThan(tarde);
  });
  it('em 2030 a lei eleitoral veda ampliar o Bolsa Família', () => {
    const s = novo();
    expect(medidaBloqueada(s, 'bolsa')).toBe(false);
    expect(medidaBloqueada({ ...s, mes: 37 }, 'bolsa')).toBe(true);
  });
  it('pronunciamento fica vedado a partir de julho de 2030', () => {
    const s = { ...novo(), mes: 43, cp: 50 };
    expect(pronunciamento(s).cp).toBe(50);
  });
});

describe('Congresso com memória', () => {
  it('tirar um ministério deixa o partido ressentido e a relação cai por meses', () => {
    let s = novo();
    const pasta = Object.entries(s.min).find(([, p]) => p !== s.partido)!;
    const dono = pasta[1];
    const base = (() => { let b = s; for (let i = 0; i < 4; i++) b = avancarMes(b).s; return b.rel[dono]; })();
    s = trocaMin(s, pasta[0], s.partido);
    expect(s.magoa[dono]).toBeGreaterThan(10);
    for (let i = 0; i < 4; i++) s = avancarMes(s).s;
    expect(s.rel[dono]).toBeLessThan(base - 8);
  });
  it('emendas geram fatura que o partido cobra', () => {
    let s = novo();
    s.cp = 60;
    s = emendas(emendas(s, 'União-PP'), 'União-PP');
    expect(s.fatura['União-PP']).toBeGreaterThanOrEqual(1.5);
    s.reforma = { ...s.reforma!, seletivo: 'moderado' }; // a etapa fixa da reforma em janeiro de 2027 já foi decidida
    s = prepararMes(s);
    let achou = s.ev?.id === 'fatura';
    for (let i = 0; i < 8 && !achou; i++) { s = prepararMes(s); achou = s.ev?.id === 'fatura'; }
    expect(achou).toBe(true);
    const r = resolverEvento(s, 2);
    expect(r.fatura['União-PP']).toBe(0);
    expect(r.magoa['União-PP']).toBeGreaterThan(10);
  });
  it('presidente da Câmara distante engaveta mais', () => {
    const s = novo();
    const perto = chanceGaveta({ ...s, rel: { ...s.rel, [s.presCamara.p]: 80 } }, 'PEC');
    const longe = chanceGaveta({ ...s, rel: { ...s.rel, [s.presCamara.p]: 20 } }, 'PEC');
    expect(longe).toBeGreaterThan(perto + 0.3);
    expect(chanceGaveta(s, 'Decreto')).toBe(0);
  });
});

describe('dificuldade', () => {
  it('assinar tudo sem estratégia não garante reeleição com nota alta', () => {
    const notas: string[] = [];
    let reeleitos = 0;
    for (let seed = 1; seed <= 12; seed++) {
      let s: EstadoJogo = prepararMes(novo(seed * 101));
      let k = seed;
      for (let g = 0; g < 60 && !s.fim; g++) {
        if (s.ev && s.evRes == null) { const i = s.ev.o.findIndex((o) => !o.cpMin || s.cp >= o.cpMin); s = resolverEvento(s, Math.max(0, i)); }
        const id = MEDIDAS[k++ % MEDIDAS.length].id;
        if (!medidaBloqueada(s, id)) { const r = assinar(s, id); s = r.s; if (r.precisaVotar) s = aplicarTramitacao(s, id, tramitar(s, M[id].ideo, M[id].tipo, id)); }
        for (const mp of mpsVencendo(s)) s = aplicarMP(s, mp.id, tramitar(s, M[mp.id].ideo, 'MPV', mp.id));
        s = avancarMes(s).s;
        if (deveTerminar(s)) { s = eleicao(s); break; }
        s = prepararMes(s);
      }
      if (s.fim?.tipo === 'eleito') reeleitos++;
      notas.push(notaFinal(s).letra);
    }
    console.log('robô sem estratégia:', notas.join(' '), `| reeleito ${reeleitos}/12`);
    expect(notas.filter((n) => n === 'S').length).toBeLessThanOrEqual(2);
  });
});
