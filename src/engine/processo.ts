/**
 * Processo legislativo e calendário do Congresso, conforme a Constituição Federal (arts. 47, 57, 59 a 69 e 84),
 * a Resolução nº 1/2002 do Congresso Nacional (medidas provisórias) e os regimentos internos.
 * Tudo aqui é regra pura, sem estado de jogo.
 */
import type { Efeito, Instrumento } from './dados';

/* ===================== RITOS ===================== */
export interface Rito {
  nome: string;
  base: string;
  iniciativa: string;
  caminho: string[];
  quorum: string;
  sancao: string;
  prazos?: string;
  limites?: string;
}

export const RITOS: Record<Instrumento, Rito> = {
  Decreto: {
    nome: 'Decreto presidencial',
    base: 'Art. 84, IV e VI',
    iniciativa: 'Privativa do presidente da República.',
    caminho: ['Assinatura e publicação no Diário Oficial'],
    quorum: 'Não passa por votação.',
    sancao: 'Vale na publicação.',
    limites: 'Só regulamenta lei ou organiza a administração sem criar despesa (art. 84, VI). Se exorbitar, o Congresso pode sustá-lo por decreto legislativo (art. 49, V) e o Supremo pode suspendê-lo.',
  },
  MP: {
    nome: 'Medida provisória',
    base: 'Art. 62 e Resolução 1/2002-CN',
    iniciativa: 'Privativa do presidente, em caso de relevância e urgência.',
    caminho: ['Publicação: vale na hora', 'Comissão mista (12 deputados e 12 senadores)', 'Plenário da Câmara', 'Plenário do Senado', 'Sanção, se o texto mudou (projeto de lei de conversão)'],
    quorum: 'Maioria simples em cada Casa.',
    sancao: 'Aprovada sem mudança, é promulgada pelo presidente do Congresso. Com mudança, vira projeto de lei de conversão e vai à sanção.',
    prazos: '60 dias, prorrogáveis por mais 60. O prazo para no recesso. Depois de 45 dias, tranca a pauta da Casa onde estiver.',
    limites: 'Não pode tratar de direito penal, processo, partidos, cidadania, orçamento (salvo crédito extraordinário) nem de tema de lei complementar. Rejeitada ou caducada, não pode ser reeditada na mesma sessão legislativa. Imposto criado ou aumentado por MP só vale no ano seguinte se ela for convertida até o fim do ano (§2º).',
  },
  PL: {
    nome: 'Projeto de lei ordinária',
    base: 'Arts. 61, 64, 65 e 66',
    iniciativa: 'Presidente, parlamentares, comissões, STF, tribunais superiores, PGR e cidadãos (1% do eleitorado).',
    caminho: ['Câmara (casa iniciadora dos projetos do presidente)', 'Senado (casa revisora)', 'Volta à Câmara se o Senado emendar', 'Sanção ou veto'],
    quorum: 'Maioria dos votos, presente a maioria absoluta (257 deputados e 41 senadores).',
    sancao: '15 dias úteis para sancionar ou vetar. Sem resposta, sanção tácita.',
    prazos: 'O presidente pode pedir urgência constitucional: 45 dias em cada Casa, ou a pauta tranca (art. 64, §§1º e 2º).',
    limites: 'Rejeitado, só volta na mesma sessão legislativa por proposta da maioria absoluta de uma das Casas (art. 67).',
  },
  PLP: {
    nome: 'Projeto de lei complementar',
    base: 'Art. 69',
    iniciativa: 'A mesma da lei ordinária.',
    caminho: ['Câmara', 'Senado', 'Volta à Câmara se o Senado emendar', 'Sanção ou veto'],
    quorum: 'Maioria absoluta: 257 deputados e 41 senadores votando sim.',
    sancao: '15 dias úteis para sancionar ou vetar.',
    limites: 'Obrigatório quando a Constituição exige lei complementar, como no arcabouço fiscal e na autonomia do Banco Central.',
  },
  PEC: {
    nome: 'Proposta de emenda à Constituição',
    base: 'Art. 60',
    iniciativa: 'Presidente, um terço da Câmara ou do Senado, ou mais da metade das Assembleias Legislativas.',
    caminho: ['Câmara: CCJ, comissão especial e dois turnos', 'Senado: CCJ e dois turnos', 'Volta à Câmara se o Senado mudar o mérito', 'Promulgação pelas Mesas da Câmara e do Senado'],
    quorum: 'Três quintos em dois turnos em cada Casa: 308 deputados e 49 senadores.',
    sancao: 'Não há sanção nem veto.',
    limites: 'Não pode abolir a federação, o voto secreto e periódico, a separação dos Poderes nem direitos e garantias individuais (cláusulas pétreas, §4º). Não pode ser votada durante intervenção federal, estado de defesa ou de sítio. Rejeitada, não volta na mesma sessão legislativa (§5º).',
  },
};

/* ===================== CALENDÁRIO ===================== */
/** Mês 0 = janeiro de 2027. Sessão legislativa: 2 de fevereiro a 17 de julho e 1º de agosto a 22 de dezembro (art. 57). */
export const emRecesso = (mes: number) => mes % 12 === 0;
/** Primeiro mês da próxima sessão legislativa (fevereiro seguinte). */
export const proximaSessao = (mes: number) => (mes % 12 === 0 ? mes + 1 : Math.floor(mes / 12) * 12 + 13);
/** Eleição das Mesas: fevereiro de 2027 e de 2029 (art. 57, §4º: mandato de dois anos). */
export const ELEICAO_MESA = [1, 25];
/** Envio da LDO (até 15 de abril) e votação da LOA (até 22 de dezembro). ADCT, art. 35, §2º. */
export const MES_LDO = 3;
export const MES_PLOA = 7;
export const MES_LOA = 11;
/** O TCU emite parecer prévio sobre as contas do presidente em junho (art. 71, I): contas de 2027 em jun/2028 etc. */
export const MES_PARECER_TCU = 5;
/** Prazo de vigência da MP, em meses do jogo, descontando o recesso de janeiro (art. 62, §4º). */
export function prazoMP(mes: number) {
  let fim = mes, contados = 0;
  while (contados < 4) { fim++; if (!emRecesso(fim)) contados++; }
  return fim;
}
/** A MP tranca a pauta a partir do 46º dia (art. 62, §6º): no jogo, dois meses depois da edição. */
export function trancaMP(mes: number) {
  let fim = mes, contados = 0;
  while (contados < 2) { fim++; if (!emRecesso(fim)) contados++; }
  return fim;
}

/* ===================== O QUE O CONGRESSO ACRESCENTA ===================== */
/** Dispositivo que o Congresso inclui num projeto do governo e que o presidente pode vetar. */
export interface Dispositivo {
  id: string;
  t: string;
  d: string;
  ef: Efeito;
  /** Por que a AGU recomendaria vetar por inconstitucionalidade (se for o caso). */
  inconst?: string;
}

export const ACRESCIMOS: Dispositivo[] = [
  { id: 'anistia', t: 'Anistia de multas ambientais no campo', d: 'Perdoa autuações do Ibama anteriores a 2026.', ef: { g: { agro: 4, jovens: -3 }, mundo: -3, rel: { '*fis': 2 } } },
  { id: 'refis', t: 'Novo Refis com 90% de desconto em juros', d: 'Parcelamento de dívidas tributárias em 180 meses.', ef: { aliquota: { ir: 0.99 }, risco: 4, g: { empres: 4 }, rel: { '*fis': 2 } } },
  { id: 'setor', t: 'Benefício fiscal para o setor de eventos', d: 'Alíquota zero de tributos federais por mais três anos.', ef: { aliquota: { contrib: 0.99 }, g: { empres: 3 }, rel: { '*fis': 2 } } },
  { id: 'piso', t: 'Reajuste para agentes de segurança da União', d: 'Aumento salarial de 12% fora da negociação do Executivo.', ef: { despesa: { pessoal: 0.03 }, g: { serv: 5 }, rel: { '*fis': 2 } }, inconst: 'Vício de iniciativa: aumento de remuneração de servidor é iniciativa privativa do presidente (art. 61, §1º, II, a).' },
  { id: 'emendaPix', t: 'Emendas por transferência especial sem plano de trabalho', d: 'Dinheiro direto para prefeituras, sem dizer em que será gasto.', ef: { despesa: { outras: 0.03 }, rel: { '*fis': 4 }, g: { media: -2 } }, inconst: 'Contraria a exigência de transparência e rastreabilidade das emendas (LC 210/2024 e decisões do STF).' },
  { id: 'termica', t: 'Contratação obrigatória de térmicas a gás', d: 'Usinas em regiões sem gasoduto, pagas na conta de luz.', ef: { oferta: 0.1, g: { media: -2 }, mundo: -2, rel: { '*fis': 2 } }, inconst: 'Sem pertinência temática com o projeto: o STF proíbe esse "contrabando legislativo" (ADI 5.127).' },
  { id: 'fundo', t: 'Aumento do fundo eleitoral', d: 'Mais R$ 1 bi para campanhas em 2030.', ef: { despesa: { outras: 0.01 }, g: { todos: -1 }, rel: { '*': 3 } } },
];

/* ===================== PROJETOS DO PRÓPRIO CONGRESSO ===================== */
/** Projetos de iniciativa parlamentar que chegam à mesa do presidente para sanção ou veto. */
export interface ProjetoCongresso { id: string; t: string; d: string; tipo: 'PL' | 'PLP'; ideo: number; ef: Efeito; inconst?: string }
export const PROJETOS_CONGRESSO: ProjetoCongresso[] = [
  { id: 'renegAgro', t: 'Renegociação das dívidas rurais', d: 'Alonga por dez anos as dívidas de produtores com bancos públicos, com juros subsidiados pela União.', tipo: 'PL', ideo: 0.8, ef: { despesa: { outras: 0.04 }, g: { agro: 9 }, risco: 4 } },
  { id: 'saidinha', t: 'Fim da saída temporária de presos', d: 'Acaba com a saída em feriados para presos do semiaberto.', tipo: 'PL', ideo: 1.2, ef: { g: { evang: 5, media: 3, jovens: -2 } } },
  { id: 'isencaoProf', t: 'Isenção de IR para professores da rede pública', d: 'Professores deixam de pagar IR sobre o salário.', tipo: 'PL', ideo: -0.3, ef: { aliquota: { ir: 0.985 }, g: { serv: 5, media: 2 }, risco: 3 }, inconst: 'Renúncia de receita sem estimativa de impacto nem compensação (ADCT, art. 113, e LRF, art. 14).' },
  { id: 'aposentACS', t: 'Aposentadoria especial para agentes de saúde', d: 'Regras mais brandas para 400 mil agentes comunitários.', tipo: 'PLP', ideo: -0.5, ef: { despesa: { previdencia: 0.03 }, g: { serv: 4, pobres: 2 } } },
  { id: 'agrotox', t: 'Registro mais rápido de agrotóxicos', d: 'Prazo máximo de dois anos para a Anvisa e o Ibama analisarem novos produtos.', tipo: 'PL', ideo: 1.0, ef: { g: { agro: 7, jovens: -4 }, mundo: -4 } },
  { id: 'desonMun', t: 'Desoneração da folha dos municípios', d: 'Prefeituras pagam menos contribuição previdenciária.', tipo: 'PL', ideo: 0.4, ef: { aliquota: { previd: 0.985 }, risco: 4, rel: { '*fis': 3 } } },
  { id: 'pisoEnf', t: 'Correção do piso da enfermagem', d: 'O piso nacional sobe 15%, com a União bancando parte da conta dos hospitais filantrópicos.', tipo: 'PL', ideo: -0.6, ef: { despesa: { saude: 0.04 }, g: { trab: 4, serv: 3 } } },
  { id: 'armas', t: 'Porte de arma para colecionadores e atiradores', d: 'Amplia o porte de trânsito e o limite de armas por pessoa.', tipo: 'PL', ideo: 1.6, ef: { g: { evang: 3, agro: 3, media: -3, jovens: -4 } } },
];

/* ===================== PARECER JURÍDICO (AGU) ===================== */
/** Risco de a norma ser contestada e suspensa no STF e, para decretos, de ser sustada pelo Congresso. */
export interface Juridico { risco: number; motivo: string; pdl?: boolean; tcu?: boolean; /** contestada no STF logo que entra em vigor */ imediata?: boolean }
export const JURIDICO: Record<string, Juridico> = {
  iof: { risco: 0.35, pdl: true, motivo: 'O IOF é imposto regulatório. Usá-lo para arrecadar abre caminho para o Congresso sustar o decreto, como ocorreu em 2025.' },
  congela: { risco: 0.3, pdl: true, motivo: 'Interferência na política de preços de estatal com ações em bolsa (Lei 13.303/2016).' },
  desmat: { risco: 0.15, pdl: true, motivo: 'Restrição de crédito rural por decreto; o agro alega que o tema exige lei.' },
  brics: { risco: 0.25, pdl: true, motivo: 'Compromisso internacional sem aprovação do Congresso (art. 49, I).' },
  forca: { risco: 0.12, motivo: 'A Força Nacional depende de pedido ou concordância do governador (Lei 11.473/2007).' },
  meta35: { risco: 0.05, motivo: 'Competência do Conselho Monetário Nacional; risco jurídico baixo.' },
  cargos: { risco: 0.05, motivo: 'Extinção de cargos vagos por decreto é permitida (art. 84, VI, b).' },
  ipi: { risco: 0.05, motivo: 'O Executivo pode alterar o IPI por decreto (art. 153, §1º).' },
  importa: { risco: 0.05, motivo: 'Alíquota de importação pode ser alterada pelo Executivo (art. 153, §1º).' },
  tec: { risco: 0.08, motivo: 'Depende de decisão conjunta no Mercosul.' },
  fortunas: { risco: 0.15, motivo: 'Contribuintes vão alegar confisco e bitributação.' },
  autonomia: { risco: 0.1, motivo: 'Constitucional, mas o mercado e partidos devem questionar no STF.' },
  previdencia: { risco: 0.2, motivo: 'Associações vão alegar ofensa a direito adquirido, como ocorreu com a reforma de 2019.' },
  administrativa: { risco: 0.2, motivo: 'Entidades de servidores vão alegar ofensa a direitos e garantias.' },
  desvincula: { risco: 0.35, motivo: 'Partidos vão alegar retrocesso social e ofensa a cláusula pétrea.' },
  pecseg: { risco: 0.25, motivo: 'Governadores podem alegar ofensa ao pacto federativo, que é cláusula pétrea.' },
  reeleicao: { risco: 0.05, motivo: 'Mudança válida para mandatos futuros.' },
  redes: { risco: 0.3, motivo: 'Plataformas e partidos vão alegar censura e ofensa à liberdade de expressão.' },
  correios: { risco: 0.2, tcu: true, motivo: 'Desestatização passa pelo crivo do TCU e costuma ser contestada.' },
  saneam: { risco: 0.1, tcu: true, motivo: 'Editais de concessão são revisados pelo TCU.' },
  leilao: { risco: 0.05, tcu: true, motivo: 'Leilões de energia são acompanhados pelo TCU.' },
  minimoInfl: { risco: 0.15, motivo: 'Partidos vão alegar ofensa à garantia de poder de compra do mínimo (art. 7º, IV).' },
  rendaDiv: { risco: 0.1, motivo: 'Contribuintes devem questionar a regra de transição.' },
  bolsa: { risco: 0.05, motivo: 'Relevância e urgência bem justificadas.' },
  safra: { risco: 0.1, motivo: 'MP com crédito e subvenção: o TCU acompanha a equalização de juros.' },
  anistiaAmpla: { risco: 0.8, imediata: true, motivo: 'Ministros do STF já sinalizaram que crimes contra o Estado Democrático de Direito não admitem anistia. OAB e partidos acionam o Supremo assim que a lei sai.' },
  anistia8jan: { risco: 0.55, imediata: true, motivo: 'Mesmo sem os líderes, partidos vão alegar que anistiar ataque à democracia é inconstitucional.' },
  dosimetria: { risco: 0.12, motivo: 'Fixar penas é competência do Congresso, e a lei mais benéfica retroage (art. 5º, XL).' },
  indulto8jan: { risco: 0.6, imediata: true, motivo: 'Em 2023 o STF anulou a graça a Daniel Silveira por desvio de finalidade; um indulto aos condenados do 8 de janeiro iria pelo mesmo caminho.' },
  pecMonocratica: { risco: 0.25, motivo: 'Ministros devem alegar ofensa à separação de Poderes, que é cláusula pétrea.' },
  mandatoSTF: { risco: 0.15, motivo: 'Válida para futuros ministros; aplicada aos atuais, violaria a vitaliciedade.' },
  defesaDemocracia: { risco: 0.1, motivo: 'Partidos de oposição devem alegar ofensa à liberdade de expressão.' },
};
export const juridico = (id: string): Juridico => JURIDICO[id] ?? { risco: 0.08, motivo: 'Sem controvérsia constitucional relevante.' };
export const rotuloRisco = (r: number) => (r >= 0.25 ? 'alto' : r >= 0.12 ? 'médio' : 'baixo');
