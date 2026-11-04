import type { DespesaId, Politica, ReceitaId } from './economia';

/* ===================== PARTIDOS ===================== */
/**
 * Bancadas eleitas em 2026 para a legislatura que começa em 1º de fevereiro de 2027.
 * Câmara: apuração divulgada pela Câmara dos Deputados e pela CNN Brasil (99,99% das urnas). Senado: 54 eleitos em 2026 no TSE + 27 mandatos até 2031, API do Senado em 02/11/2026.
 * Federações funcionam como um só partido no Congresso por quatro anos. Posição ideológica (−2 esquerda a +2 direita) e
 * apetite por cargos (`fis`, 0 a 1) são parâmetros do jogo, não medições oficiais.
 */
export interface Partido { id: string; nome: string; ideo: number; fis: number; cad: number; sen: number; cor: string }
export const PARTIDOS: Partido[] = [
  { id: 'PSOL-Rede', nome: 'Federação PSOL-Rede', ideo: -2, fis: 0.1, cad: 15, sen: 1, cor: '#F2C14E' },
  { id: 'PT', nome: 'Federação Brasil da Esperança (PT, PCdoB, PV)', ideo: -1.6, fis: 0.25, cad: 88, sen: 9, cor: '#E5574B' },
  { id: 'PSB', nome: 'Partido Socialista Brasileiro', ideo: -0.9, fis: 0.5, cad: 15, sen: 4, cor: '#F08A6B' },
  { id: 'PDT', nome: 'Partido Democrático Trabalhista', ideo: -0.9, fis: 0.5, cad: 6, sen: 1, cor: '#D9634C' },
  { id: 'MDB', nome: 'Movimento Democrático Brasileiro', ideo: 0.2, fis: 0.9, cad: 36, sen: 8, cor: '#3FB9AE' },
  { id: 'PSD', nome: 'Partido Social Democrático', ideo: 0.3, fis: 0.95, cad: 43, sen: 5, cor: '#E9A646' },
  { id: 'PSDB', nome: 'Federação PSDB-Cidadania', ideo: 0.4, fis: 0.6, cad: 11, sen: 2, cor: '#5BA3D9' },
  { id: 'Avante', nome: 'Avante', ideo: 0.4, fis: 0.9, cad: 5, sen: 0, cor: '#A48EDB' },
  { id: 'PRD', nome: 'Federação PRD-Solidariedade', ideo: 0.5, fis: 0.95, cad: 7, sen: 0, cor: '#8FA4B8' },
  { id: 'Sem partido', nome: 'Sem partido', ideo: 0.6, fis: 0.8, cad: 0, sen: 1, cor: '#9AA0A6' },
  { id: 'Podemos', nome: 'Podemos', ideo: 0.7, fis: 0.85, cad: 27, sen: 2, cor: '#6CC65A' },
  { id: 'União-PP', nome: 'Federação União Progressista (União Brasil e PP)', ideo: 1.0, fis: 0.9, cad: 87, sen: 11, cor: '#3C9BE0' },
  { id: 'Republicanos', nome: 'Republicanos', ideo: 1.1, fis: 0.8, cad: 41, sen: 6, cor: '#2F8F6B' },
  { id: 'Missão', nome: 'Partido Missão', ideo: 1.4, fis: 0.2, cad: 1, sen: 0, cor: '#C9A227' },
  { id: 'PL', nome: 'Partido Liberal', ideo: 1.7, fis: 0.4, cad: 121, sen: 28, cor: '#3C5BC4' },
  { id: 'Novo', nome: 'Partido Novo', ideo: 1.8, fis: 0.1, cad: 10, sen: 3, cor: '#F29B45' },
];
export const P = Object.fromEntries(PARTIDOS.map((p) => [p.id, p])) as Record<string, Partido>;

export const ESPECTROS = [
  { id: 'esq', nome: 'Esquerda', ideo: -1.6, partido: 'PT', d: 'Estado forte, programas sociais, sindicatos.', dif: 4 },
  { id: 'cesq', nome: 'Centro-esquerda', ideo: -0.9, partido: 'PSB', d: 'Social com responsabilidade fiscal.', dif: 3 },
  { id: 'centro', nome: 'Centro', ideo: 0.3, partido: 'PSD', d: 'Pragmático. Negocia com todos.', dif: 1 },
  { id: 'cdir', nome: 'Centro-direita', ideo: 1.0, partido: 'União-PP', d: 'Mercado, reformas, ordem.', dif: 2 },
  { id: 'dir', nome: 'Direita', ideo: 1.7, partido: 'PL', d: 'Estado enxuto, costumes, segurança.', dif: 3 },
] as const;
export type EspectroId = (typeof ESPECTROS)[number]['id'];

export const DIFS = {
  facil: { nome: 'Tranquilo', d: 'Mais capital político, menos crises.', cp: 35, ev: 0.45, rel: 8, lua: 14 },
  normal: { nome: 'Normal', d: 'O Brasil como ele é.', cp: 25, ev: 0.62, rel: 0, lua: 12 },
  dificil: { nome: 'Brasília raiz', d: 'Crise quase todo mês e Centrão faminto.', cp: 16, ev: 0.8, rel: -7, lua: 8 },
} as const;
export type DifId = keyof typeof DIFS;

/* ===================== GRUPOS SOCIAIS ===================== */
export const GRUPOS = [
  { id: 'pobres', nome: 'Mais pobres', peso: 0.22, lean: -1, inf: 3, emp: 2.5, cre: 1.5, jur: 0.1 },
  { id: 'trab', nome: 'Trabalhadores', peso: 0.18, lean: -0.5, inf: 2.5, emp: 3, cre: 2, jur: 0.3 },
  { id: 'media', nome: 'Classe média', peso: 0.18, lean: 0.4, inf: 3, emp: 1.5, cre: 2, jur: 0.8 },
  { id: 'evang', nome: 'Evangélicos', peso: 0.15, lean: 1.2, inf: 2, emp: 2, cre: 1.5, jur: 0.3 },
  { id: 'jovens', nome: 'Jovens', peso: 0.12, lean: -0.6, inf: 2, emp: 3, cre: 1.5, jur: 0.4 },
  { id: 'serv', nome: 'Servidores', peso: 0.06, lean: -0.5, inf: 2.5, emp: 0.5, cre: 1, jur: 0.2 },
  { id: 'agro', nome: 'Agronegócio', peso: 0.05, lean: 1.5, inf: 1, emp: 0.5, cre: 2, jur: 1 },
  { id: 'empres', nome: 'Empresariado', peso: 0.04, lean: 1.3, inf: 1, emp: 0.5, cre: 4, jur: 1.6 },
] as const;
export type GrupoId = (typeof GRUPOS)[number]['id'];
export const G = Object.fromEntries(GRUPOS.map((g) => [g.id, g])) as Record<GrupoId, (typeof GRUPOS)[number]>;

export const PASTAS = [
  { id: 'faz', nome: 'Fazenda', peso: 1.4 }, { id: 'casa', nome: 'Casa Civil', peso: 1.2 }, { id: 'saude', nome: 'Saúde', peso: 1.4 },
  { id: 'educ', nome: 'Educação', peso: 1.1 }, { id: 'cid', nome: 'Cidades', peso: 1.3 }, { id: 'agri', nome: 'Agricultura', peso: 1 },
  { id: 'minas', nome: 'Minas e Energia', peso: 1.2 }, { id: 'transp', nome: 'Transportes', peso: 1.2 }, { id: 'just', nome: 'Justiça', peso: 1 },
  { id: 'rel', nome: 'Relações Exteriores', peso: 0.6 }, { id: 'trabm', nome: 'Trabalho', peso: 0.9 }, { id: 'esp', nome: 'Esporte', peso: 0.6 },
] as const;

/* ===================== EFEITOS ===================== */
export interface Efeito {
  /** Multiplica a alíquota efetiva do tributo. */
  aliquota?: Partial<Record<ReceitaId, number>>;
  /** Soma à despesa estrutural (% do PIB, por ano). */
  despesa?: Partial<Record<DespesaId, number>>;
  /** Muda o PIB potencial depois de `defasagem` meses (p.p.). */
  potencial?: number;
  defasagem?: number;
  oferta?: number; // choque de inflação (p.p.)
  demanda?: number; // choque no hiato (p.p.)
  risco?: number; // pontos-base
  confianca?: number;
  cambio?: number; // choque log no câmbio
  divida?: number; // % do PIB, uma vez
  commodities?: number;
  vendaReservas?: number;
  politica?: Partial<Pick<Politica, 'bcAutonomo' | 'meta' | 'regraMinimo'>>;
  // efeitos políticos
  g?: Partial<Record<GrupoId | 'todos', number>>;
  mundo?: number;
  rel?: Record<string, number>;
  /** Ressentimento que o partido guarda por meses. */
  magoa?: Record<string, number>;
  cp?: number;
  /** Segunda parte do efeito, que chega depois. */
  depois?: { meses: number; rotulo: string } & Omit<Efeito, 'depois' | 'politica'>;
}

export type Instrumento = 'Decreto' | 'MP' | 'PL' | 'PLP' | 'PEC';
export const INSTR: Record<Instrumento, { nome: string; d: string }> = {
  Decreto: { nome: 'Decreto', d: 'Ato do Executivo. Vale já e não passa pelo Congresso, mas o Supremo pode suspender.' },
  MP: { nome: 'Medida provisória', d: 'Vale já. Câmara e Senado votam em até 120 dias; se não converterem, perde efeito.' },
  PL: { nome: 'Projeto de lei', d: 'Maioria simples nas duas Casas, com quórum de 257 deputados e 41 senadores.' },
  PLP: { nome: 'Lei complementar', d: 'Maioria absoluta: 257 deputados e 41 senadores votando sim.' },
  PEC: { nome: 'Emenda constitucional', d: 'Três quintos em dois turnos: 308 deputados e 49 senadores.' },
};

export interface Medida { id: string; a: string; n: string; tipo: Instrumento; ideo: number; d: string; base?: string; ef: Efeito }
export const AREAS = ['Todas', 'Economia', 'Social', 'Saúde e Educação', 'Infraestrutura', 'Segurança', 'Meio ambiente', 'Política', 'Justiça', 'Exterior'] as const;

export const MEDIDAS: Medida[] = [
  // Economia: receita
  { id: 'tabelaIR', a: 'Economia', n: 'Corrigir a tabela do Imposto de Renda pela inflação', tipo: 'PL', ideo: -0.3, d: 'Faixas do IR sobem pelo IPCA. Menos imposto para a classe média.', base: 'Vale no ano seguinte (anterioridade).', ef: { aliquota: { ir: 0.97 }, g: { media: 6, trab: 3, serv: 4 } } },
  { id: 'jcp', a: 'Economia', n: 'Acabar com os juros sobre capital próprio', tipo: 'PL', ideo: -0.9, d: 'Empresas deixam de deduzir do IR a remuneração paga aos sócios.', ef: { aliquota: { ir: 1.03 }, confianca: -3, g: { empres: -10, media: 1 } } },
  { id: 'fortunas', a: 'Economia', n: 'Imposto sobre grandes fortunas', tipo: 'PLP', ideo: -1.8, d: '1,5% ao ano sobre patrimônios acima de R$ 50 milhões.', base: 'Constituição, art. 153, VII: exige lei complementar.', ef: { aliquota: { outras: 1.06 }, risco: 12, confianca: -5, g: { empres: -14, agro: -6, pobres: 4, trab: 3, jovens: 3 } } },
  { id: 'beneficios', a: 'Economia', n: 'Cortar 10% dos benefícios tributários', tipo: 'PLP', ideo: 0.2, d: 'Reduz isenções e regimes especiais de setores e regiões.', ef: { aliquota: { contrib: 1.04 }, risco: -8, g: { empres: -8, agro: -6 } } },
  { id: 'desonera', a: 'Economia', n: 'Prorrogar a desoneração da folha', tipo: 'PL', ideo: 0.9, d: '17 setores seguem pagando a contribuição sobre o faturamento, não sobre salários.', ef: { aliquota: { previd: 0.97 }, g: { empres: 10, trab: 2 } } },
  { id: 'rendaDiv', a: 'Economia', n: 'Reforma tributária da renda: lucros e dividendos', tipo: 'PL', ideo: -0.6, d: 'Alíquota maior sobre dividendos altos, com corte no IR das empresas.', ef: { aliquota: { ir: 1.04 }, risco: -4, g: { empres: -8, media: 2 } } },
  { id: 'ipi', a: 'Economia', n: 'Cortar o IPI de carros e eletrodomésticos', tipo: 'Decreto', ideo: 0.2, d: 'Alíquotas de IPI caem 20% para estimular a indústria.', base: 'Constituição, art. 153, §1º.', ef: { aliquota: { ipi: 0.8 }, demanda: 0.25, g: { media: 5, empres: 6 } } },
  { id: 'iof', a: 'Economia', n: 'Subir o IOF sobre crédito e câmbio', tipo: 'Decreto', ideo: -0.2, d: 'Arrecada rápido, encarece empréstimos e viagens.', base: 'Constituição, art. 153, §1º.', ef: { aliquota: { iof: 1.15 }, confianca: -2, g: { media: -5, empres: -6 } } },
  { id: 'importa', a: 'Economia', n: 'Zerar o imposto de importação de alimentos', tipo: 'Decreto', ideo: 0, d: 'Arroz, feijão, carne e café importados entram sem tarifa por um ano.', ef: { aliquota: { importacao: 0.92 }, oferta: -0.3, g: { pobres: 5, media: 3, agro: -9 } } },
  // Economia: despesa e regras
  { id: 'arcabouco', a: 'Economia', n: 'Endurecer o arcabouço fiscal', tipo: 'PLP', ideo: 1.0, d: 'Limite de despesa mais apertado e gatilhos automáticos de corte.', base: 'Altera a Lei Complementar 200/2023.', ef: { despesa: { outras: -0.25, pessoal: -0.05 }, risco: -25, confianca: 5, g: { serv: -8, pobres: -3, empres: 8 } } },
  { id: 'previdencia', a: 'Economia', n: 'Reforma da Previdência: idade mínima de 67 anos', tipo: 'PEC', ideo: 1.1, d: 'Idade mínima sobe para 67 anos, com transição de dez anos.', ef: { risco: -20, g: { trab: -10, serv: -6, pobres: -4, empres: 8 }, depois: { meses: 12, rotulo: 'Reforma da Previdência começa a reduzir a despesa', despesa: { previdencia: -0.35 } } } },
  { id: 'administrativa', a: 'Economia', n: 'Reforma administrativa', tipo: 'PEC', ideo: 1.0, d: 'Fim da estabilidade para novos servidores e avaliação de desempenho.', ef: { risco: -10, g: { serv: -16, media: 3 }, depois: { meses: 12, rotulo: 'Reforma administrativa reduz a folha', despesa: { pessoal: -0.25 } } } },
  { id: 'desvincula', a: 'Economia', n: 'Desvincular benefícios do salário mínimo', tipo: 'PEC', ideo: 1.4, d: 'Aposentadorias e BPC passam a ser corrigidos só pela inflação.', ef: { risco: -15, g: { pobres: -10, trab: -6 }, depois: { meses: 12, rotulo: 'Benefícios desvinculados do mínimo', despesa: { previdencia: -0.2, assistencia: -0.15 } } } },
  { id: 'minimo3', a: 'Economia', n: 'Ganho real de 3% ao ano no salário mínimo', tipo: 'PL', ideo: -1, d: 'Inflação mais 3% todo janeiro. Aposentadorias e BPC sobem junto.', ef: { politica: { regraMinimo: 'ganhoReal3' }, g: { trab: 10, pobres: 7, empres: -7 } } },
  { id: 'minimoInfl', a: 'Economia', n: 'Salário mínimo corrigido só pela inflação', tipo: 'PL', ideo: 1.2, d: 'Fim do ganho real. Alivia a Previdência.', ef: { politica: { regraMinimo: 'inflacao' }, risco: -8, g: { trab: -9, pobres: -7, empres: 5 } } },
  { id: 'autonomia', a: 'Economia', n: 'Revogar a autonomia do Banco Central', tipo: 'PLP', ideo: -1.4, d: 'A Selic passa a ser decidida pelo governo.', base: 'Revoga a Lei Complementar 179/2021.', ef: { politica: { bcAutonomo: false }, risco: 40, confianca: -6, g: { empres: -8, media: -2 } } },
  { id: 'meta35', a: 'Economia', n: 'Elevar a meta de inflação para 3,5%', tipo: 'Decreto', ideo: -0.6, d: 'O Conselho Monetário Nacional muda a meta. O mercado lê como tolerância com a inflação.', base: 'Competência do CMN (Decreto 12.079/2024).', ef: { politica: { meta: 3.5 }, risco: 15, g: { empres: -3 } } },
  { id: 'congela', a: 'Economia', n: 'Segurar o preço dos combustíveis na Petrobras', tipo: 'Decreto', ideo: -0.8, d: 'O governo usa o conselho da estatal para segurar gasolina e diesel por seis meses.', ef: { oferta: -0.6, risco: 10, aliquota: { outras: 0.97 }, g: { todos: 5 }, depois: { meses: 6, rotulo: 'Combustível represado volta de uma vez aos postos', oferta: 1.0, g: { todos: -3 } } } },
  { id: 'correios', a: 'Economia', n: 'Privatizar os Correios', tipo: 'PL', ideo: 1.6, d: 'Venda do controle da estatal em leilão na B3.', ef: { divida: -0.12, risco: -5, g: { serv: -10, trab: -4, empres: 8 } } },
  // Social
  { id: 'bolsa', a: 'Social', n: 'Ampliar o Bolsa Família', tipo: 'MP', ideo: -1, d: 'R$ 150 a mais por criança até 6 anos e 2 milhões de famílias novas.', ef: { despesa: { bolsa: 0.25 }, g: { pobres: 14, media: -3, evang: 2 } } },
  { id: 'casa', a: 'Social', n: 'Programa habitacional', tipo: 'PL', ideo: -0.6, d: '2 milhões de moradias populares em quatro anos.', ef: { despesa: { investimento: 0.15 }, g: { pobres: 8, trab: 4 } } },
  // Saúde e Educação
  { id: 'medicos', a: 'Saúde e Educação', n: 'Ampliar o Mais Médicos', tipo: 'MP', ideo: -0.8, d: '15 mil médicos para cidades do interior e periferias.', ef: { despesa: { saude: 0.05 }, g: { pobres: 7, evang: 2 } } },
  { id: 'integral', a: 'Saúde e Educação', n: 'Escola em tempo integral', tipo: 'PL', ideo: -0.2, d: 'Metade das escolas públicas em jornada de sete horas até 2030.', ef: { despesa: { educacao: 0.1 }, potencial: 0.1, defasagem: 36, g: { media: 4, jovens: 6, pobres: 3 } } },
  { id: 'filas', a: 'Saúde e Educação', n: 'Mutirão contra as filas do SUS', tipo: 'Decreto', ideo: 0, d: 'Cirurgias eletivas em hospitais privados pagas pela União.', ef: { despesa: { saude: 0.03 }, g: { pobres: 5, media: 3 } } },
  // Infraestrutura
  { id: 'pac', a: 'Infraestrutura', n: 'PAC de rodovias e ferrovias', tipo: 'PL', ideo: -0.2, d: 'R$ 40 bi por ano em obras de logística.', ef: { despesa: { investimento: 0.3 }, potencial: 0.15, defasagem: 24, g: { agro: 6, empres: 5, trab: 3 } } },
  { id: 'leilao', a: 'Infraestrutura', n: 'Leilão de energia solar e eólica', tipo: 'Decreto', ideo: 0, d: 'Contratos de 20 anos para 15 GW no Nordeste.', ef: { mundo: 3, g: { jovens: 3 }, potencial: 0.05, defasagem: 18, depois: { meses: 18, rotulo: 'Usinas do leilão de energia entram em operação', oferta: -0.2 } } },
  { id: 'saneam', a: 'Infraestrutura', n: 'Concessões de saneamento', tipo: 'Decreto', ideo: 0.8, d: 'Leilões regionais para levar esgoto a 90% da população até 2033.', ef: { confianca: 3, potencial: 0.05, defasagem: 24, g: { empres: 5, serv: -3 }, depois: { meses: 24, rotulo: 'Obras de saneamento chegam aos bairros', g: { pobres: 6 } } } },
  { id: 'tec', a: 'Infraestrutura', n: 'Reduzir a Tarifa Externa Comum', tipo: 'Decreto', ideo: 0.7, d: 'Corte de tarifas de importação de máquinas e insumos, negociado no Mercosul.', ef: { aliquota: { importacao: 0.85 }, oferta: -0.2, potencial: 0.1, defasagem: 12, mundo: 4, g: { empres: -4, agro: 3 } } },
  // Segurança
  { id: 'pecseg', a: 'Segurança', n: 'PEC da segurança pública', tipo: 'PEC', ideo: 0.9, d: 'Penas mais duras para facções e Polícia Federal nas fronteiras.', ef: { g: { evang: 9, media: 7, jovens: -4 } } },
  { id: 'forca', a: 'Segurança', n: 'Força Nacional nas capitais', tipo: 'Decreto', ideo: 0.6, d: 'Efetivo federal nas dez capitais mais violentas.', ef: { despesa: { outras: 0.02 }, g: { media: 5, evang: 3 } } },
  // Meio ambiente
  { id: 'desmat', a: 'Meio ambiente', n: 'Desmatamento zero na Amazônia', tipo: 'Decreto', ideo: -1, d: 'Embargo de áreas desmatadas e corte de crédito rural para infratores.', ef: { mundo: 10, g: { agro: -11, jovens: 7 } } },
  { id: 'safra', a: 'Meio ambiente', n: 'Plano Safra recorde', tipo: 'MP', ideo: 0.8, d: 'R$ 500 bi em crédito rural com juros equalizados.', ef: { despesa: { outras: 0.1 }, demanda: 0.1, g: { agro: 12 } } },
  // Política
  { id: 'cargos', a: 'Política', n: 'Corte de cargos comissionados', tipo: 'Decreto', ideo: 0.7, d: 'Extingue 10 mil cargos de confiança. O Centrão não gosta.', ef: { despesa: { pessoal: -0.01 }, g: { media: 5, serv: -4 }, rel: { '*fis': -5 } } },
  { id: 'redes', a: 'Política', n: 'Regulação das redes sociais', tipo: 'PL', ideo: -1, d: 'Plataformas respondem por conteúdo criminoso impulsionado.', ef: { mundo: 2, g: { jovens: -4, evang: -7, media: 2 } } },
  { id: 'reeleicao', a: 'Política', n: 'Fim da reeleição', tipo: 'PEC', ideo: 0, d: 'Mandato único de cinco anos a partir de 2034.', ef: { g: { media: 4 }, rel: { '*': -3 } } },
  // Justiça: 8 de janeiro, anistia e Supremo
  { id: 'anistiaAmpla', a: 'Justiça', n: 'Anistia ampla: 8 de janeiro e trama golpista', tipo: 'PL', ideo: 1.8, d: 'Perdoa os condenados pelos atos de 8 de janeiro de 2023 e pela tentativa de golpe, inclusive Jair Bolsonaro e os militares. A inelegibilidade decidida pelo TSE continua.', base: 'Conceder anistia é competência do Congresso (art. 48, VIII). Os crimes estão nos arts. 359-L e 359-M do Código Penal.', ef: { g: { evang: 8, agro: 4, media: -5, pobres: -4, jovens: -4, serv: -2 }, rel: { PL: 15, 'União-PP': 4, PT: -12, 'PSOL-Rede': -15 }, risco: 8 } },
  { id: 'anistia8jan', a: 'Justiça', n: 'Anistia aos condenados do 8 de janeiro, sem líderes e financiadores', tipo: 'PL', ideo: 1.1, d: 'Perdoa quem participou dos atos, mas deixa de fora quem organizou, financiou ou planejou o golpe.', base: 'Art. 48, VIII. O STF ainda pode julgar se crimes contra a democracia admitem anistia.', ef: { g: { evang: 5, agro: 2, media: -3, pobres: -2, jovens: -2 }, rel: { PL: 8, PT: -6, 'PSOL-Rede': -8 } } },
  { id: 'dosimetria', a: 'Justiça', n: 'Revisão das penas do 8 de janeiro (dosimetria)', tipo: 'PL', ideo: 0.5, d: 'Reduz as penas de quem não liderou nem financiou os atos e acelera a progressão de regime. Não perdoa os crimes.', base: 'Lei penal mais benéfica retroage em favor do réu (art. 5º, XL).', ef: { g: { evang: 2, media: 1, pobres: -1 }, rel: { PL: 4, MDB: 2, PSD: 2, 'PSOL-Rede': -3 } } },
  { id: 'indulto8jan', a: 'Justiça', n: 'Indulto aos condenados do 8 de janeiro', tipo: 'Decreto', ideo: 1.3, d: 'O presidente perdoa as penas por decreto, sem passar pelo Congresso.', base: 'Indulto é ato privativo do presidente (art. 84, XII). Em 2023 o STF anulou a graça concedida a Daniel Silveira.', ef: { g: { evang: 6, media: -4, pobres: -3, jovens: -3 }, rel: { PL: 8, PT: -8, 'PSOL-Rede': -10 }, risco: 6 } },
  { id: 'pecMonocratica', a: 'Justiça', n: 'Limitar decisões individuais de ministros do STF', tipo: 'PEC', ideo: 0.7, d: 'Proíbe liminar de um só ministro que suspenda lei ou ato do presidente e do Congresso. O Senado aprovou texto parecido em 2023.', base: 'Altera o art. 97 da Constituição. Na prática, liminares contra o governo ficam raras.', ef: { g: { evang: 3, agro: 2, media: 1 }, rel: { PL: 5, 'União-PP': 4, Republicanos: 3 } } },
  { id: 'mandatoSTF', a: 'Justiça', n: 'Mandato fixo de 12 anos para ministros do STF', tipo: 'PEC', ideo: 0.4, d: 'Ministros nomeados daqui em diante deixam o tribunal depois de 12 anos.', base: 'Vale só para futuros ministros: os atuais têm vitaliciedade (art. 95, I).', ef: { g: { media: 2, evang: 1 }, rel: { PL: 3, MDB: 2 } } },
  { id: 'defesaDemocracia', a: 'Justiça', n: 'Lei de defesa da democracia', tipo: 'PL', ideo: -1.0, d: 'Endurece as penas de quem financia ataques às instituições e proíbe anistia e indulto para esses crimes.', base: 'Uma lei não impede outra lei futura, mas reforça o argumento no STF contra anistias.', ef: { g: { media: 3, pobres: 2, jovens: 3, evang: -5, agro: -2 }, rel: { PL: -12, 'PSOL-Rede': 6, PT: 6 } } },
  // Exterior
  { id: 'brics', a: 'Exterior', n: 'Pagamentos sem dólar no BRICS', tipo: 'Decreto', ideo: -1.2, d: 'Adesão ao sistema de compensação em moedas locais.', ef: { risco: 8, mundo: -2, g: { jovens: 2 } } },
];
export const M = Object.fromEntries(MEDIDAS.map((m) => [m.id, m])) as Record<string, Medida>;

/* ===================== COMPROMISSOS ===================== */
export const COMPROMISSOS = [
  { id: 'fome', n: 'Acabar com a fome', d: 'Mais pobres com 60% de aprovação na eleição' },
  { id: 'inflacao', n: 'Inflação na meta', d: 'IPCA abaixo de 4% na eleição' },
  { id: 'emprego', n: 'Pleno emprego', d: 'Desemprego abaixo de 5,5% na eleição' },
  { id: 'divida', n: 'Dívida sob controle', d: 'Dívida bruta abaixo de 90% do PIB' },
  { id: 'pib', n: 'Crescer de verdade', d: 'PIB acima de 2,5% na eleição' },
  { id: 'juros', n: 'Juro de um dígito', d: 'Selic abaixo de 10% na eleição' },
  { id: 'pecseg', n: 'Segurança pública', d: 'Aprovar a PEC da segurança' },
  { id: 'desmat', n: 'Amazônia protegida', d: 'Desmatamento zero em vigor' },
] as const;
export type CompromissoId = (typeof COMPROMISSOS)[number]['id'];

/* ===================== EVENTOS ===================== */
export interface OpcaoEvento { t: string; d: string; ef: Efeito; pasta?: [string, string]; revoga?: string; cpMin?: number; quita?: string; mesa?: 'centrao' | 'proprio' | 'neutro'; meta?: number; tcu?: 'ajusta' | 'recorre'; reforma?: Partial<import('./reforma').EstadoReforma> }
export interface Evento { id: string; t: string; x: string; o: OpcaoEvento[] }
export interface EventoDef { id: string; t?: string; x?: string; o?: OpcaoEvento[]; dyn?: 'escandalo' | 'centrao' | 'stf' | 'fatura'; cond?: 'rebaixamento' | 'arrecadacao' | 'petroleo' | 'commodities' | 'fatura' | 'humanitaria' | 'sancoesEUA' | 'atoAnistia' | 'voltaEduardo' }

const temp = (despesa: Partial<Record<DespesaId, number>>, rotulo: string): Efeito['depois'] => ({
  meses: 12, rotulo, despesa: Object.fromEntries(Object.entries(despesa).map(([k, v]) => [k, -(v as number)])),
});

export const EVENTOS: EventoDef[] = [
  { id: 'caminhoneiros', t: 'Greve dos caminhoneiros', x: 'Rodovias bloqueadas em 14 estados. Postos sem diesel e supermercados com prateleira vazia no terceiro dia.', o: [
    { t: 'Baixar o imposto do diesel', d: 'Cerca de R$ 12 bi por ano a menos na arrecadação. A greve acaba amanhã.', ef: { aliquota: { contrib: 0.99 }, risco: 4, g: { agro: 4, trab: 2 } } },
    { t: 'Mandar a PRF desobstruir as pistas', d: 'Rápido, mas a imagem é ruim.', ef: { g: { trab: -5, agro: -6, media: 3 } } },
    { t: 'Esperar a greve perder força', d: 'Sem custo fiscal. A economia sente.', ef: { demanda: -0.5, oferta: 0.5, g: { todos: -3 } } }] },
  { id: 'seca', t: 'Seca histórica no Nordeste', x: 'Mais de 900 municípios em emergência. Reservatórios abaixo de 10% no sertão.', o: [
    { t: 'Operação Carro-Pipa e crédito de emergência', d: 'Gasto extra por um ano.', ef: { despesa: { outras: 0.1 }, depois: temp({ outras: 0.1 }, 'Fim do gasto emergencial da seca'), g: { pobres: 6 } } },
    { t: 'Acelerar as obras hídricas', d: 'Resolve, mas só daqui a um ano e meio.', ef: { despesa: { investimento: 0.04 }, g: { pobres: -2 }, depois: { meses: 18, rotulo: 'Obras hídricas concluídas no semiárido', g: { pobres: 7 } } } },
    { t: 'Deixar com os governos estaduais', d: 'Nada sai do Tesouro.', ef: { g: { pobres: -9, trab: -2 } } }] },
  { id: 'enchente', t: 'Enchentes no Rio Grande do Sul', x: 'Porto Alegre debaixo d’água. 400 mil desalojados e o aeroporto fechado.', o: [
    { t: 'Crédito extraordinário para a emergência', d: 'Fora da meta fiscal. Vai direto para a dívida.', ef: { divida: 0.4, risco: 5, demanda: 0.1, g: { todos: 3 } } },
    { t: 'Ajuda temporária dentro do orçamento', d: 'Meio-termo.', ef: { despesa: { outras: 0.08 }, depois: temp({ outras: 0.08 }, 'Fim da ajuda emergencial ao RS'), g: { todos: 1 } } },
    { t: 'Cobrar o governo do estado', d: 'A responsabilidade é dividida, você diz.', ef: { g: { todos: -5 } } }] },
  { id: 'escandalo', dyn: 'escandalo' },
  { id: 'dolar', t: 'O dólar disparou', x: 'Crise em mercados emergentes. O real perdeu 8% em duas semanas.', o: [
    { t: 'Pedir ao Banco Central que venda reservas', d: 'US$ 20 bi para segurar o câmbio.', ef: { vendaReservas: 20 } },
    { t: 'Anunciar corte de R$ 25 bi', d: 'Agrada o mercado, desagrada quem depende do Estado.', ef: { despesa: { outras: -0.18 }, risco: -15, g: { serv: -6, pobres: -3 } } },
    { t: 'Culpar os especuladores', d: 'Discurso forte na porta do Planalto.', ef: { risco: 15, cambio: 0.03, g: { pobres: 2 } } }] },
  { id: 'apagao', t: 'Apagão no Sudeste', x: 'São Paulo e Rio ficaram seis horas sem luz. Metrô parado na hora do rush.', o: [
    { t: 'Multar a distribuidora', d: 'Responde à revolta.', ef: { confianca: -2, g: { todos: 2 } } },
    { t: 'Contratar térmicas de emergência', d: 'Garante energia, encarece a conta de luz.', ef: { oferta: 0.25, despesa: { outras: 0.05 }, depois: temp({ outras: 0.05 }, 'Fim do contrato das térmicas') } },
    { t: 'Pedir que a população economize', d: 'Lembra o racionamento de 2001.', ef: { demanda: -0.15, g: { todos: -4 } } }] },
  { id: 'deepfake', t: 'Um vídeo falso seu viralizou', x: 'Montagem com a sua voz anuncia confisco da poupança. 30 milhões de visualizações em um dia.', o: [
    { t: 'Pronunciamento em rede nacional', d: 'Custa 5 de capital político.', ef: { cp: -5, g: { todos: 1 } }, cpMin: 5 },
    { t: 'Acionar a PF e o TSE', d: 'Parte da rede chama de censura.', ef: { g: { jovens: -2, media: 2, evang: -2 } } },
    { t: 'Ignorar', d: 'Vai passar, você espera.', ef: { confianca: -2, g: { evang: -3, media: -3, pobres: -2 } } }] },
  { id: 'servidores', t: 'Greve dos servidores federais', x: 'INSS, Receita e universidades paradas. Pedem 18% de reajuste.', o: [
    { t: 'Reajuste de 9%', d: 'Cerca de R$ 11 bi por ano na folha.', ef: { despesa: { pessoal: 0.08 }, g: { serv: 12 } } },
    { t: 'Reajuste de 4,5%', d: 'Repõe a inflação.', ef: { despesa: { pessoal: 0.03 }, g: { serv: 3 } } },
    { t: 'Nenhum reajuste', d: 'O mercado aplaude, as filas do INSS crescem.', ef: { risco: -3, g: { serv: -12, pobres: -2 } } }] },
  { id: 'dengue', t: 'Epidemia de dengue', x: 'Recorde de casos em 11 estados. Hospitais de campanha no Distrito Federal.', o: [
    { t: 'Mutirão nacional com o Exército', d: 'Barato e visível.', ef: { despesa: { saude: 0.02 }, depois: temp({ saude: 0.02 }, 'Fim do mutirão contra a dengue'), g: { todos: 2 } } },
    { t: 'Antecipar a vacinação', d: 'Compra emergencial de 30 milhões de doses.', ef: { despesa: { saude: 0.03 }, depois: temp({ saude: 0.03 }, 'Fim da compra emergencial de vacinas'), mundo: 2, g: { pobres: 4, jovens: 2 } } },
    { t: 'Deixar com os municípios', d: 'Saúde básica é com as prefeituras.', ef: { g: { todos: -3, pobres: -3 } } }] },
  { id: 'china', t: 'A China quer financiar uma ferrovia', x: 'US$ 20 bi para ligar o Centro-Oeste ao porto de Ilhéus. Washington não gostou.', o: [
    { t: 'Aceitar', d: 'A obra sai rápido.', ef: { potencial: 0.1, defasagem: 24, mundo: 2, confianca: 3, g: { agro: 5 } } },
    { t: 'Abrir licitação internacional', d: 'Mais lento, mais limpo.', ef: { potencial: 0.08, defasagem: 36, g: { agro: 1 } } },
    { t: 'Recusar', d: 'Alinhamento com os Estados Unidos.', ef: { mundo: -2, g: { agro: -4 } } }] },
  { id: 'queimadas', t: 'Queimadas recordes na Amazônia', x: 'Fumaça chega a São Paulo. Europa ameaça sanções comerciais.', o: [
    { t: 'Força-tarefa do Ibama e da PF', d: 'Multas e embargos.', ef: { despesa: { outras: 0.02 }, depois: temp({ outras: 0.02 }, 'Fim da força-tarefa na Amazônia'), mundo: 6, g: { agro: -5, jovens: 4 } } },
    { t: 'Culpar a seca', d: 'Nada a ver com o governo.', ef: { mundo: -8, g: { jovens: -5 } } },
    { t: 'Moratória da soja na região', d: 'Medida dura.', ef: { mundo: 10, confianca: -2, g: { agro: -12, jovens: 5 } } }] },
  { id: 'petrobras', t: 'Petrobras quer subir a gasolina', x: 'Defasagem de 15% em relação ao mercado internacional.', o: [
    { t: 'Autorizar o reajuste', d: 'Ruim na bomba, bom para as contas da estatal.', ef: { oferta: 0.4, risco: -5, g: { todos: -3 } } },
    { t: 'Segurar o preço', d: 'A estatal perde caixa e paga menos dividendos ao Tesouro.', ef: { aliquota: { outras: 0.97 }, risco: 8 } },
    { t: 'Reajuste parcial', d: 'Meio-termo.', ef: { oferta: 0.2, g: { todos: -1 } } }] },
  { id: 'cpi', t: 'A oposição protocolou uma CPI', x: '171 assinaturas para investigar contratos do governo. Instalar depende do presidente da Câmara.', o: [
    { t: 'Liberar emendas para enterrar a CPI', d: 'Custa 8 de capital político. Todo mundo vai saber.', ef: { cp: -8, divida: 0.05, rel: { '*fis': 6 }, g: { media: -4 } }, cpMin: 8 },
    { t: 'Deixar correr', d: 'Seis meses de manchete ruim.', ef: { g: { todos: -3, media: -2 } } },
    { t: 'Ir ao Supremo para barrar', d: 'Arrisca uma crise entre Poderes.', ef: { risco: 5, rel: { '*': -4 }, g: { media: -3 } } }] },
  { id: 'centrao', dyn: 'centrao' },
  { id: 'fatura', dyn: 'fatura', cond: 'fatura' },
  { id: 'hacker', t: 'Ataque hacker ao governo', x: 'Dados de 40 milhões de cidadãos vazados do sistema do INSS.', o: [
    { t: 'Criar a agência de cibersegurança', d: 'Resposta institucional.', ef: { despesa: { outras: 0.01 }, g: { media: 2 } } },
    { t: 'Culpar o governo anterior', d: 'Os sistemas eram antigos.', ef: { rel: { '*opp': -4 }, g: { todos: -1 } } },
    { t: 'Demitir a cúpula do INSS', d: 'Cabeças rolam.', ef: { cp: -2, g: { media: 3, serv: -3 } } }] },
  { id: 'stf', dyn: 'stf' },
  { id: 'g20', t: 'Cúpula internacional no Rio', x: 'Trinta chefes de Estado na cidade. O mundo olha para o Brasil por três dias.', o: [
    { t: 'Discursar sobre fome e clima', d: 'Aplauso lá fora.', ef: { mundo: 7, g: { pobres: 1, jovens: 2 } } },
    { t: 'Fechar acordos comerciais', d: 'Pragmático.', ef: { mundo: 3, confianca: 3, g: { empres: 4, agro: 3 } } },
    { t: 'Mandar o vice', d: 'Tem muita coisa aqui dentro.', ef: { mundo: -6 } }] },
  { id: 'violencia', t: 'Onda de violência no Ceará', x: 'Facções atacam ônibus e prédios públicos em Fortaleza há cinco noites.', o: [
    { t: 'Enviar a Força Nacional', d: 'Apoio ao estado.', ef: { despesa: { outras: 0.01 }, g: { media: 4, evang: 3 } } },
    { t: 'Decretar GLO com o Exército', d: 'Resposta dura e controversa.', ef: { mundo: -2, g: { media: 6, evang: 4, jovens: -5 } } },
    { t: 'Deixar com o governo estadual', d: 'Segurança é atribuição do estado.', ef: { g: { todos: -3, media: -3 } } }] },
  // 8 de janeiro, anistia e os Bolsonaro (simulação do jogo a partir da situação real do fim de 2026)
  { id: 'humanitaria', cond: 'humanitaria', t: 'Defesa pede prisão domiciliar humanitária para Jair Bolsonaro', x: 'Os advogados alegam problemas de saúde do ex-presidente, preso desde novembro de 2025. Quem decide é o STF; o governo só escolhe o que dizer.', o: [
    { t: 'Dizer que a decisão cabe ao Judiciário', d: 'Postura institucional. Ninguém fica satisfeito.', ef: { g: { media: 1 } } },
    { t: 'Defender a domiciliar publicamente', d: 'Agrada a direita e irrita a esquerda. O STF não decide por pressão.', ef: { g: { evang: 4, agro: 2, pobres: -2, jovens: -2 }, rel: { PL: 6, PT: -5 } } },
    { t: 'Criticar o pedido', d: 'Reforça o discurso de que a lei vale para todos.', ef: { g: { pobres: 2, jovens: 2, evang: -4 }, rel: { PL: -6 } } }] },
  { id: 'sancoesEUA', cond: 'sancoesEUA', t: 'Eduardo Bolsonaro pede novas sanções dos EUA contra autoridades brasileiras', x: 'Em 2025, os EUA impuseram tarifas a produtos brasileiros e sanções a um ministro do STF, com Eduardo fazendo campanha em Washington. Agora ele pede mais.', o: [
    { t: 'Negociar pelo Itamaraty', d: 'Evita a escalada. A direita diz que é pouco; parte da esquerda acha fraco.', ef: { risco: -2, g: { empres: 2, agro: 1 } } },
    { t: 'Responder com a Lei da Reciprocidade', d: 'Retaliação comercial prevista em lei de 2025. Agrada quem vê ataque à soberania; exportadores temem.', ef: { commodities: -4, cambio: 0.01, g: { media: 3, pobres: 2, agro: -4, empres: -3 }, rel: { PL: -6 } } },
    { t: 'Ignorar', d: 'Sem custo imediato. O assunto volta.', ef: { g: { media: -1 } } }] },
  { id: 'atoAnistia', cond: 'atoAnistia', t: 'Ato pela anistia lota a Avenida Paulista', x: 'Dezenas de milhares pedem anistia aos condenados do 8 de janeiro e a Jair Bolsonaro. Lideranças cobram o Congresso.', o: [
    { t: 'Receber os organizadores no Planalto', d: 'Aproxima o governo da direita; a esquerda reage.', ef: { g: { evang: 4, media: -3, jovens: -2 }, rel: { PL: 6, PT: -4 } } },
    { t: 'Dizer que não haverá anistia para golpe', d: 'Firma posição. A direita vai às redes.', ef: { g: { media: 2, pobres: 2, evang: -5 }, rel: { PL: -8 } } },
    { t: 'Propor a revisão das penas como meio-termo', d: 'Sinaliza a dosimetria sem perdoar os crimes.', ef: { g: { evang: 1, media: 1 }, rel: { PL: 2, MDB: 2, PSD: 2 } } }] },
  { id: 'voltaEduardo', cond: 'voltaEduardo', t: 'Eduardo Bolsonaro anuncia a volta ao Brasil', x: 'Com a anistia em vigor, o filho do ex-presidente diz que volta dos Estados Unidos. A denúncia por coação continua no STF.', o: [
    { t: 'Dizer que a lei vale para todos', d: 'Postura institucional.', ef: { g: { media: 1 } } },
    { t: 'Criticar a volta', d: 'Agrada a esquerda; a direita reage.', ef: { g: { pobres: 1, evang: -3 }, rel: { PL: -4 } } }] },
  // Crises disparadas pelo estado da economia
  { id: 'rebaixamento', cond: 'rebaixamento', t: 'Agência rebaixa a nota de crédito do Brasil', x: 'A trajetória da dívida levou uma das três grandes agências a cortar a nota soberana. Fundos estrangeiros começam a vender títulos.', o: [
    { t: 'Anunciar um pacote de corte de gastos', d: 'R$ 20 bi por ano em custeio e emendas.', ef: { despesa: { outras: -0.15 }, risco: -25, g: { serv: -4, pobres: -2 }, rel: { '*fis': -4 } } },
    { t: 'Dizer que a agência não entende o Brasil', d: 'Discurso de soberania.', ef: { risco: 25, cambio: 0.04, g: { pobres: 1 } } },
    { t: 'Prometer reforma fiscal para o ano que vem', d: 'O mercado espera para ver.', ef: { risco: 5 } }] },
  { id: 'arrecadacao', cond: 'arrecadacao', t: 'A arrecadação despencou', x: 'Com a economia andando de lado, a Receita arrecadou menos do que o previsto pelo quarto mês seguido. A meta fiscal do ano está em risco.', o: [
    { t: 'Contingenciar despesas discricionárias', d: 'Corta custeio e investimento do ano.', ef: { despesa: { outras: -0.1, investimento: -0.05 }, depois: temp({ outras: -0.1, investimento: -0.05 }, 'Fim do contingenciamento do ano'), risco: -10, g: { serv: -3 } } },
    { t: 'Mudar a meta fiscal', d: 'Admite déficit maior.', ef: { risco: 25, confianca: -3 } },
    { t: 'Subir o IOF', d: 'Arrecada rápido, sem passar pelo Congresso.', ef: { aliquota: { iof: 1.1 }, g: { media: -4, empres: -4 } } }] },
  { id: 'petroleo', cond: 'petroleo', t: 'O petróleo disparou no mercado internacional', x: 'Um conflito no Golfo Pérsico tirou 3 milhões de barris por dia do mercado. O barril subiu 30% em um mês.', o: [
    { t: 'Subsidiar o diesel por seis meses', d: 'Protege frete e alimentos, pesa nas contas.', ef: { despesa: { outras: 0.1 }, depois: { meses: 6, rotulo: 'Fim do subsídio ao diesel', despesa: { outras: -0.1 } }, oferta: 0.3, g: { agro: 3, trab: 2 } } },
    { t: 'Deixar a Petrobras repassar', d: 'Inflação sobe agora, contas preservadas.', ef: { oferta: 0.9, g: { todos: -3 } } },
    { t: 'Reduzir a CBS dos combustíveis', d: 'Abre mão de receita para segurar a bomba.', ef: { aliquota: { contrib: 0.98 }, oferta: 0.4, risco: 6 } }] },
  { id: 'commodities', cond: 'commodities', t: 'Boom das commodities', x: 'Soja e minério no maior preço em dez anos. Arrecadação acima do previsto e dólar em queda.', o: [
    { t: 'Abater dívida', d: 'O mercado adora.', ef: { divida: -0.8, risco: -10 } },
    { t: 'Investir em obras', d: 'Crescimento agora e capacidade depois.', ef: { despesa: { investimento: 0.08 }, depois: temp({ investimento: 0.08 }, 'Fim do reforço de obras do boom'), potencial: 0.05, defasagem: 24, g: { trab: 2 } } },
    { t: 'Ampliar programas sociais', d: 'Popularidade agora, despesa permanente.', ef: { despesa: { bolsa: 0.08 }, g: { pobres: 6 } } }] },
];

/* ===================== VOZES ===================== */
/**
 * Políticos reais que comentam o governo, um por grupo social. As falas são simulação do jogo, não declarações reais:
 * ficam no campo das ideias e da economia, sem acusações a ninguém. A tela marca isso ao lado do feed.
 */
export const VOZES = [
  { n: 'Romeu Zema', h: 'Novo-MG', g: 'empres', bom: ['Juro futuro caindo e conta no lugar. Quando acerta, a gente reconhece.', 'Menos Brasília atrapalhando, mais gente empreendendo. É por aí.'], ruim: ['Selic a {selic}% e o governo gastando. Quem paga é quem produz.', 'Dólar a R$ {dolar}. O mercado está mandando recado sobre o fiscal.'] },
  { n: 'Ciro Gomes', h: 'PSDB-CE', g: 'media', bom: ['Pela primeira vez em muito tempo, a classe média respira um pouco. Vamos ver se dura.', 'Medida correta. Eu venho dizendo isso há anos.'], ruim: ['Inflação de {ipca}% come o salário da classe média, e ninguém em Brasília parece ligar.', 'Falta projeto nacional. Sobra improviso.'] },
  { n: 'Michelle Bolsonaro', h: 'PL-DF', g: 'evang', bom: ['As famílias foram ouvidas desta vez. Seguimos orando pelo Brasil.', 'Quando o governo respeita a família, o povo percebe.'], ruim: ['As famílias brasileiras não vão esquecer. Em 2030, a resposta vem nas urnas.', 'Mais uma decisão de costas para quem acredita em valores.'] },
  { n: 'Nikolas Ferreira', h: 'PL-MG', g: 'jovens', bom: ['Tenho que admitir: essa foi boa. Não se acostumem.', 'Até que enfim uma notícia que o jovem comemora.'], ruim: ['Desemprego de {desemp}% e o governo fazendo propaganda. A juventude está vendo.', 'Vou fazer um vídeo explicando essa medida. Preparem a pipoca.'] },
  { n: 'Guilherme Boulos', h: 'PSOL-SP', g: 'trab', bom: ['Vitória de quem trabalha. É assim que se governa para a maioria.', 'Carteira assinada voltando. O povo sente no bolso.'], ruim: ['O trabalhador está pagando a conta de novo. Não vamos aceitar calados.', 'Com desemprego de {desemp}%, não dá para falar em ajuste nas costas do povo.'] },
  { n: 'Ronaldo Caiado', h: 'União-GO', g: 'agro', bom: ['O campo segurou o país mais uma vez, e o governo dessa vez não atrapalhou.', 'Dólar a R$ {dolar} e safra forte. Quem planta sustenta o Brasil.'], ruim: ['Brasília não entende quem produz. O agro não vai pagar essa conta.', 'Mais insegurança jurídica para o produtor rural.'] },
  { n: 'Gleisi Hoffmann', h: 'PT-PR', g: 'serv', bom: ['Serviço público valorizado é atendimento melhor para a população.', 'Respeito com quem faz o Estado funcionar. Era o mínimo.'], ruim: ['Arrocho no servidor não é responsabilidade fiscal, é desmonte.', 'Não dá para culpar o servidor por tudo.'] },
  { n: 'Marina Silva', h: 'Rede-AC', g: 'pobres', bom: ['Política pública que chega na ponta muda vidas. Esse é o caminho.', 'Nas periferias e no interior, a diferença já aparece.'], ruim: ['O gás e o alimento mais caros pesam primeiro em quem tem menos.', 'Os mais vulneráveis não podem ser a variável de ajuste.'] },
] as const;

export const UFS: Record<string, number> = { SP: 70, MG: 53, RJ: 46, BA: 39, RS: 31, PR: 30, PE: 25, CE: 22, MA: 18, GO: 17, PA: 17, SC: 16, PB: 12, ES: 10, PI: 10, AL: 9, RN: 8, AM: 8, MT: 8, MS: 8, DF: 8, SE: 8, RO: 8, TO: 8, AC: 8, AP: 8, RR: 8 };
export const NOMES = ['Ana', 'Carlos', 'Fernanda', 'José', 'Luciana', 'Marcos', 'Patrícia', 'Ricardo', 'Sandra', 'Tiago', 'Adriana', 'Bruno', 'Cláudia', 'Daniel', 'Elaine', 'Fábio', 'Gilberto', 'Helena', 'Ivan', 'Joana', 'Kátia', 'Leonardo', 'Márcia', 'Nelson', 'Otávio', 'Paulo', 'Raquel', 'Sérgio', 'Tânia', 'Vanessa', 'Wagner', 'Benedita', 'Célio', 'Dorinha', 'Edinho', 'Flávia', 'Hugo', 'Iara', 'Lídice', 'Mário', 'Neide', 'Osmar', 'Pedro', 'Rosa', 'Silas', 'Tabata'];
export const SOBRENOMES = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Ferreira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento', 'Carvalho', 'Araújo', 'Ribeiro', 'Barbosa', 'Rocha', 'Cavalcanti', 'Teixeira', 'Moreira', 'Mendes', 'Freitas', 'Cardoso', 'Monteiro', 'Batista', 'Vieira', 'Dantas', 'Fonseca', 'Coelho', 'Lacerda', 'Maia', 'Nogueira', 'Brandão', 'Pinheiro', 'Queiroz', 'Tavares', 'Leite', 'Bezerra', 'Aguiar', 'Macedo'];
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** Eleição presidencial: 1º turno em 6 e 2º turno em 27 de outubro de 2030. */
export const FIM_MES = 45; // outubro de 2030
export const ELEICAO_MES = 45;
/** Último mês jogado: dezembro de 2030. O sucessor toma posse em 5 de janeiro de 2031 (EC 111/2021). */
export const ULTIMO_MES = 47;
export const TOTAL_MESES = 48;
export const MUNICIPAL = 21; // outubro de 2028
