/**
 * Regime fiscal sustentável (Lei Complementar 200/2023), o "arcabouço fiscal".
 *
 * O limite de despesa primária de cada ano é o do ano anterior corrigido pelo IPCA, mais um crescimento real igual a
 * 70% do crescimento real da receita primária nos 12 meses até junho do ano anterior (50% se a meta de resultado
 * primário do ano anterior foi descumprida). O crescimento real fica sempre entre 0,6% e 2,5% (art. 5º).
 *
 * O jogo trabalha em % do PIB: o limite real cresce `cresc` e, em proporção do PIB, desconta o crescimento real
 * esperado da economia. A inflação entra nos dois lados e se cancela (o deflator do PIB é tratado como o IPCA).
 */
import { clamp } from './rng';
import { DESPESAS, RECEITAS, type Economia, type Politica } from './economia';

export const CRESC_MIN = 0.6;
export const CRESC_MAX = 2.5;
export const FATOR_NORMAL = 0.7;
export const FATOR_GATILHO = 0.5;
/**
 * Crescimento real do limite em 2027, definido pela receita de 2026, antes do início do jogo.
 * Estimativa do jogo: o teto da regra, o mesmo usado em 2025 e 2026.
 */
export const CRESC_2027 = 2.5;

export interface LimiteFiscal {
  /** ano civil a que o limite se aplica */
  ano: number;
  /** limite de despesa primária do ano, em % do PIB */
  limite: number;
  /** crescimento real concedido ao limite, em % */
  cresc: number;
  /** fração do crescimento da receita aproveitada: 0,7 ou 0,5 */
  fator: number;
  /** crescimento real da receita em 12 meses até junho do ano anterior, em %; null quando veio de fora do jogo */
  receitaReal: number | null;
  /** limite do ano anterior, em % do PIB */
  anterior: number;
}

/** Despesa primária prevista para o ano com as dotações atuais, em % do PIB. */
export const despesaPrevista = (e: Economia, p: Politica) => DESPESAS.reduce((a, k) => a + e.despesaEstrutural[k] * p.dotacao[k], 0);
export const receitaTotal = (e: Economia) => RECEITAS.reduce((a, k) => a + e.receita[k], 0);

/** Crescimento real permitido ao limite (art. 5º): uma fração do crescimento real da receita, entre 0,6% e 2,5%. */
export const crescimentoPermitido = (receitaReal: number, fator: number) => clamp(fator * receitaReal, CRESC_MIN, CRESC_MAX);

/** Limite em % do PIB: o valor real cresce `cresc`; dividido pelo PIB, desconta o crescimento real esperado. */
export const novoLimite = (anterior: number, cresc: number, pibEsperado: number) => anterior * (1 + cresc / 100) / (1 + pibEsperado / 100);

/**
 * Crescimento real da receita entre dois meses de junho: a razão das receitas em % do PIB vezes o crescimento real
 * do PIB no período, em %.
 */
export const receitaRealEntre = (recDepois: number, recAntes: number, pibCresc: number) => ((recDepois / recAntes) * (1 + pibCresc / 100) - 1) * 100;

/** Limite de 2027, o primeiro ano do mandato: parte da despesa de 2026, tratada como executada no limite. */
export function limiteInicial(e: Economia, p: Politica, ano = 2027): LimiteFiscal {
  const anterior = despesaPrevista(e, p);
  return { ano, limite: novoLimite(anterior, CRESC_2027, e.crescimento), cresc: CRESC_2027, fator: FATOR_NORMAL, receitaReal: null, anterior };
}
