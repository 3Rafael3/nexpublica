import { describe, expect, it } from 'vitest';
import {
  ajustarAliquota, ajustarDotacao, aplicarMP, aplicarTramitacao, assinar, avancarMes, deveTerminar, eleicao, emendas,
  medidaBloqueada, mpsVencendo, notaFinal, novoJogo, prepararMes, resolverEvento, sancionar, tramitar, type EstadoJogo,
} from './jogo';
import { M, MEDIDAS, PARTIDOS } from './dados';
import { quorum, votar, geraDeputados } from './congresso';
import { Rng } from './rng';

const novo = (esp: 'esq' | 'centro' | 'dir' = 'centro') => novoJogo({ nome: 'Teste', esp, dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, 777);

/** Joga um mandato inteiro com escolhas simples e devolve o estado final. */
function jogaMandato(esp: 'esq' | 'centro' | 'dir', escolheMedida: (s: EstadoJogo) => string | null): EstadoJogo {
  let s = prepararMes(novo(esp));
  for (let guarda = 0; guarda < 60 && !s.fim; guarda++) {
    if (s.ev && s.evRes == null) {
      const i = s.ev.o.findIndex((o) => !o.cpMin || s.cp >= o.cpMin);
      s = resolverEvento(s, Math.max(0, i));
    }
    const id = escolheMedida(s);
    if (id && !medidaBloqueada(s, id)) {
      const r = assinar(s, id);
      s = r.s;
      if (r.precisaVotar) s = aplicarTramitacao(s, id, tramitar(s, M[id].ideo, M[id].tipo, id));
    }
    for (const mp of mpsVencendo(s)) s = aplicarMP(s, mp.id, tramitar(s, M[mp.id].ideo, 'MPV', mp.id));
    const r = avancarMes(s);
    s = r.s;
    if (deveTerminar(s)) { s = eleicao(s); break; }
    s = prepararMes(s);
  }
  return s;
}

describe('quóruns constitucionais', () => {
  it('PEC exige três quintos nas duas Casas', () => {
    expect(quorum('camara', 'PEC').minSim).toBe(308);
    expect(quorum('senado', 'PEC').minSim).toBe(49);
    expect(quorum('camara', 'PEC').turnos).toBe(2);
  });
  it('lei complementar exige maioria absoluta', () => {
    expect(quorum('camara', 'PLP').minSim).toBe(257);
    expect(quorum('senado', 'PLP').minSim).toBe(41);
  });
  it('lei ordinária passa por maioria simples dos presentes', () => {
    expect(quorum('camara', 'PL').maioriaSimples).toBe(true);
  });
  it('impeachment exige 342 deputados e 54 senadores', () => {
    expect(quorum('camara', 'IMP').minSim).toBe(342);
    expect(quorum('senado', 'IMP').minSim).toBe(54);
  });
  it('a Câmara tem 513 deputados e o Senado 81, três por estado', () => {
    expect(geraDeputados(1).length).toBe(513);
    expect(PARTIDOS.reduce((a, p) => a + p.sen, 0)).toBe(81);
  });
  it('maioria simples: aprova com menos de 257 votos sim se houver mais sim que não', () => {
    const dep = geraDeputados(5);
    const rel = Object.fromEntries(PARTIDOS.map((p) => [p.id, 55]));
    const r = votar('camara', dep, 0, 'PL', { rel, aprov: 40 }, new Rng(3));
    expect(r.aprovada).toBe(r.sim > r.nao && 513 - r.ausentes >= 257);
  });
});

describe('mandato completo', () => {
  it('termina em eleição ou impeachment, sem NaN, para três campos políticos', () => {
    for (const esp of ['esq', 'centro', 'dir'] as const) {
      let k = 0;
      const s = jogaMandato(esp, () => MEDIDAS[k++ % MEDIDAS.length].id);
      expect(s.fim).not.toBeNull();
      expect(Number.isFinite(s.op.aprov)).toBe(true);
      expect(Number.isFinite(s.econ.dbgg)).toBe(true);
      const n = notaFinal(s);
      console.log(esp, s.fim, `aprov ${s.op.aprov.toFixed(1)} | PIB ${s.econ.crescimento.toFixed(2)} | IPCA ${s.econ.ipca.toFixed(2)} | dívida ${s.econ.dbgg.toFixed(1)} | nota ${n.nota} ${n.letra} | aprovadas ${s.st.aprovadas}`);
    }
  });
  it('o estado sobrevive a JSON (persistência no banco)', () => {
    const s = avancarMes(novo()).s;
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });
});

describe('regras de decreto', () => {
  it('aumento de IPI só vale depois da noventena', () => {
    const s = ajustarAliquota(novo(), 'ipi', 1.2);
    expect(s.pol.aliquota.ipi).toBe(1);
    expect(s.pend.some((p) => p.ef.aliquota?.ipi)).toBe(true);
  });
  it('corte de IOF vale na hora', () => {
    const s = ajustarAliquota(novo(), 'iof', 0.9);
    expect(s.pol.aliquota.iof).toBe(0.9);
  });
  it('saúde não pode ficar abaixo do piso constitucional', () => {
    const s = ajustarDotacao(novo(), 'saude', 0.8);
    expect(s.pol.dotacao.saude).toBe(1);
  });
  it('decreto não mexe em Imposto de Renda', () => {
    const s = ajustarAliquota(novo(), 'ir', 1.2);
    expect(s.pol.aliquota.ir).toBe(1);
  });
  it('aumento de IR aprovado em lei só vale em janeiro', () => {
    let s = novo();
    const r = votar('camara', geraDeputados(1), 0, 'PL', { rel: s.rel, aprov: 60 }, new Rng(1));
    s = aplicarTramitacao(assinar(s, 'jcp').s, 'jcp', { tipo: 'PL', etapas: [{ nome: 'Câmara', casa: 'camara', r, ok: true }], aprovada: true, acrescimos: [], rotulo: 'APROVADA', favoravel: true });
    s = sancionar(s, s.autografos[0].n, [], false, 'interesse');
    expect(s.pol.aliquota.ir).toBe(1);
    expect(s.pend.find((p) => p.ef.aliquota?.ir)?.mes).toBe(12);
  });
  it('emendas custam capital político e melhoram a relação', () => {
    const s0 = novo();
    const s = emendas(s0, 'União-PP');
    expect(s.cp).toBe(s0.cp - 5);
    expect(s.rel['União-PP']).toBeGreaterThan(s0.rel['União-PP']);
  });
});
