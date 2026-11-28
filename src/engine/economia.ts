/**
 * Motor econômico da NEXPÚBLICA.
 *
 * Modelo mensal, determinístico mais ruído controlado, com cinco blocos ligados entre si:
 *  1. Atividade: hiato do produto e PIB potencial (curva IS + acumulação de capital).
 *  2. Preços: inflação puxada por expectativas, hiato, câmbio e choques (curva de Phillips).
 *  3. Juros: o Copom segue uma regra de Taylor com suavização; o presidente só pressiona.
 *  4. Contas públicas: receita e despesa por rubrica, juros sobre a dívida, dinâmica da dívida.
 *  5. Setor externo: câmbio, balança comercial, transações correntes e reservas.
 *
 * Cada mês o motor devolve, além do novo estado, a DECOMPOSIÇÃO das causas de inflação e atividade,
 * para que a interface explique por que cada número se moveu.
 */
import { Rng, RngNeutro, clamp } from './rng';
import { DADO } from './fontes';

export const RECEITAS = ['ir', 'contrib', 'previd', 'ipi', 'iof', 'importacao', 'outras'] as const;
export const DESPESAS = ['previdencia', 'pessoal', 'saude', 'educacao', 'bolsa', 'assistencia', 'investimento', 'outras'] as const;
export type ReceitaId = (typeof RECEITAS)[number];
export type DespesaId = (typeof DESPESAS)[number];

export const NOME_RECEITA: Record<ReceitaId, string> = {
  ir: 'Imposto de Renda', contrib: 'CBS e CSLL', previd: 'Contribuição previdenciária', ipi: 'Imposto Seletivo e IPI da Zona Franca', iof: 'IOF',
  importacao: 'Imposto de Importação', outras: 'Royalties, dividendos e outras',
};
export const NOME_DESPESA: Record<DespesaId, string> = {
  previdencia: 'Previdência (INSS)', pessoal: 'Pessoal e encargos', saude: 'Saúde', educacao: 'Educação', bolsa: 'Bolsa Família',
  assistencia: 'BPC e assistência', investimento: 'Investimento público', outras: 'Custeio e outras',
};

/** Receita e despesa da União em % do PIB, calibradas para reproduzir o primário de 12 meses de ago/2026. */
const RECEITA_BASE: Record<ReceitaId, number> = { ir: 5.4, contrib: 4.9, previd: 5.5, ipi: 0.55, iof: 0.6, importacao: 0.55, outras: 1.6 };
const DESPESA_BASE: Record<DespesaId, number> = { previdencia: 8.3, pessoal: 3.1, saude: 1.75, educacao: 1.45, bolsa: 1.3, assistencia: 1.05, investimento: 0.6, outras: 2.4 };

/**
 * Multiplicador fiscal de cada rubrica sobre a demanda (efeito no hiato por 1 p.p. do PIB).
 * Receita: efeito de aumentar a carga. Despesa: efeito de gastar mais.
 */
const MULT_RECEITA: Record<ReceitaId, number> = { ir: 0.35, contrib: 0.55, previd: 0.5, ipi: 0.6, iof: 0.45, importacao: 0.25, outras: 0.1 };
const MULT_DESPESA: Record<DespesaId, number> = { previdencia: 0.5, pessoal: 0.45, saude: 0.6, educacao: 0.6, bolsa: 0.85, assistencia: 0.8, investimento: 1.0, outras: 0.4 };

/** Elasticidade da arrecadação à alíquota (abaixo de 1: parte da alta vira evasão e menor base). */
const ELAST_ALIQ: Record<ReceitaId, number> = { ir: 0.75, contrib: 0.85, previd: 0.8, ipi: 0.8, iof: 0.9, importacao: 0.6, outras: 1 };

export interface Politica {
  /** Multiplicador da alíquota efetiva de cada tributo (1 = alíquota atual). */
  aliquota: Record<ReceitaId, number>;
  /** Multiplicador da dotação de cada despesa (1 = orçamento atual). */
  dotacao: Record<DespesaId, number>;
  /** Regra de reajuste do salário mínimo. */
  regraMinimo: 'atual' | 'inflacao' | 'ganhoReal3';
  /** Banco Central autônomo (LC 179/2021). Revogar exige lei complementar. */
  bcAutonomo: boolean;
  /** Meta de inflação fixada pelo CMN (% a.a.). */
  meta: number;
  /** Selic pedida pelo presidente para a próxima reunião (null = sem pedido). Sem autonomia, vira a decisão. */
  pedidoSelic: number | null;
  /** Venda de reservas sugerida para este mês (US$ bi). */
  vendaReservas: number;
}

export interface CausasInflacao { expectativas: number; atividade: number; cambio: number; choques: number; impostos: number; fiscal: number }
export interface CausasAtividade { juros: number; fiscal: number; confianca: number; mundo: number; choques: number }

export interface Economia {
  mes: number;
  // atividade
  hiato: number;
  hiatoHist: number[]; // últimos 12 meses, para o crescimento em 12 meses
  potencial: number;
  crescimento: number;
  pibNominal: number; // R$ bi, 12 meses
  fbcf: number; // investimento total, % do PIB
  ajustePotencial: number; // reformas e capital público acumulado (p.p.)
  // preços e juros
  ipca: number;
  expectativa: number;
  selic: number;
  neutroReal: number;
  taxaImplicita: number;
  credibilidadeBC: number; // 0–100
  // câmbio e externo
  cambio: number;
  cambio12: number[];
  risco: number; // prêmio de risco em pontos-base (simulado)
  commodities: number; // índice, 100 = nível de 2026
  reservas: number;
  balanca: number; // US$ bi, 12 meses
  transacoes: number; // % do PIB
  idp: number; // % do PIB
  // trabalho e renda
  desemprego: number;
  desempregoNatural: number;
  informalidade: number;
  rendaMedia: number; // R$ de 2026
  salarioMinimo: number; // R$ correntes
  // contas públicas (% do PIB, 12 meses)
  receita: Record<ReceitaId, number>;
  despesa: Record<DespesaId, number>;
  despesaEstrutural: Record<DespesaId, number>; // base que evolui com envelhecimento e salário mínimo
  residualFiscal: number; // estados, municípios e estatais
  primario: number;
  juros: number;
  nominal: number;
  dbgg: number;
  dbgg12: number[]; // dívida bruta dos últimos 12 meses
  dlsp: number;
  metaPrimario: number;
  // choques transitórios
  choqueOferta: number;
  choqueDemanda: number;
  choqueCambio: number;
  confianca: number; // 0–100, confiança de empresários e consumidores
  // efeitos com defasagem (obras, reformas, noventena)
  pendentes: Pendente[];
  // decomposição do último mês
  causasInflacao: CausasInflacao;
  causasAtividade: CausasAtividade;
  ultimoCopom: { mes: number; de: number; para: number; motivo: string } | null;
}

export interface Pendente {
  mes: number;
  potencial?: number;
  receita?: Partial<Record<ReceitaId, number>>;
  despesa?: Partial<Record<DespesaId, number>>;
  oferta?: number;
  rotulo: string;
}

/** Calendário do Copom: oito reuniões por ano (meses 0–11). */
export const MESES_COPOM = [0, 2, 4, 5, 6, 8, 10, 11];
export const FED = 4.0; // juro de referência externo, % a.a. (hipótese do cenário)

/** Trajetória de metas de primário usada no cenário (% do PIB), na linha do arcabouço fiscal. */
export const META_PRIMARIO: Record<number, number> = { 2027: 0.5, 2028: 1.0, 2029: 1.0, 2030: 1.0 };
/**
 * O jogo acompanha o primário do setor público consolidado. A meta da LDO vale para o governo central e
 * desconta exceções legais (precatórios, estatais, governos regionais): 1,12 ponto de diferença no ponto de partida.
 */
export const AJUSTE_META = 1.12;
export const primarioMeta = (e: { primario: number }) => e.primario + AJUSTE_META;

export const politicaInicial = (): Politica => ({
  aliquota: Object.fromEntries(RECEITAS.map((r) => [r, 1])) as Record<ReceitaId, number>,
  dotacao: Object.fromEntries(DESPESAS.map((d) => [d, 1])) as Record<DespesaId, number>,
  regraMinimo: 'atual',
  bcAutonomo: true,
  meta: 3.0,
  pedidoSelic: null,
  vendaReservas: 0,
});

export function economiaInicial(): Economia {
  const receita = { ...RECEITA_BASE };
  const despesa = { ...DESPESA_BASE };
  const somaR = Object.values(receita).reduce((a, b) => a + b, 0);
  const somaD = Object.values(despesa).reduce((a, b) => a + b, 0);
  const primario = DADO.primario.valor;
  return {
    mes: 0,
    hiato: 0.6,
    hiatoHist: Array(12).fill(0.8),
    potencial: 1.95,
    crescimento: 1.8,
    pibNominal: 13_400, // derivado: dívida bruta em R$ dividida pela razão dívida/PIB de ago/2026
    fbcf: 17.0,
    ajustePotencial: 0,
    ipca: DADO.ipca.valor,
    expectativa: 4.1,
    selic: DADO.selic.valor,
    neutroReal: 5.5,
    taxaImplicita: 12.8,
    credibilidadeBC: 70,
    cambio: DADO.cambio.valor,
    cambio12: Array(12).fill(5.3),
    risco: 160,
    commodities: 100,
    reservas: DADO.reservas.valor,
    balanca: 68,
    transacoes: DADO.transacoes.valor,
    idp: DADO.idp.valor,
    desemprego: DADO.desemprego.valor,
    desempregoNatural: 5.9,
    informalidade: DADO.informalidade.valor,
    rendaMedia: DADO.renda.valor,
    salarioMinimo: DADO.salarioMinimo.valor,
    receita,
    despesa,
    despesaEstrutural: { ...despesa },
    residualFiscal: primario - (somaR - somaD),
    primario,
    juros: DADO.juros.valor,
    nominal: DADO.nominal.valor,
    dbgg: DADO.dbgg.valor,
    dlsp: DADO.dlsp.valor,
    metaPrimario: META_PRIMARIO[2027],
    choqueOferta: 0,
    choqueDemanda: 0,
    choqueCambio: 0,
    confianca: 50,
    pendentes: [],
    causasInflacao: { expectativas: 4.1, atividade: 0, cambio: 0, choques: 0, impostos: 0, fiscal: 0 },
    causasAtividade: { juros: 0, fiscal: 0, confianca: 0, mundo: 0, choques: 0 },
    ultimoCopom: null,
    dbgg12: Array(12).fill(78.6),
  };
}

const soma = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
export const ano = (mes: number) => 2027 + Math.floor(mes / 12);

/** Receita efetiva de cada tributo dado o ciclo, as alíquotas e as commodities. */
function calculaReceita(e: Economia, p: Politica): Record<ReceitaId, number> {
  const ciclo = 1 + 0.012 * e.hiato;
  const r = {} as Record<ReceitaId, number>;
  for (const k of RECEITAS) {
    const aliq = Math.pow(p.aliquota[k], ELAST_ALIQ[k]);
    let v = RECEITA_BASE[k] * aliq;
    if (k === 'ir' || k === 'contrib' || k === 'ipi' || k === 'iof') v *= ciclo;
    if (k === 'previd') v *= 1 - 0.006 * (e.informalidade - 37.5); // informalidade corrói a base
    if (k === 'importacao') v *= 1 + 0.01 * e.hiato + 0.004 * ((e.cambio - 5.2) / 5.2) * 100;
    if (k === 'outras') v *= 1 + 0.004 * (e.commodities - 100);
    r[k] = v;
  }
  return r;
}

/** Impulso fiscal sobre a demanda: diferença entre o fiscal corrente e o de base, pesada pelos multiplicadores. */
function impulsoFiscal(e: Economia): number {
  let x = 0;
  for (const k of DESPESAS) x += MULT_DESPESA[k] * (e.despesa[k] - DESPESA_BASE[k]);
  for (const k of RECEITAS) x -= MULT_RECEITA[k] * (e.receita[k] - RECEITA_BASE[k]);
  return x;
}

export interface ResultadoMes {
  economia: Economia;
  copom: Economia['ultimoCopom'];
  eventos: string[];
}

/**
 * Avança a economia um mês. Função pura: não altera `e0`.
 * `rng` traz o ruído; nas projeções usa-se o gerador neutro.
 */
export function passoEconomia(e0: Economia, p: Politica, rng: Rng): ResultadoMes {
  const e: Economia = structuredClone(e0);
  const eventos: string[] = [];
  e.mes += 1;
  const mesAno = e.mes % 12;

  // 0. Efeitos com defasagem que vencem agora
  const vencem = e.pendentes.filter((x) => x.mes <= e.mes);
  e.pendentes = e.pendentes.filter((x) => x.mes > e.mes);
  for (const x of vencem) {
    if (x.potencial) e.ajustePotencial += x.potencial;
    if (x.oferta) e.choqueOferta += x.oferta;
    if (x.despesa) for (const [k, v] of Object.entries(x.despesa)) e.despesaEstrutural[k as DespesaId] += v!;
    eventos.push(x.rotulo);
  }

  // 1. Contas públicas: despesa segue a estrutural vezes a dotação; receita segue alíquotas e ciclo
  for (const k of DESPESAS) e.despesa[k] = e.despesaEstrutural[k] * p.dotacao[k];
  e.receita = calculaReceita(e, p);
  e.primario = soma(e.receita) - soma(e.despesa) + e.residualFiscal;
  const impulso = impulsoFiscal(e);

  // 2. Risco e confiança
  const trajDivida = e.dbgg - e.dbgg12[0];
  const riscoAlvo =
    144 +
    12 * Math.max(0, trajDivida - 2) +
    22 * Math.max(0, e.metaPrimario - primarioMeta(e) - 0.25) +
    35 * Math.max(0, e.expectativa - p.meta - 1) +
    (p.bcAutonomo ? 0 : 90) +
    0.5 * (70 - e.credibilidadeBC);
  e.risco = clamp(e.risco + 0.15 * (riscoAlvo - e.risco) + 6 * rng.normal(), 60, 900);
  const confAlvo = 50 - 0.06 * (e.risco - 160) - 1.2 * (e.desemprego - 6) - 1.5 * Math.max(0, e.ipca - 4.5) + 4 * e.hiato;
  e.confianca = clamp(e.confianca + 0.2 * (confAlvo - e.confianca) + 1.2 * rng.normal(), 5, 95);

  // 3. Atividade: hiato do produto (curva IS)
  const jurosReal = e.selic - e.expectativa;
  const cAtiv: CausasAtividade = {
    juros: -0.22 * (jurosReal - e.neutroReal),
    fiscal: impulso,
    confianca: 0.03 * (e.confianca - 50),
    mundo: 0.025 * (e.commodities - 100),
    choques: e.choqueDemanda,
  };
  const hiatoAlvo = cAtiv.juros + cAtiv.fiscal + cAtiv.confianca + cAtiv.mundo + cAtiv.choques;
  e.hiato = clamp(e.hiato + 0.06 * (hiatoAlvo - e.hiato) + 0.12 * rng.normal(), -8, 6);
  e.causasAtividade = cAtiv;

  // 4. Investimento e PIB potencial
  const fbcfAlvo = 17.4 - 0.18 * (jurosReal - 5) - 0.006 * (e.risco - 160) + 1.6 * (e.despesa.investimento - DESPESA_BASE.investimento) + 0.03 * (e.confianca - 50);
  e.fbcf = clamp(e.fbcf + 0.05 * (fbcfAlvo - e.fbcf), 12, 26);
  const potAlvo = 0.6 + 0.08 * e.fbcf - 0.015 * (e.informalidade - 37.5) + e.ajustePotencial;
  e.potencial = clamp(e.potencial + 0.04 * (potAlvo - e.potencial), -1, 5);

  e.hiatoHist = [...e.hiatoHist.slice(1), e.hiato];
  e.crescimento = e.potencial + (e.hiato - e0.hiatoHist[0]);

  // 5. Câmbio
  const diferencial = e.selic - FED;
  const cambioAlvo =
    5.2 * Math.exp(0.0011 * (e.risco - 160) - 0.018 * (diferencial - 9.75) - 0.003 * (e.commodities - 100) + e.choqueCambio);
  e.cambio = clamp(e.cambio + 0.15 * (cambioAlvo - e.cambio) + 0.07 * rng.normal(), 3, 15);
  // Intervenção: venda de reservas segura o câmbio e reduz o estoque
  let venda = 0;
  if (p.vendaReservas > 0) venda = Math.min(p.vendaReservas, Math.max(0, e.reservas - 150));
  const saltoCambio = (e.cambio - e0.cambio) / e0.cambio;
  if (p.bcAutonomo && saltoCambio > 0.05 && venda === 0) {
    venda = Math.min(20, Math.max(0, e.reservas - 200));
    if (venda > 0) eventos.push(`Banco Central vende US$ ${venda.toFixed(0)} bi das reservas para conter a alta do dólar`);
  }
  if (venda > 0) {
    e.cambio *= 1 - 0.0012 * venda;
    e.reservas -= venda;
    e.dbgg -= ((venda * e.cambio) / e.pibNominal) * 100 * 0.9; // reais absorvidos reduzem as compromissadas
  }
  e.reservas += 0.25; // rendimento das reservas
  const cambio12Antes = e.cambio12[0];
  e.cambio12 = [...e.cambio12.slice(1), e.cambio];

  // 6. Expectativas e inflação (curva de Phillips)
  const desancoragem = 0.004 * (e.risco - 160) + (p.bcAutonomo ? 0 : 0.8) + 0.02 * (70 - e.credibilidadeBC);
  e.expectativa = clamp(e.expectativa + 0.07 * (0.45 * e.ipca + 0.55 * p.meta + desancoragem - e.expectativa), -1, 30);
  const impostoPreco =
    0.35 * (e.receita.ipi - RECEITA_BASE.ipi) / RECEITA_BASE.ipi * 2 +
    0.4 * (p.aliquota.importacao - 1) * 2 +
    0.25 * (p.aliquota.contrib - 1) * 2;
  const cInf: CausasInflacao = {
    expectativas: e.expectativa,
    atividade: 0.35 * e.hiato,
    cambio: 0.1 * ((e.cambio - cambio12Antes) / cambio12Antes) * 100,
    choques: e.choqueOferta,
    impostos: impostoPreco,
    fiscal: 0.15 * Math.max(0, impulso),
  };
  const ipcaAlvo = cInf.expectativas + cInf.atividade + cInf.cambio + cInf.choques + cInf.impostos + cInf.fiscal;
  e.ipca = clamp(e.ipca + 0.11 * (ipcaAlvo - e.ipca) + 0.05 * rng.normal(), -3, 60);
  e.causasInflacao = cInf;

  // 7. Copom
  let copom: Economia['ultimoCopom'] = null;
  if (MESES_COPOM.includes(mesAno)) {
    const taylor = e.neutroReal + e.expectativa + 1.5 * (e.expectativa - p.meta) + 0.5 * e.hiato + 0.3 * (e.ipca - p.meta);
    let para: number;
    let motivo: string;
    if (!p.bcAutonomo && p.pedidoSelic !== null) {
      para = clamp(p.pedidoSelic, 2, 30);
      motivo = 'Decisão do Planalto, sem autonomia do Banco Central';
      e.credibilidadeBC = clamp(e.credibilidadeBC - Math.max(0, (taylor - para) * 6), 0, 100);
    } else {
      let passo = clamp(Math.round(((taylor - e.selic) * 0.25) / 0.25) * 0.25, -0.75, 0.75);
      if (p.pedidoSelic !== null && p.bcAutonomo) {
        // Pressão pública: o BC raramente cede e a credibilidade sofre se cede
        const pede = Math.sign(p.pedidoSelic - e.selic);
        if (pede !== 0 && rng.next() < 0.25) {
          passo += 0.25 * pede;
          e.credibilidadeBC = clamp(e.credibilidadeBC - 6, 0, 100);
        }
      }
      para = clamp(e.selic + passo, 2, 30);
      motivo =
        passo < 0 ? 'Inflação e expectativas permitem afrouxar' : passo > 0 ? 'Inflação e expectativas acima da meta' : 'Cenário pede cautela';
    }
    copom = { mes: e.mes, de: e.selic, para, motivo };
    e.selic = para;
    e.ultimoCopom = copom;
  }
  e.credibilidadeBC = clamp(e.credibilidadeBC + 0.05 * ((p.bcAutonomo ? 75 : 40) - e.credibilidadeBC) - 0.3 * Math.max(0, e.ipca - p.meta - 1.5), 0, 100);

  // 8. Mercado de trabalho (lei de Okun) e renda
  const desempAlvo = e.desempregoNatural - 0.55 * e.hiato;
  e.desemprego = clamp(e.desemprego + 0.18 * (desempAlvo - e.desemprego) + 0.04 * rng.normal(), 2.5, 25);
  const informalAlvo = 37.5 + 0.45 * (e.desemprego - 5.3) + 6 * (p.aliquota.previd - 1);
  e.informalidade = clamp(e.informalidade + 0.04 * (informalAlvo - e.informalidade), 25, 55);
  e.rendaMedia *= 1 + (0.6 * e.crescimento + 0.35 * (e.desempregoNatural - e.desemprego) - 0.3 * Math.max(0, e.ipca - 4)) / 1200;

  // 9. Salário mínimo, em janeiro, e efeito sobre Previdência e BPC
  if (mesAno === 0) {
    const inpc = e.ipca;
    const real = p.regraMinimo === 'inflacao' ? 0 : p.regraMinimo === 'ganhoReal3' ? 3 : clamp(e0.crescimento, 0, 2.5);
    e.salarioMinimo = Math.round(e.salarioMinimo * (1 + (inpc + real) / 100));
    const excesso = real - e.crescimento;
    e.despesaEstrutural.previdencia *= 1 + (0.45 * excesso) / 100;
    e.despesaEstrutural.assistencia *= 1 + (0.9 * excesso) / 100;
    e.despesaEstrutural.previdencia += 0.12; // envelhecimento da população
    e.metaPrimario = META_PRIMARIO[ano(e.mes)] ?? 1.0;
    eventos.push(`Salário mínimo de ${ano(e.mes)}: R$ ${e.salarioMinimo.toLocaleString('pt-BR')}`);
  }

  // 10. Juros da dívida e dinâmica da dívida
  // Juro médio da dívida: parte segue a Selic, parte é prefixada/indexada e carrega expectativa de inflação e prêmio de risco.
  // 40% pós-fixada (Selic), 30% atrelada ao IPCA efetivo, 30% prefixada (expectativa mais prêmio de risco).
  e.taxaImplicita += 0.1 * (0.4 * e.selic + 0.3 * (e.ipca + 6.2) + 0.3 * (e.expectativa + 7.6) + 0.03 * (e.risco - 160) - e.taxaImplicita);
  e.juros = (e.dlsp * e.taxaImplicita) / 100;
  e.nominal = e.primario - e.juros;
  const gNominal = e.crescimento + e.ipca;
  e.dbgg += (-e.nominal * 0.8 - (e.dbgg * gNominal) / 100) / 12;
  e.pibNominal *= 1 + gNominal / 1200;
  const reservasPct = ((e.reservas * e.cambio) / e.pibNominal) * 100;
  e.dlsp = e.dbgg - reservasPct + 0.7;
  e.dbgg12 = [...e.dbgg12.slice(1), e.dbgg];

  // 11. Setor externo
  const depreciacao = ((e.cambio - 5.2) / 5.2) * 100;
  const balancaAlvo = 68 + 1.1 * depreciacao - 6 * e.hiato + 0.7 * (e.commodities - 100) - 25 * (p.aliquota.importacao - 1) * -1;
  e.balanca += 0.1 * (balancaAlvo - e.balanca);
  const pibUsd = e.pibNominal / e.cambio;
  e.transacoes = ((e.balanca - 130) / pibUsd) * 100;
  e.idp = clamp(3.6 - 0.004 * (e.risco - 160) + 0.03 * (e.confianca - 50), 0.5, 6);

  // 12. Commodities e choques se dissipam
  e.commodities = clamp(e.commodities + 0.06 * (100 - e.commodities) + 2.2 * rng.normal(), 50, 180);
  e.choqueOferta *= 0.85;
  e.choqueDemanda *= 0.8;
  e.choqueCambio *= 0.8;

  return { economia: e, copom, eventos };
}

/** Projeção sem ruído para N meses: mostra só o efeito das escolhas atuais. */
export function projetar(e: Economia, p: Politica, meses: number, passo = passoEconomia): Economia[] {
  const rng = new RngNeutro();
  const out: Economia[] = [];
  let atual = e;
  const pol = { ...p, vendaReservas: 0 };
  for (let i = 0; i < meses; i++) {
    atual = passo(atual, pol, rng).economia;
    out.push(atual);
    pol.pedidoSelic = null;
  }
  return out;
}

export const totalReceita = (e: Economia) => soma(e.receita);
export const totalDespesa = (e: Economia) => soma(e.despesa);
export const emReais = (e: Economia, pctPib: number) => (pctPib * e.pibNominal) / 100; // R$ bi
export { RECEITA_BASE, DESPESA_BASE };
