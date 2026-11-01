import { describe, expect, it } from 'vitest';
import {
  agendaCongresso, aplicarMP, aplicarTramitacao, aplicarVeto, assinar, avancarMes, convocarCongresso, impedimento, mpTrancando, novoJogo,
  prepararMes, resolverEvento, sancionar, tramitar, tramitarEspecial, type EstadoJogo, type Tramitacao,
} from './jogo';
import { quorum } from './congresso';
import { prazoMP, proximaSessao, trancaMP, ACRESCIMOS } from './processo';
import { jogarMes } from './robo';
import { M, MEDIDAS, P, PARTIDOS } from './dados';

const novo = (seed = 777) => novoJogo({ nome: 'Teste', esp: 'centro', dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, seed);
const aprovado = (tipo: Tramitacao['tipo'], acrescimos = [] as Tramitacao['acrescimos']): Tramitacao => ({ tipo, etapas: [], aprovada: true, acrescimos, rotulo: '', favoravel: true });
const rejeitado = (tipo: Tramitacao['tipo']): Tramitacao => ({ tipo, etapas: [], aprovada: false, acrescimos: [], rotulo: '', favoravel: false });
/** Avança meses resolvendo eventos, sem assinar nada. */
function pula(s0: EstadoJogo, n: number) {
  let s = s0;
  for (let i = 0; i < n; i++) { if (s.ev && s.evRes == null) s = resolverEvento(s, s.ev.o.findIndex((o) => !o.cpMin)); s = prepararMes(avancarMes(s).s); }
  return s;
}

describe('quóruns das deliberações especiais', () => {
  it('derrubar veto exige maioria absoluta nas duas Casas (art. 66, §4º)', () => {
    expect(quorum('camara', 'VETO').minSim).toBe(257);
    expect(quorum('senado', 'VETO').minSim).toBe(41);
  });
  it('autoridade aprovada pelo Senado por maioria absoluta, em voto secreto (art. 52, III)', () => {
    expect(quorum('senado', 'SAB').minSim).toBe(41);
    expect(quorum('senado', 'SAB').secreto).toBe(true);
  });
  it('denúncia contra o presidente exige dois terços da Câmara (art. 86)', () => expect(quorum('camara', 'DEN').minSim).toBe(342));
  it('admissão do impeachment no Senado é por maioria simples', () => expect(quorum('senado', 'IMPS').maioriaSimples).toBe(true));
});

describe('calendário legislativo', () => {
  it('o prazo da MP não corre no recesso de janeiro (art. 62, §4º)', () => {
    expect(prazoMP(2)).toBe(6);
    expect(prazoMP(10)).toBe(15); // nov/27 → mar/28, pulando janeiro
    expect(trancaMP(11)).toBe(14);
  });
  it('matéria rejeitada só volta na sessão legislativa seguinte', () => {
    expect(proximaSessao(5)).toBe(13);
    expect(proximaSessao(12)).toBe(13);
    expect(proximaSessao(0)).toBe(1);
  });
  it('em janeiro só há decreto e MP; convocação extraordinária libera projetos', () => {
    let s = pula(prepararMes(novo()), 12);
    expect(s.mes).toBe(12);
    expect(impedimento(s, 'jcp')).toMatch(/recesso/i);
    expect(impedimento(s, 'ipi')).toBeNull();
    s = convocarCongresso(s);
    expect(impedimento(s, 'jcp')).toBeNull();
  });
  it('a nova legislatura toma posse em fevereiro de 2027', () => {
    const s = prepararMes(novo());
    expect(impedimento(s, 'previdencia')).toMatch(/1º de fevereiro/);
  });
  it('eleição das Mesas em fevereiro e LDO em abril', () => {
    let s = pula(prepararMes(novo()), 1);
    expect(s.ev?.id).toBe('mesa');
    s = pula(s, 2);
    expect(s.ev?.id).toBe('ldo');
    s = resolverEvento(s, 0);
    expect(s.orc.metas[1]).toBe(0);
  });
});

describe('medida provisória', () => {
  it('vale na hora, tranca a pauta depois de 45 dias e bloqueia só lei ordinária', () => {
    let s = pula(prepararMes(novo()), 1);
    s = assinar(s, 'bolsa').s;
    expect(s.vig.some((v) => v.id === 'bolsa')).toBe(true);
    expect(s.mps[0].tranca).toBe(s.mes + 2);
    s = pula(s, 2);
    expect(mpTrancando(s)?.id).toBe('bolsa');
    expect(impedimento(s, 'jcp')).toMatch(/trancada/);
    expect(impedimento(s, 'fortunas')).toBeNull(); // lei complementar
    expect(impedimento(s, 'previdencia')).toBeNull(); // PEC
  });
  it('rejeitada, perde efeito e não pode ser reeditada na mesma sessão (art. 62, §10)', () => {
    let s = pula(prepararMes(novo()), 1);
    s = assinar(s, 'bolsa').s;
    s = aplicarMP(s, 'bolsa', rejeitado('MPV'));
    expect(s.vig.some((v) => v.id === 'bolsa')).toBe(false);
    expect(impedimento(s, 'bolsa')).toMatch(/fevereiro de 2028/);
  });
  it('com emendas, vira projeto de lei de conversão e vai à sanção', () => {
    let s = pula(prepararMes(novo()), 1);
    s = assinar(s, 'bolsa').s;
    s = aplicarMP(s, 'bolsa', aprovado('MPV', [ACRESCIMOS[0]]));
    expect(s.autografos[0].tipo).toBe('PLV');
  });
});

describe('sanção e veto', () => {
  const comAcrescimo = () => {
    let s = pula(prepararMes(novo()), 1);
    s = assinar(s, 'jcp').s;
    return aplicarTramitacao(s, 'jcp', aprovado('PL', [ACRESCIMOS.find((d) => d.id === 'piso')!]));
  };
  it('projeto aprovado só vale depois da sanção', () => {
    const s = comAcrescimo();
    expect(s.vig.some((v) => v.id === 'jcp')).toBe(false);
    expect(s.autografos).toHaveLength(1);
    const s2 = sancionar(s, s.autografos[0].n, [], false, 'interesse');
    expect(s2.vig.some((v) => v.id === 'jcp')).toBe(true);
  });
  it('PEC é promulgada pelas Mesas, sem sanção', () => {
    let s = pula(prepararMes(novo()), 1);
    s = assinar(s, 'reeleicao').s;
    s = aplicarTramitacao(s, 'reeleicao', aprovado('PEC'));
    expect(s.vig.some((v) => v.id === 'reeleicao')).toBe(true);
    expect(s.autografos).toHaveLength(0);
  });
  it('veto parcial vai ao Congresso; derrubado, o trecho entra em vigor', () => {
    let s = comAcrescimo();
    const pessoal0 = s.econ.despesaEstrutural.pessoal;
    s = sancionar(s, s.autografos[0].n, ['piso'], false, 'inconst');
    expect(s.vetos).toHaveLength(1);
    expect(s.econ.despesaEstrutural.pessoal).toBeCloseTo(pessoal0, 6);
    s = aplicarVeto(s, s.vetos[0].n, { ...aprovado('VETO'), rotulo: 'VETO DERRUBADO', favoravel: false });
    expect(s.econ.despesaEstrutural.pessoal).toBeGreaterThan(pessoal0);
    expect(s.contestaveis.length).toBe(1); // trecho inconstitucional pode ser levado ao STF
  });
  it('sem decisão, vale a sanção tácita (art. 66, §3º)', () => {
    let s = comAcrescimo();
    if (s.ev && s.evRes == null) s = resolverEvento(s, 0);
    s = prepararMes(avancarMes(s).s);
    expect(s.autografos).toHaveLength(1); // ainda dentro do prazo
    if (s.ev && s.evRes == null) s = resolverEvento(s, s.ev.o.findIndex((o) => !o.cpMin));
    s = avancarMes(s).s;
    expect(s.autografos).toHaveLength(0);
    expect(s.vig.some((v) => v.id === 'jcp')).toBe(true);
  });
  it('veto com prazo vencido entra na pauta da sessão conjunta', () => {
    let s = comAcrescimo();
    s = sancionar(s, s.autografos[0].n, ['piso'], false, 'interesse');
    s = pula(s, 3);
    let pautado = false;
    for (let i = 0; i < 6 && !pautado; i++) { pautado = agendaCongresso(s).itens.some((x) => x.k === 'veto'); s = pula(s, 1); }
    expect(pautado).toBe(true);
  });
});

describe('órgãos', () => {
  it('PGR em dezembro de 2027 e vaga no STF em abril de 2028 abrem indicações', () => {
    let s = pula(prepararMes(novo()), 11);
    expect(s.indicacoes.some((i) => i.cargo === 'PGR')).toBe(true);
    s = pula(s, 4);
    expect(s.indicacoes.some((i) => i.cargo === 'STF')).toBe(true);
    expect(s.stf.filter((m) => m.vaga)).toHaveLength(1);
  });
  it('sabatina no Senado é votação só dos senadores', () => {
    const s = novo();
    const t = tramitarEspecial(s, 'SAB', 0, 0.4);
    expect(t.etapas.filter((e) => e.r).every((e) => e.r!.casa === 'senado')).toBe(true);
  });
  it('PEC passa por dois turnos em cada Casa', () => {
    let s = pula(prepararMes(novo()), 1);
    s.rel = Object.fromEntries(Object.keys(s.rel).map((k) => [k, 95]));
    const t = tramitar(s, 0, 'PEC');
    const turnos = t.etapas.filter((e) => e.r);
    if (t.aprovada) expect(turnos.length).toBeGreaterThanOrEqual(4);
  });
  it('mandato completo com o robô passa por sanções, vetos, STF e TCU sem quebrar', () => {
    const resumo = { vetos: 0, acoes: 0, pareceres: 0, leis: 0, indicacoes: 0 };
    for (const seed of [11, 22, 33]) {
      let s = prepararMes(novo(seed));
      let k = seed;
      const vistos = new Set<number>();
      for (let g = 0; g < 60 && !s.fim; g++) {
        s.vetos.forEach((v) => vistos.add(v.n));
        s = jogarMes(s, MEDIDAS[k++ % MEDIDAS.length].id, { vetaAcrescimos: g % 2 === 0 });
      }
      resumo.vetos += vistos.size; resumo.acoes += s.seq; resumo.pareceres += s.tcu.pareceres.length; resumo.leis += s.leis.length;
      resumo.indicacoes += s.stf.filter((m) => m.voce).length;
      expect(s.fim).not.toBeNull();
      for (const [kk, v] of Object.entries(s.econ)) if (typeof v === 'number') expect(Number.isFinite(v), kk).toBe(true);
      if (s.fim?.tipo !== 'impeachment') expect(s.tcu.pareceres.length).toBe(3);
    }
    console.log('instituições em 3 mandatos:', JSON.stringify(resumo));
    expect(resumo.vetos).toBeGreaterThan(0);
  });
  it('medida derrubada no STF não pode ser reeditada', () => {
    const s = novo();
    s.bloq.iof = 999;
    expect(impedimento(s, 'iof')).toMatch(/inconstitucional/);
    expect(M.iof.tipo).toBe('Decreto');
  });
});

describe('mandato de 48 meses e modos de início', () => {
  const base = { nome: 'Teste', dif: 'normal' as const, comp: ['inflacao', 'pib', 'divida'] as ('inflacao' | 'pib' | 'divida')[] };
  it('a chapa eleita em 2026 começa com o PT, vice do PSB e sem direito a nova reeleição', () => {
    const s = novoJogo({ ...base, modo: 'eleito' }, 5);
    expect(s.partido).toBe('PT');
    expect(s.vice.partido).toBe('PSB');
    expect(s.coligacao).toEqual(expect.arrayContaining(['PT', 'PSB', 'PDT', 'PSOL-Rede']));
    expect(s.podeReeleger).toBe(false);
    expect(Object.values(s.min)).toContain('MDB');
  });
  it('a chapa derrotada começa com o PL e pode tentar a reeleição', () => {
    const s = novoJogo({ ...base, modo: 'derrotado' }, 5);
    expect(s.partido).toBe('PL');
    expect(s.podeReeleger).toBe(true);
  });
  it('personagem próprio escolhe partido, vice e coligação', () => {
    const s = novoJogo({ ...base, modo: 'livre', partido: 'MDB', vice: { nome: 'Ana Souza', partido: 'PSD' }, coligacao: ['Republicanos'] }, 5);
    expect(s.partido).toBe('MDB');
    expect(s.vice).toEqual({ nome: 'Ana Souza', partido: 'PSD' });
    expect(s.coligacao).toEqual(['MDB', 'PSD', 'Republicanos']);
    expect(s.rel.Republicanos).toBeGreaterThan(novoJogo({ ...base, modo: 'livre', partido: 'MDB' }, 5).rel.Republicanos);
  });
  it('o Congresso tem 513 deputados e 81 senadores, com as bancadas eleitas em 2026', () => {
    expect(PARTIDOS.reduce((a, p) => a + p.cad, 0)).toBe(513);
    expect(PARTIDOS.reduce((a, p) => a + p.sen, 0)).toBe(81);
    expect(P.PL.cad).toBe(121);
    expect(P.PL.sen).toBe(29);
    expect(P.PT.cad).toBe(88);
  });
  it('o mandato dura 48 meses, com eleição em outubro de 2030 e transição até dezembro', () => {
    let s = prepararMes(novoJogo({ ...base, modo: 'eleito', dif: 'facil' }, 91));
    let k = 0;
    let urnaEm = -1;
    for (let g = 0; g < 60 && !s.fim; g++) {
      s = jogarMes(s, MEDIDAS[k++ % MEDIDAS.length].id);
      if (s.urna && urnaEm < 0) urnaEm = s.mes;
    }
    if (s.fim?.tipo !== 'impeachment') {
      expect(urnaEm).toBe(46);
      expect(s.mes).toBe(48);
      expect(s.urna?.sucessor).toBe(true);
    }
  });
});
