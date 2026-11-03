/**
 * Dados reais usados para calibrar o ponto de partida do simulador.
 * Cada valor tem fonte, data de referência e data de divulgação.
 * Tudo o que o motor produz depois disso é SIMULADO e aparece marcado como tal na interface.
 */
export type TipoDado = 'real' | 'historico' | 'simulado' | 'ia' | 'projecao';

export interface DadoReal {
  id: string;
  rotulo: string;
  valor: number;
  unidade: string;
  referencia: string; // período a que o número se refere
  divulgacao: string; // quando o órgão publicou
  fonte: string;
  url?: string;
  tipo: Extract<TipoDado, 'real' | 'projecao'>;
}

export const DADOS_REAIS: DadoReal[] = [
  { id: 'pibNominal', rotulo: 'PIB em valores correntes', valor: 12_700, unidade: 'R$ bi', referencia: '2025', divulgacao: '03/03/2026', fonte: 'IBGE, Contas Nacionais Trimestrais', tipo: 'real' },
  { id: 'crescimento', rotulo: 'Crescimento do PIB', valor: 2.3, unidade: '%', referencia: '2025', divulgacao: '03/03/2026', fonte: 'IBGE, Contas Nacionais Trimestrais', tipo: 'real' },
  { id: 'ipca', rotulo: 'IPCA em 12 meses', valor: 4.58, unidade: '%', referencia: 'set/2026', divulgacao: 'out/2026', fonte: 'IBGE, IPCA', tipo: 'real' },
  { id: 'selic', rotulo: 'Taxa Selic', valor: 13.75, unidade: '% a.a.', referencia: '16/09/2026', divulgacao: '16/09/2026', fonte: 'Banco Central, decisão do Copom', tipo: 'real' },
  { id: 'desemprego', rotulo: 'Taxa de desocupação', valor: 5.3, unidade: '%', referencia: 'jun–ago/2026', divulgacao: '29/09/2026', fonte: 'IBGE, PNAD Contínua', tipo: 'real' },
  { id: 'informalidade', rotulo: 'Taxa de informalidade', valor: 37.5, unidade: '%', referencia: 'jun–ago/2026', divulgacao: '29/09/2026', fonte: 'IBGE, PNAD Contínua', tipo: 'real' },
  { id: 'renda', rotulo: 'Rendimento médio real habitual', valor: 3_777, unidade: 'R$', referencia: 'jun–ago/2026', divulgacao: '29/09/2026', fonte: 'IBGE, PNAD Contínua', tipo: 'real' },
  { id: 'salarioMinimo', rotulo: 'Salário mínimo', valor: 1_621, unidade: 'R$', referencia: '2026', divulgacao: 'dez/2025', fonte: 'Decreto presidencial de reajuste', tipo: 'real' },
  { id: 'dbgg', rotulo: 'Dívida bruta do governo geral', valor: 82.9, unidade: '% do PIB', referencia: 'ago/2026', divulgacao: '30/09/2026', fonte: 'Banco Central, Estatísticas Fiscais', tipo: 'real' },
  { id: 'dlsp', rotulo: 'Dívida líquida do setor público', valor: 69.3, unidade: '% do PIB', referencia: 'ago/2026', divulgacao: '30/09/2026', fonte: 'Banco Central, Estatísticas Fiscais', tipo: 'real' },
  { id: 'primario', rotulo: 'Resultado primário (12 meses)', valor: -0.62, unidade: '% do PIB', referencia: 'ago/2026', divulgacao: '30/09/2026', fonte: 'Banco Central, Estatísticas Fiscais', tipo: 'real' },
  { id: 'juros', rotulo: 'Juros nominais (12 meses)', valor: 8.86, unidade: '% do PIB', referencia: 'ago/2026', divulgacao: '30/09/2026', fonte: 'Banco Central, Estatísticas Fiscais', tipo: 'real' },
  { id: 'nominal', rotulo: 'Resultado nominal (12 meses)', valor: -9.48, unidade: '% do PIB', referencia: 'ago/2026', divulgacao: '30/09/2026', fonte: 'Banco Central, Estatísticas Fiscais', tipo: 'real' },
  { id: 'reservas', rotulo: 'Reservas internacionais', valor: 367.6, unidade: 'US$ bi', referencia: 'jun/2026', divulgacao: '28/07/2026', fonte: 'Banco Central, Estatísticas do Setor Externo', tipo: 'real' },
  { id: 'transacoes', rotulo: 'Transações correntes (12 meses)', valor: -2.46, unidade: '% do PIB', referencia: 'jun/2026', divulgacao: '28/07/2026', fonte: 'Banco Central, Estatísticas do Setor Externo', tipo: 'real' },
  { id: 'idp', rotulo: 'Investimento direto no país (12 meses)', valor: 3.58, unidade: '% do PIB', referencia: 'jun/2026', divulgacao: '28/07/2026', fonte: 'Banco Central, Estatísticas do Setor Externo', tipo: 'real' },
  { id: 'cambio', rotulo: 'Dólar esperado para o fim de 2026', valor: 5.2, unidade: 'R$', referencia: 'fim de 2026', divulgacao: 'set/2026', fonte: 'Banco Central, Boletim Focus (mediana)', tipo: 'projecao' },
  { id: 'selic2027', rotulo: 'Selic esperada para o fim de 2027', valor: 12, unidade: '% a.a.', referencia: 'fim de 2027', divulgacao: 'set/2026', fonte: 'Banco Central, Boletim Focus (mediana)', tipo: 'projecao' },
];

export const DADO = Object.fromEntries(DADOS_REAIS.map((d) => [d.id, d])) as Record<string, DadoReal>;

/** Marco legal que o motor respeita. */
export const MARCOS_LEGAIS = {
  autonomiaBC: 'Lei Complementar 179/2021: o Copom decide a Selic; o presidente não manda no Banco Central.',
  metaInflacao: 'Decreto 12.079/2024: meta contínua de 3,0% com tolerância de 1,5 ponto, fixada pelo Conselho Monetário Nacional.',
  arcabouco: 'Lei Complementar 200/2023: limite de crescimento da despesa e metas de resultado primário.',
  tributosExtrafiscais: 'Constituição, art. 153, §1º: o Executivo altera por decreto as alíquotas de IPI, IOF e Imposto de Importação.',
  noventena: 'Constituição, art. 150, III, c: aumento de IPI só vale 90 dias depois.',
  anterioridade: 'Constituição, art. 150, III, b: aumento de Imposto de Renda só vale no ano seguinte.',
  pisosSaudeEducacao: 'Constituição, arts. 198 e 212: pisos mínimos de gasto em saúde e educação.',
  quoruns: 'Constituição, arts. 47, 60, 69 e 86: maioria simples (lei), maioria absoluta (lei complementar), três quintos em dois turnos (PEC), dois terços (impeachment).',
} as const;

/** Recortes históricos de referência; índices derivados continuam sendo simulação. */
export {default as BASE_TERRITORIAL} from '../../docs/dados/indicadores-uf.json';
