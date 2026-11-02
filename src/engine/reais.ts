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
  uf: string;
  fem: boolean;
  /** cargo de referência em 2026, mostrado como contexto */
  papel: string;
  /** pode ser nomeado ministro quando a pasta fica com o partido */
  ministeriavel: boolean;
  /** deputado federal: pode presidir a Câmara */
  deputado?: boolean;
}

export const REAIS: PoliticoReal[] = [
  { id: 'lula', nome: 'Lula', apelidos: ['Luiz Inácio Lula da Silva', 'Lula da Silva'], partido: 'PT', uf: 'SP', fem: false, papel: 'Presidente da República', ministeriavel: false },
  { id: 'alckmin', nome: 'Geraldo Alckmin', apelidos: ['Alckmin'], partido: 'PSB', uf: 'SP', fem: false, papel: 'Vice-presidente', ministeriavel: true },
  { id: 'jair-bolsonaro', nome: 'Jair Bolsonaro', apelidos: ['Bolsonaro'], partido: 'PL', uf: 'RJ', fem: false, papel: 'Ex-presidente', ministeriavel: false },
  { id: 'flavio-bolsonaro', nome: 'Flávio Bolsonaro', apelidos: ['Flavio Bolsonaro'], partido: 'PL', uf: 'RJ', fem: false, papel: 'Senador', ministeriavel: true },
  { id: 'michelle-bolsonaro', nome: 'Michelle Bolsonaro', partido: 'PL', uf: 'DF', fem: true, papel: 'Presidente do PL Mulher', ministeriavel: false },
  { id: 'tarcisio', nome: 'Tarcísio de Freitas', apelidos: ['Tarcísio', 'Tarcisio'], partido: 'Republicanos', uf: 'SP', fem: false, papel: 'Governador de São Paulo', ministeriavel: true },
  { id: 'haddad', nome: 'Fernando Haddad', apelidos: ['Haddad'], partido: 'PT', uf: 'SP', fem: false, papel: 'Ex-ministro da Fazenda', ministeriavel: true },
  { id: 'tebet', nome: 'Simone Tebet', apelidos: ['Tebet'], partido: 'MDB', uf: 'MS', fem: true, papel: 'Ex-ministra do Planejamento', ministeriavel: true },
  { id: 'ciro', nome: 'Ciro Gomes', apelidos: ['Ciro'], partido: 'PSDB', uf: 'CE', fem: false, papel: 'Ex-governador do Ceará', ministeriavel: true },
  { id: 'hugo-motta', nome: 'Hugo Motta', partido: 'Republicanos', uf: 'PB', fem: false, papel: 'Deputado federal, presidente da Câmara até fevereiro de 2027', ministeriavel: false, deputado: true },
  { id: 'alcolumbre', nome: 'Davi Alcolumbre', apelidos: ['Alcolumbre'], partido: 'União-PP', uf: 'AP', fem: false, papel: 'Senador, presidente do Senado até fevereiro de 2027', ministeriavel: false },
  { id: 'lira', nome: 'Arthur Lira', apelidos: ['Lira'], partido: 'União-PP', uf: 'AL', fem: false, papel: 'Deputado federal', ministeriavel: true, deputado: true },
  { id: 'zema', nome: 'Romeu Zema', apelidos: ['Zema'], partido: 'Novo', uf: 'MG', fem: false, papel: 'Ex-governador de Minas Gerais', ministeriavel: true },
  { id: 'caiado', nome: 'Ronaldo Caiado', apelidos: ['Caiado'], partido: 'União-PP', uf: 'GO', fem: false, papel: 'Ex-governador de Goiás', ministeriavel: true },
  { id: 'nikolas', nome: 'Nikolas Ferreira', apelidos: ['Nikolas'], partido: 'PL', uf: 'MG', fem: false, papel: 'Deputado federal', ministeriavel: true, deputado: true },
  { id: 'boulos', nome: 'Guilherme Boulos', apelidos: ['Boulos'], partido: 'PSOL-Rede', uf: 'SP', fem: false, papel: 'Ex-ministro da Secretaria-Geral', ministeriavel: true },
  { id: 'gleisi', nome: 'Gleisi Hoffmann', apelidos: ['Gleisi'], partido: 'PT', uf: 'PR', fem: true, papel: 'Ex-ministra das Relações Institucionais', ministeriavel: true },
  { id: 'marina', nome: 'Marina Silva', apelidos: ['Marina'], partido: 'PSOL-Rede', uf: 'AC', fem: true, papel: 'Ex-ministra do Meio Ambiente', ministeriavel: true },
  { id: 'kassab', nome: 'Gilberto Kassab', apelidos: ['Kassab'], partido: 'PSD', uf: 'SP', fem: false, papel: 'Presidente do PSD', ministeriavel: true },
  { id: 'paes', nome: 'Eduardo Paes', apelidos: ['Paes'], partido: 'PSD', uf: 'RJ', fem: false, papel: 'Prefeito do Rio de Janeiro', ministeriavel: true },
];

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const INDICE = new Map<string, PoliticoReal>();
for (const r of REAIS) for (const n of [r.nome, ...(r.apelidos ?? [])]) INDICE.set(norm(n), r);

/** Encontra o político real pelo nome (ou apelido), ignorando acentos e caixa. */
export const realPorNome = (nome: string | undefined | null): PoliticoReal | undefined => (nome ? INDICE.get(norm(nome)) : undefined);
export const realPorId = (id: string) => REAIS.find((r) => r.id === id);
export const fotoReal = (r: PoliticoReal) => `/rostos/${r.id}.webp`;

/**
 * Quem ocupa cada ministério: a k-ésima pasta de um partido (na ordem da Esplanada) vai para o k-ésimo político real
 * ministeriável desse partido. Sem ninguém disponível, volta null e o jogo usa um nome fictício.
 */
export function ministroReal(min: Record<string, string>, ordemPastas: string[], pasta: string, excluir: string[]): PoliticoReal | null {
  const partido = min[pasta];
  const fora = new Set(excluir.map(norm));
  const candidatos = REAIS.filter((r) => r.ministeriavel && r.partido === partido && !fora.has(norm(r.nome)));
  const k = ordemPastas.filter((p) => min[p] === partido).indexOf(pasta);
  return k >= 0 && k < candidatos.length ? candidatos[k] : null;
}

/** Deputado real do partido que pode presidir a Câmara, se houver. */
export const deputadoReal = (partido: string, excluir?: string) => REAIS.find((r) => r.deputado && r.partido === partido && r.nome !== excluir);
