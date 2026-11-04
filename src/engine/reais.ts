import { DEPUTADOS_2026, SENADORES_2027 } from './parlamentares2026';
/**
 * Políticos reais que aparecem no jogo, com caricatura 3D (public/rostos, geradas no OpenArt).
 *
 * Partido: filiação conhecida no fim de 2026, usando os ids de partido do jogo (federações agrupam siglas).
 * Confira quando houver troca de partido. Tudo o que essas pessoas fazem ou dizem dentro do jogo é simulação:
 * as falas são inventadas pelo motor e nenhum acontecimento do mandato é real.
 */
export interface PoliticoReal {
  id: string;
  nome: string;
  /** nomes pelos quais o jogo reconhece a pessoa (comparação sem acento e sem caixa) */
  apelidos?: string[];
  partido: string;
  /** Sigla individual quando o jogo agrega partidos em uma federação. */
  sigla?:string;
  uf: string;
  fem: boolean;
  /** cargo de referência em 2026, mostrado como contexto */
  papel: string;
  /** pode ser nomeado ministro quando a pasta fica com o partido */
  ministeriavel: boolean;
  /** deputado federal: pode presidir a Câmara */
  deputado?: boolean;
  /** ministro do STF: fica fora do cartão de políticos */
  stf?: boolean;
  /** Fonte do cargo/filiação do retrato, quando cadastrada individualmente. */
  fonte?:string;
}

export const REAIS: PoliticoReal[] = [
  { id: 'lula', nome: 'Lula', apelidos: ['Luiz Inácio Lula da Silva', 'Lula da Silva'], partido: 'PT', uf: 'SP', fem: false, papel: 'Presidente da República', ministeriavel: false },
  { id: 'alckmin', nome: 'Geraldo Alckmin', apelidos: ['Alckmin'], partido: 'PSB', uf: 'SP', fem: false, papel: 'Vice-presidente', ministeriavel: true },
  { id: 'jair-bolsonaro', nome: 'Jair Bolsonaro', apelidos: ['Bolsonaro'], partido: 'PL', uf: 'RJ', fem: false, papel: 'Ex-presidente', ministeriavel: false },
  { id: 'flavio-bolsonaro', nome: 'Flávio Bolsonaro', apelidos: ['Flavio Bolsonaro'], partido: 'PL', uf: 'RJ', fem: false, papel: 'Senador', ministeriavel: true },
  { id: 'michelle-bolsonaro', nome: 'Michelle Bolsonaro', partido: 'PL', uf: 'DF', fem: true, papel: 'Senadora eleita pelo DF em 2026; posse em fevereiro de 2027', ministeriavel: false },
  { id: 'tarcisio', nome: 'Tarcísio de Freitas', apelidos: ['Tarcísio', 'Tarcisio'], partido: 'Republicanos', uf: 'SP', fem: false, papel: 'Governador de São Paulo', ministeriavel: true },
  { id: 'haddad', nome: 'Fernando Haddad', apelidos: ['Haddad'], partido: 'PT', uf: 'SP', fem: false, papel: 'Ex-ministro da Fazenda', ministeriavel: true },
  { id: 'tebet', nome: 'Simone Tebet', apelidos: ['Tebet'], partido: 'MDB', uf: 'MS', fem: true, papel: 'Ex-ministra do Planejamento', ministeriavel: true },
  { id: 'ciro', nome: 'Ciro Gomes', apelidos: ['Ciro'], partido: 'PSDB', uf: 'CE', fem: false, papel: 'Ex-governador do Ceará', ministeriavel: true },
  { id: 'hugo-motta', nome: 'Hugo Motta', partido: 'Republicanos', uf: 'PB', fem: false, papel: 'Deputado federal, presidente da Câmara até fevereiro de 2027', ministeriavel: false, deputado: true },
  { id: 'alcolumbre', nome: 'Davi Alcolumbre', apelidos: ['Alcolumbre'], partido: 'União-PP', uf: 'AP', fem: false, papel: 'Senador, presidente do Senado até fevereiro de 2027', ministeriavel: false },
  { id: 'lira', nome: 'Arthur Lira', apelidos: ['Lira'], partido: 'União-PP', uf: 'AL', fem: false, papel: 'Eleito senador por Alagoas em 2026; posse em fevereiro de 2027', ministeriavel: true },
  { id: 'zema', nome: 'Romeu Zema', apelidos: ['Zema'], partido: 'Novo', uf: 'MG', fem: false, papel: 'Ex-governador de Minas Gerais', ministeriavel: true },
  { id: 'caiado', nome: 'Ronaldo Caiado', apelidos: ['Caiado'], partido: 'União-PP', uf: 'GO', fem: false, papel: 'Ex-governador de Goiás', ministeriavel: true },
  { id: 'nikolas', nome: 'Nikolas Ferreira', apelidos: ['Nikolas'], partido: 'PL', uf: 'MG', fem: false, papel: 'Deputado federal', ministeriavel: true, deputado: true },
  { id: 'boulos', nome: 'Guilherme Boulos', apelidos: ['Boulos'], partido: 'PSOL-Rede', uf: 'SP', fem: false, papel: 'Ministro da Secretaria-Geral em 2026', ministeriavel: true, fonte: 'https://www.gov.br/secretariageral/pt-br/composicao/ministro/guilherme-castro-boulos' },
  { id: 'gleisi', nome: 'Gleisi Hoffmann', apelidos: ['Gleisi'], partido: 'PT', uf: 'PR', fem: true, papel: 'Ex-ministra das Relações Institucionais', ministeriavel: true },
  { id: 'marina', nome: 'Marina Silva', apelidos: ['Marina'], partido: 'PSOL-Rede', uf: 'AC', fem: true, papel: 'Ex-ministra do Meio Ambiente', ministeriavel: true },
  { id: 'kassab', nome: 'Gilberto Kassab', apelidos: ['Kassab'], partido: 'PSD', uf: 'SP', fem: false, papel: 'Presidente do PSD', ministeriavel: true },
  { id: 'paes', nome: 'Eduardo Paes', apelidos: ['Paes'], partido: 'PSD', uf: 'RJ', fem: false, papel: 'Prefeito do Rio de Janeiro', ministeriavel: true },
  { id: 'eduardo-bolsonaro', nome: 'Eduardo Bolsonaro', partido: 'PL', uf: 'SP', fem: false, papel: 'Mudou-se para os EUA em 2025; denunciado pela PGR por coação', ministeriavel: false },
  // Ampliação editorial: Câmara dos Deputados, eleitos de 2026, consulta em 3/11/2026.
  {id:'erika-hilton',sigla:'PSOL',nome:'Erika Hilton',apelidos:['Érika Hilton'],partido:'PSOL-Rede',uf:'SP',fem:true,papel:'Deputada federal reeleita em 2026',ministeriavel:false,fonte:'https://especial.camara.leg.br/posse2027/deputados-eleitos/'},
  {id:'samia-bomfim',sigla:'PSOL',nome:'Sâmia Bomfim',apelidos:['Samia Bomfim','Sâmia Bonfim'],partido:'PSOL-Rede',uf:'SP',fem:true,papel:'Deputada federal reeleita em 2026',ministeriavel:false,fonte:'https://especial.camara.leg.br/posse2027/deputados-eleitos/'},
  {id:'natalia-boulos',sigla:'PSOL',nome:'Natália Boulos',apelidos:['Natalia Szermeta','Natália Szermeta'],partido:'PSOL-Rede',uf:'SP',fem:true,papel:'Eleita deputada federal em 2026; posse em fevereiro de 2027',ministeriavel:false,fonte:'https://especial.camara.leg.br/posse2027/deputados-eleitos/'},
  {id:'guilherme-cortez',sigla:'PSOL',nome:'Guilherme Cortez',partido:'PSOL-Rede',uf:'SP',fem:false,papel:'Deputado estadual eleito deputado federal em 2026; posse em fevereiro de 2027',ministeriavel:false,fonte:'https://especial.camara.leg.br/posse2027/deputados-eleitos/'},
  {id:'lucas-pavanato',sigla:'PL',nome:'Lucas Pavanato',apelidos:['Lucas Pavannato'],partido:'PL',uf:'SP',fem:false,papel:'Vereador eleito deputado federal em 2026; posse em fevereiro de 2027',ministeriavel:false,fonte:'https://especial.camara.leg.br/posse2027/deputados-eleitos/'},
  {id:'tabata-amaral',sigla:'PSB',nome:'Tabata Amaral',apelidos:['Tábata Amaral'],partido:'PSB',uf:'SP',fem:true,papel:'Deputada federal reeleita em 2026',ministeriavel:false,fonte:'https://especial.camara.leg.br/posse2027/deputados-eleitos/'},
  {id:'duda-salabert',sigla:'PSOL',nome:'Duda Salabert',partido:'PSOL-Rede',uf:'MG',fem:true,papel:'Deputada federal reeleita em 2026 pelo PSOL',ministeriavel:false,fonte:'https://especial.camara.leg.br/posse2027/deputados-eleitos/'},
  {id:'andre-janones',sigla:'REDE',nome:'André Janones',apelidos:['Janones'],partido:'PSOL-Rede',uf:'MG',fem:false,papel:'Deputado federal reeleito em 2026 pela REDE',ministeriavel:false,fonte:'https://especial.camara.leg.br/posse2027/deputados-eleitos/'},
  // Supremo Tribunal Federal: composição no início de 2027 (justica.ts)
  { id: 'fachin', nome: 'Edson Fachin', apelidos: ['Fachin'], partido: 'Sem partido', uf: 'DF', fem: false, papel: 'Presidente do STF; indicado por Dilma Rousseff em 2015', ministeriavel: false, stf: true },
  { id: 'moraes', nome: 'Alexandre de Moraes', apelidos: ['Moraes'], partido: 'Sem partido', uf: 'DF', fem: false, papel: 'Ministro do STF; indicado por Michel Temer em 2017; relator dos processos do 8 de janeiro', ministeriavel: false, stf: true },
  { id: 'gilmar', nome: 'Gilmar Mendes', apelidos: ['Gilmar'], partido: 'Sem partido', uf: 'DF', fem: false, papel: 'Ministro do STF; indicado por Fernando Henrique Cardoso em 2002', ministeriavel: false, stf: true },
  { id: 'fux', nome: 'Luiz Fux', apelidos: ['Fux'], partido: 'Sem partido', uf: 'DF', fem: false, papel: 'Ministro do STF; indicado por Dilma Rousseff em 2011', ministeriavel: false, stf: true },
  { id: 'toffoli', nome: 'Dias Toffoli', apelidos: ['Toffoli'], partido: 'Sem partido', uf: 'DF', fem: false, papel: 'Ministro do STF; indicado por Lula em 2009', ministeriavel: false, stf: true },
  { id: 'carmen', nome: 'Cármen Lúcia', apelidos: ['Carmen Lucia'], partido: 'Sem partido', uf: 'DF', fem: true, papel: 'Ministra do STF; indicada por Lula em 2006', ministeriavel: false, stf: true },
  { id: 'nunes-marques', nome: 'Nunes Marques', partido: 'Sem partido', uf: 'DF', fem: false, papel: 'Ministro do STF; indicado por Jair Bolsonaro em 2020', ministeriavel: false, stf: true },
  { id: 'mendonca', nome: 'André Mendonça', apelidos: ['Mendonça', 'Andre Mendonca'], partido: 'Sem partido', uf: 'DF', fem: false, papel: 'Ministro do STF; indicado por Jair Bolsonaro em 2021', ministeriavel: false, stf: true },
  { id: 'zanin', nome: 'Cristiano Zanin', apelidos: ['Zanin'], partido: 'Sem partido', uf: 'DF', fem: false, papel: 'Ministro do STF; indicado por Lula em 2023', ministeriavel: false, stf: true },
  { id: 'dino', nome: 'Flávio Dino', apelidos: ['Dino', 'Flavio Dino'], partido: 'Sem partido', uf: 'DF', fem: false, papel: 'Ministro do STF; indicado por Lula em 2024', ministeriavel: false, stf: true },
  { id: 'messias', nome: 'Jorge Messias', apelidos: ['Messias'], partido: 'Sem partido', uf: 'DF', fem: false, papel: 'Ministro do STF; indicado por Lula em 2025 para a vaga de Luís Roberto Barroso', ministeriavel: false, stf: true },
];

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const INDICE = new Map<string, PoliticoReal>();
for (const r of REAIS) for (const n of [r.nome, ...(r.apelidos ?? [])]) INDICE.set(norm(n), r);

/** Encontra o político real pelo nome (ou apelido), ignorando acentos e caixa. */
export const realPorNome = (nome: string | undefined | null): PoliticoReal | undefined => (nome ? INDICE.get(norm(nome)) : undefined);
export const realPorId = (id: string) => REAIS.find((r) => r.id === id);
export const fotoReal = (r: PoliticoReal) => TEM_CARICATURA_3D.has(r.id) ? `/rostos/2026/${r.id}.webp` : `/rostos/${r.id}.webp`;

/**
 * Quem ocupa cada ministério: a k-ésima pasta de um partido (na ordem da Esplanada) vai para o k-ésimo político real
 * ministeriável desse partido, seguido da base nominal do Congresso. Se acumular pastas, conserva o mesmo nome real.
 */
export function ministroReal(min: Record<string, string>, ordemPastas: string[], pasta: string, excluir: string[]): PoliticoReal | null {
  const partido = min[pasta];
  const fora = new Set(excluir.map(norm));
  const conhecidos = REAIS.filter((r) => r.ministeriavel && r.partido === partido && !fora.has(norm(r.nome)));
  const nominais: PoliticoReal[] = [...DEPUTADOS_2026, ...SENADORES_2027].filter((r) => r.p === partido && !fora.has(norm(r.nome)) && !conhecidos.some((c) => norm(c.nome) === norm(r.nome))).map((r) => ({ id: r.codigo, nome: r.nome, partido: r.p, uf: r.uf, fem: r.fem, papel: 'Nomeação simulada; base nominal de 2026', ministeriavel: true }));
  const candidatos = [...conhecidos, ...nominais];
  const k = ordemPastas.filter((p) => min[p] === partido).indexOf(pasta);
  return k >= 0 && candidatos.length ? candidatos[k % candidatos.length] : null;
}

/** Deputado real do partido que pode presidir a Câmara, se houver. */
export const deputadoReal = (partido: string, excluir?: string) => REAIS.find((r) => r.deputado && r.partido === partido && r.nome !== excluir && DEPUTADOS_2026.some((d) => norm(d.nome) === norm(r.nome)));

/** Seleção editorial de 20 figuras conhecidas; não representa um ranking de popularidade. */
export const DESTAQUES_20 = REAIS.filter((r) => !r.stf).slice(0, 20);
export const TEM_CARICATURA_3D = new Set([...DESTAQUES_20.map((r) => r.id),'erika-hilton','samia-bomfim','natalia-boulos','guilherme-cortez','lucas-pavanato','tabata-amaral','duda-salabert','andre-janones']);
/** Elenco com retratos publicados; a galeria não muda as cadeiras do Congresso. */
export const ELENCO_POLITICO = REAIS.filter(r=>!r.stf&&TEM_CARICATURA_3D.has(r.id));
