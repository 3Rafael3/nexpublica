/**
 * Eleição presidencial de 2030, estado por estado.
 *
 * Geografia: resultados oficiais e eleitorado do 2º turno de 2026 por UF (TSE), consultados em 02/11/2026.
 * Sobre ela entram a força nacional do governo (aprovação, economia, promessas) e o humor dos grupos sociais de cada
 * região. A média ponderada pelo eleitorado reproduz o resultado nacional.
 */
import type { GrupoId } from './dados';
import { RESULTADO_UF_2026 } from './resultado2026';
import { REAIS, realPorNome } from './reais';

export type Regiao = 'Norte' | 'Nordeste' | 'Centro-Oeste' | 'Sudeste' | 'Sul';
export const REGIOES: Regiao[] = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];

/** eleitores em milhões (TSE, 2026) e votos válidos de Lula no 2º turno de 2026, em % */
export const UF_DADOS: Record<string, { nome: string; regiao: Regiao; eleitores: number; esq2026: number; pos: [number, number] }> = {
  AC: { nome: 'Acre', regiao: 'Norte', ...RESULTADO_UF_2026.AC, pos: [0, 2] },
  AM: { nome: 'Amazonas', regiao: 'Norte', ...RESULTADO_UF_2026.AM, pos: [1, 1] },
  RR: { nome: 'Roraima', regiao: 'Norte', ...RESULTADO_UF_2026.RR, pos: [2, 0] },
  AP: { nome: 'Amapá', regiao: 'Norte', ...RESULTADO_UF_2026.AP, pos: [4, 0] },
  PA: { nome: 'Pará', regiao: 'Norte', ...RESULTADO_UF_2026.PA, pos: [3, 1] },
  RO: { nome: 'Rondônia', regiao: 'Norte', ...RESULTADO_UF_2026.RO, pos: [1, 2] },
  TO: { nome: 'Tocantins', regiao: 'Norte', ...RESULTADO_UF_2026.TO, pos: [3, 2] },
  MA: { nome: 'Maranhão', regiao: 'Nordeste', ...RESULTADO_UF_2026.MA, pos: [4, 1] },
  CE: { nome: 'Ceará', regiao: 'Nordeste', ...RESULTADO_UF_2026.CE, pos: [5, 1] },
  RN: { nome: 'Rio Grande do Norte', regiao: 'Nordeste', ...RESULTADO_UF_2026.RN, pos: [6, 1] },
  PI: { nome: 'Piauí', regiao: 'Nordeste', ...RESULTADO_UF_2026.PI, pos: [4, 2] },
  PE: { nome: 'Pernambuco', regiao: 'Nordeste', ...RESULTADO_UF_2026.PE, pos: [5, 2] },
  PB: { nome: 'Paraíba', regiao: 'Nordeste', ...RESULTADO_UF_2026.PB, pos: [6, 2] },
  BA: { nome: 'Bahia', regiao: 'Nordeste', ...RESULTADO_UF_2026.BA, pos: [5, 3] },
  AL: { nome: 'Alagoas', regiao: 'Nordeste', ...RESULTADO_UF_2026.AL, pos: [6, 3] },
  SE: { nome: 'Sergipe', regiao: 'Nordeste', ...RESULTADO_UF_2026.SE, pos: [6, 4] },
  MT: { nome: 'Mato Grosso', regiao: 'Centro-Oeste', ...RESULTADO_UF_2026.MT, pos: [2, 2] },
  MS: { nome: 'Mato Grosso do Sul', regiao: 'Centro-Oeste', ...RESULTADO_UF_2026.MS, pos: [2, 3] },
  GO: { nome: 'Goiás', regiao: 'Centro-Oeste', ...RESULTADO_UF_2026.GO, pos: [3, 3] },
  DF: { nome: 'Distrito Federal', regiao: 'Centro-Oeste', ...RESULTADO_UF_2026.DF, pos: [4, 3] },
  SP: { nome: 'São Paulo', regiao: 'Sudeste', ...RESULTADO_UF_2026.SP, pos: [3, 4] },
  MG: { nome: 'Minas Gerais', regiao: 'Sudeste', ...RESULTADO_UF_2026.MG, pos: [4, 4] },
  ES: { nome: 'Espírito Santo', regiao: 'Sudeste', ...RESULTADO_UF_2026.ES, pos: [5, 4] },
  RJ: { nome: 'Rio de Janeiro', regiao: 'Sudeste', ...RESULTADO_UF_2026.RJ, pos: [4, 5] },
  PR: { nome: 'Paraná', regiao: 'Sul', ...RESULTADO_UF_2026.PR, pos: [3, 5] },
  SC: { nome: 'Santa Catarina', regiao: 'Sul', ...RESULTADO_UF_2026.SC, pos: [3, 6] },
  RS: { nome: 'Rio Grande do Sul', regiao: 'Sul', ...RESULTADO_UF_2026.RS, pos: [3, 7] },
};
export const SIGLAS_UF = Object.keys(UF_DADOS);
const TOTAL_ELEITORES = SIGLAS_UF.reduce((a, k) => a + UF_DADOS[k].eleitores, 0);
/** Centro do padrão regional, ponderado pelo eleitorado das 27 UFs. Não é a totalização nacional dos votos válidos. */
export const ESQ2026_NACIONAL = SIGLAS_UF.reduce((a, k) => a + UF_DADOS[k].esq2026 * UF_DADOS[k].eleitores, 0) / TOTAL_ELEITORES;

/** Peso de cada grupo social no voto de cada região (aproximação do perfil do eleitorado). */
const PERFIL: Record<Regiao, Partial<Record<GrupoId, number>>> = {
  Nordeste: { pobres: 0.5, trab: 0.2, evang: 0.15, media: 0.15 },
  Norte: { pobres: 0.35, trab: 0.25, evang: 0.25, agro: 0.15 },
  'Centro-Oeste': { agro: 0.35, evang: 0.25, media: 0.2, empres: 0.2 },
  Sudeste: { media: 0.35, trab: 0.25, evang: 0.2, empres: 0.2 },
  Sul: { media: 0.3, agro: 0.25, evang: 0.25, empres: 0.2 },
};

/** Desvio de cada região, em pontos: grupos que aprovam o governo acima da média puxam a região a favor. */
export function desvioRegional(ag: Record<GrupoId, number>, aprov: number): Record<Regiao, number> {
  return Object.fromEntries(REGIOES.map((r) => [r, Object.entries(PERFIL[r]).reduce((a, [g, w]) => a + (w ?? 0) * (ag[g as GrupoId] - aprov) * 0.3, 0)])) as Record<Regiao, number>;
}

/**
 * Votação do governo em cada UF, dado o resultado nacional. `lado` é +1 para governo de esquerda, -1 de direita e
 * algo entre os dois para o centro: o mapa de 2026 se inverte para um governo de direita.
 */
export function votoPorUF(nacional: number, lado: number, desvio: Record<Regiao, number>): Record<string, number> {
  const bruto = Object.fromEntries(SIGLAS_UF.map((k) => { const u = UF_DADOS[k]; return [k, (u.esq2026 - ESQ2026_NACIONAL) * lado + desvio[u.regiao]]; }));
  const media = SIGLAS_UF.reduce((a, k) => a + bruto[k] * UF_DADOS[k].eleitores, 0) / TOTAL_ELEITORES;
  return Object.fromEntries(SIGLAS_UF.map((k) => [k, Math.max(4, Math.min(96, nacional + bruto[k] - media))]));
}

/** Soma por região, ponderada pelo eleitorado. */
export function porRegiao(uf: Record<string, number>): Record<Regiao, number> {
  return Object.fromEntries(REGIOES.map((r) => {
    const ks = SIGLAS_UF.filter((k) => UF_DADOS[k].regiao === r);
    const tot = ks.reduce((a, k) => a + UF_DADOS[k].eleitores, 0);
    return [r, ks.reduce((a, k) => a + uf[k] * UF_DADOS[k].eleitores, 0) / tot];
  })) as Record<Regiao, number>;
}

/** Lado do governo no mapa: ideologia negativa é esquerda. */
export const ladoDoGoverno = (ideo: number) => Math.max(-1, Math.min(1, -ideo / 1.0));

/**
 * Candidatos de 2030. Quem governa pode disputar a reeleição, salvo no segundo mandato seguido (art. 14, §5º); nesse
 * caso o partido lança um nome real, se houver. O adversário é o nome real mais forte do campo oposto.
 */
export function candidatos(x: { nome: string; partido: string; ideo: number; podeReeleger: boolean; vice: { nome: string } }) {
  const presidente = realPorNome(x.nome);
  const candidato = x.podeReeleger
    ? { nome: x.nome, real: presidente?.id ?? null }
    : (() => { const r = REAIS.find((p) => p.partido === x.partido && p.ministeriavel && p.nome !== x.nome && p.nome !== x.vice.nome); return r ? { nome: r.nome, real: r.id } : { nome: 'o candidato do governo', real: null }; })();
  const esquerda = x.ideo < 0;
  const ordem = esquerda ? ['tarcisio', 'michelle-bolsonaro', 'zema', 'caiado'] : ['haddad', 'boulos', 'ciro'];
  const op = ordem.map((id) => REAIS.find((r) => r.id === id)!).find((r) => r && r.nome !== x.nome && r.nome !== candidato.nome && r.partido !== x.partido)!;
  return { candidato, oponente: { nome: op.nome, real: op.id, partido: op.partido } };
}
