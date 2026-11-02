/**
 * Reforma tributária do consumo (Emenda Constitucional 132/2023 e Lei Complementar 214/2025).
 *
 * Cronograma real:
 * - 2026: ano de teste, com CBS de 0,9% e IBS de 0,1%, compensáveis.
 * - 2027: a CBS (federal) substitui PIS e Cofins; o IPI é zerado, exceto para produtos que concorrem com a Zona
 *   Franca de Manaus; começa o Imposto Seletivo sobre bens prejudiciais à saúde e ao meio ambiente.
 * - 2029 a 2032: ICMS e ISS caem 10% ao ano, e o IBS (de estados e municípios) sobe na mesma medida.
 * - 2033: ICMS e ISS deixam de existir.
 * Em 2030, a alíquota de referência é revista: se a soma de CBS e IBS passar de 26,5%, o Executivo tem de propor a
 * redução de benefícios (a "trava").
 *
 * A reforma foi desenhada para não mudar a arrecadação total; no jogo, o que pesa são os desvios que o jogador
 * escolher. O modelo é federal: o efeito do IBS sobre estados e municípios entra só como pressão política.
 */
import type { OpcaoEvento } from './dados';

export interface EstadoReforma {
  /** Imposto Seletivo: alíquotas definidas por lei ordinária em 2027 */
  seletivo: 'baixo' | 'moderado' | 'alto' | null;
  /** regimes favorecidos (alíquota reduzida) além dos que a LC 214/2025 já prevê */
  excecoes: 'lei' | 'ampliadas' | 'enxutas';
  /** devolução de tributo às famílias do CadÚnico: como na lei ou ampliada */
  cashback: 'lei' | 'ampliado';
  /** transição do ICMS e do ISS para o IBS a partir de 2029 */
  transicao: 'cronograma' | 'adiada' | null;
  /** resposta à revisão de 2030, se a alíquota de referência passar da trava */
  trava: 'cortar' | 'mudar' | null;
}

export const REFORMA_INICIAL: EstadoReforma = { seletivo: null, excecoes: 'lei', cashback: 'lei', transicao: null, trava: null };

/** Meses em que cada etapa chega à mesa do presidente (0 = janeiro de 2027). */
export const MES_REFORMA = { seletivo: 0, excecoes: 8, cashback: 20, transicao: 24, trava: 40 } as const;

/** Trava da LC 214/2025: soma das alíquotas de referência de CBS e IBS. */
export const TRAVA = 26.5;

/**
 * Alíquota de referência estimada (CBS + IBS), em %. Estimativa do jogo: parte de 27,5%, na faixa das projeções
 * oficiais feitas depois da LC 214/2025; cada regime favorecido a mais exige alíquota maior para os demais setores.
 */
export function aliquotaReferencia(r: EstadoReforma): number {
  let a = 27.5;
  if (r.excecoes === 'ampliadas') a += 1.2;
  if (r.excecoes === 'enxutas') a -= 0.9;
  if (r.cashback === 'ampliado') a += 0.2;
  if (r.trava === 'cortar') a -= 1.0;
  return Math.round(a * 10) / 10;
}

/** Etapas para a linha do tempo da tela de Economia. */
export const LINHA_DO_TEMPO = [
  { ano: 2026, t: 'Ano de teste', d: 'CBS de 0,9% e IBS de 0,1%, compensáveis. Ninguém paga a mais.' },
  { ano: 2027, t: 'CBS no lugar de PIS e Cofins', d: 'IPI zerado, exceto Zona Franca. Começa o Imposto Seletivo.' },
  { ano: 2029, t: 'Começa a troca de ICMS e ISS pelo IBS', d: 'Os impostos de estados e municípios caem 10% ao ano até 2032.' },
  { ano: 2030, t: 'Revisão da alíquota de referência', d: `Se CBS mais IBS passar de ${TRAVA.toLocaleString('pt-BR')}%, o governo tem de propor menos benefícios.` },
  { ano: 2033, t: 'Fim do ICMS e do ISS', d: 'Sobra o IVA dual: CBS federal e IBS de estados e municípios.' },
];

type OpcaoReforma = OpcaoEvento & { reforma: Partial<EstadoReforma> };

/** Evento da reforma no mês, se houver uma etapa marcada. */
export function eventoReforma(mes: number, r: EstadoReforma): { id: string; t: string; x: string; o: OpcaoReforma[] } | null {
  if (mes === MES_REFORMA.seletivo && r.seletivo == null) return {
    id: 'reforma-seletivo', t: 'Reforma tributária: a CBS e o Imposto Seletivo começam a valer',
    x: 'Em janeiro de 2027, a CBS substitui o PIS e a Cofins e o IPI é zerado, exceto para a Zona Franca de Manaus (LC 214/2025). Falta o Congresso aprovar as alíquotas do Imposto Seletivo, que incide sobre cigarros, bebidas alcoólicas e açucaradas, veículos e extração mineral.',
    o: [
      { t: 'Alíquotas moderadas', d: 'Repõe o que o IPI arrecadava. A indústria aceita.', ef: { g: { empres: 1 } }, reforma: { seletivo: 'moderado' } },
      { t: 'Alíquotas altas, com foco em saúde', d: 'Mais receita e menos consumo de cigarro e álcool. Preços sobem um pouco; mineradoras reclamam.', ef: { aliquota: { ipi: 1.25 }, oferta: 0.15, g: { media: 2, empres: -4, agro: -2 } }, reforma: { seletivo: 'alto' } },
      { t: 'Alíquotas baixas', d: 'Agrada a indústria. A receita fica abaixo do que o IPI rendia.', ef: { aliquota: { ipi: 0.8 }, risco: 4, g: { empres: 4 } }, reforma: { seletivo: 'baixo' } },
    ] };
  if (mes === MES_REFORMA.excecoes) return {
    id: 'reforma-excecoes', t: 'Setores pressionam por novos regimes favorecidos na CBS',
    x: `Frentes parlamentares do agro, da saúde privada e dos serviços querem alíquota reduzida para mais atividades. Cada exceção obriga a subir a alíquota de todos os outros: a referência estimada hoje é de ${aliquotaReferencia(r).toLocaleString('pt-BR')}%.`,
    o: [
      { t: 'Manter o texto da lei', d: 'O ganho de produtividade da reforma fica preservado.', ef: { potencial: 0.04, defasagem: 18, rel: { '*fis': -2 } }, reforma: { excecoes: 'lei' } },
      { t: 'Aceitar novos regimes favorecidos', d: 'Ganha votos no Congresso; a alíquota padrão sobe e o ganho da reforma diminui.', ef: { rel: { '*fis': 5 }, g: { agro: 4, empres: 2, media: -2 }, oferta: 0.1 }, reforma: { excecoes: 'ampliadas' } },
      { t: 'Propor enxugar exceções que já existem', d: 'Alíquota padrão menor e mais crescimento depois. Compra briga com setores organizados.', ef: { potencial: 0.08, defasagem: 24, rel: { '*fis': -6 }, g: { agro: -4, empres: 1 }, cp: -4 }, cpMin: 4, reforma: { excecoes: 'enxutas' } },
    ] };
  if (mes === MES_REFORMA.cashback) return {
    id: 'reforma-cashback', t: 'Cashback da reforma: ampliar a devolução às famílias pobres?',
    x: 'A lei devolve às famílias do CadÚnico toda a CBS do botijão de gás, metade da cobrada na conta de luz, água e esgoto e 20% do resto (LC 214/2025). Movimentos sociais pedem mais; a Fazenda alerta que a alíquota de todos sobe.',
    o: [
      { t: 'Manter o cashback da lei', d: 'Sem custo novo.', ef: { g: { pobres: -1 } }, reforma: { cashback: 'lei' } },
      { t: 'Ampliar a devolução', d: 'Mais renda para os mais pobres; um pouco menos de receita líquida.', ef: { aliquota: { contrib: 0.985 }, g: { pobres: 6, trab: 1, media: -1 } }, reforma: { cashback: 'ampliado' } },
    ] };
  if (mes === MES_REFORMA.transicao) return {
    id: 'reforma-transicao', t: 'Começa a troca do ICMS e do ISS pelo IBS',
    x: 'Em 2029, os impostos de estados e municípios caem 10% e o IBS sobe no lugar, cobrado no destino e gerido por um Comitê Gestor. Estados que davam benefício fiscal para atrair empresas perdem essa arma, e governadores pedem para adiar.',
    o: [
      { t: 'Manter o cronograma', d: 'Segurança jurídica e ganho de produtividade. Governadores de estados produtores reclamam.', ef: { potencial: 0.06, defasagem: 18, confianca: 3, rel: { '*fis': -2 } }, reforma: { transicao: 'cronograma' } },
      { t: 'Apoiar adiar a transição', d: 'Agrada governadores e prefeitos. Exige emenda constitucional e o mercado lê como recuo.', ef: { risco: 8, confianca: -4, rel: { '*fis': 4 } }, reforma: { transicao: 'adiada' } },
    ] };
  if (mes === MES_REFORMA.trava && aliquotaReferencia(r) > TRAVA) return {
    id: 'reforma-trava', t: `A alíquota de referência passou da trava de ${TRAVA.toLocaleString('pt-BR')}%`,
    x: `Na revisão prevista na LC 214/2025, a soma de CBS e IBS ficou em ${aliquotaReferencia(r).toLocaleString('pt-BR')}%. Pela lei, o Executivo tem de mandar ao Congresso um projeto que reduza benefícios para trazer a alíquota de volta.`,
    o: [
      { t: 'Propor corte de benefícios', d: 'Cumpre a lei e baixa a alíquota padrão. Setores beneficiados vão às ruas em ano de eleição.', ef: { potencial: 0.04, defasagem: 12, rel: { '*fis': -4 }, g: { agro: -3, empres: 2 }, risco: -4 }, reforma: { trava: 'cortar' } },
      { t: 'Pedir ao Congresso para mudar a trava', d: 'Evita a briga agora. O mercado vê a alíquota alta como permanente.', ef: { risco: 6, confianca: -2, rel: { '*fis': 2 } }, reforma: { trava: 'mudar' } },
    ] };
  return null;
}
