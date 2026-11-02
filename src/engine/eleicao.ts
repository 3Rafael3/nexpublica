/**
 * Eleição presidencial de 2030, estado por estado.
 *
 * Geografia: o mapa parte do padrão real do 2º turno de 2022 em cada UF (TSE): a votação do candidato de esquerda
 * e o eleitorado. O resultado de 2026 não muda o desenho regional de forma relevante, e o jogo usa 2022 como base.
 * Sobre ela entram a força nacional do governo (aprovação, economia, promessas) e o humor dos grupos sociais de cada
 * região. A média ponderada pelo eleitorado reproduz o resultado nacional.
 */
import type { GrupoId } from './dados';
import { REAIS, realPorNome } from './reais';

export type Regiao = 'Norte' | 'Nordeste' | 'Centro-Oeste' | 'Sudeste' | 'Sul';
export const REGIOES: Regiao[] = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];

/** eleitores em milhões (TSE, 2022) e votos válidos do candidato de esquerda no 2º turno de 2022, em % */
export const UF_DADOS: Record<string, { nome: string; regiao: Regiao; eleitores: number; esq2022: number; pos: [number, number] }> = {
  AC: { nome: 'Acre', regiao: 'Norte', eleitores: 0.59, esq2022: 29.7, pos: [0, 2] },
  AM: { nome: 'Amazonas', regiao: 'Norte', eleitores: 2.65, esq2022: 51.1, pos: [1, 1] },
  RR: { nome: 'Roraima', regiao: 'Norte', eleitores: 0.37, esq2022: 23.9, pos: [2, 0] },
  AP: { nome: 'Amapá', regiao: 'Norte', eleitores: 0.55, esq2022: 48.6, pos: [4, 0] },
  PA: { nome: 'Pará', regiao: 'Norte', eleitores: 6.08, esq2022: 54.8, pos: [3, 1] },
  RO: { nome: 'Rondônia', regiao: 'Norte', eleitores: 1.22, esq2022: 29.3, pos: [1, 2] },
  TO: { nome: 'Tocantins', regiao: 'Norte', eleitores: 1.09, esq2022: 51.4, pos: [3, 2] },
  MA: { nome: 'Maranhão', regiao: 'Nordeste', eleitores: 5.04, esq2022: 71.1, pos: [4, 1] },
  CE: { nome: 'Ceará', regiao: 'Nordeste', eleitores: 6.82, esq2022: 70.0, pos: [5, 1] },
  RN: { nome: 'Rio Grande do Norte', regiao: 'Nordeste', eleitores: 2.55, esq2022: 65.1, pos: [6, 1] },
  PI: { nome: 'Piauí', regiao: 'Nordeste', eleitores: 2.57, esq2022: 76.9, pos: [4, 2] },
  PE: { nome: 'Pernambuco', regiao: 'Nordeste', eleitores: 7.02, esq2022: 66.9, pos: [5, 2] },
  PB: { nome: 'Paraíba', regiao: 'Nordeste', eleitores: 3.09, esq2022: 66.6, pos: [6, 2] },
  BA: { nome: 'Bahia', regiao: 'Nordeste', eleitores: 11.29, esq2022: 72.1, pos: [5, 3] },
  AL: { nome: 'Alagoas', regiao: 'Nordeste', eleitores: 2.29, esq2022: 58.7, pos: [6, 3] },
  SE: { nome: 'Sergipe', regiao: 'Nordeste', eleitores: 1.70, esq2022: 67.2, pos: [6, 4] },
  MT: { nome: 'Mato Grosso', regiao: 'Centro-Oeste', eleitores: 2.47, esq2022: 34.9, pos: [2, 2] },
  MS: { nome: 'Mato Grosso do Sul', regiao: 'Centro-Oeste', eleitores: 2.01, esq2022: 40.3, pos: [2, 3] },
  GO: { nome: 'Goiás', regiao: 'Centro-Oeste', eleitores: 4.93, esq2022: 41.3, pos: [3, 3] },
  DF: { nome: 'Distrito Federal', regiao: 'Centro-Oeste', eleitores: 2.20, esq2022: 41.2, pos: [4, 3] },
  SP: { nome: 'São Paulo', regiao: 'Sudeste', eleitores: 34.67, esq2022: 44.8, pos: [3, 4] },
  MG: { nome: 'Minas Gerais', regiao: 'Sudeste', eleitores: 16.29, esq2022: 50.2, pos: [4, 4] },
  ES: { nome: 'Espírito Santo', regiao: 'Sudeste', eleitores: 2.92, esq2022: 41.9, pos: [5, 4] },
  RJ: { nome: 'Rio de Janeiro', regiao: 'Sudeste', eleitores: 12.83, esq2022: 43.5, pos: [4, 5] },
  PR: { nome: 'Paraná', regiao: 'Sul', eleitores: 8.48, esq2022: 37.6, pos: [3, 5] },
  SC: { nome: 'Santa Catarina', regiao: 'Sul', eleitores: 5.49, esq2022: 30.7, pos: [3, 6] },
  RS: { nome: 'Rio Grande do Sul', regiao: 'Sul', eleitores: 8.59, esq2022: 43.7, pos: [3, 7] },
};
export const SIGLAS_UF = Object.keys(UF_DADOS);
const TOTAL_ELEITORES = SIGLAS_UF.reduce((a, k) => a + UF_DADOS[k].eleitores, 0);
/** resultado nacional da esquerda em 2022 reconstruído pelos estados (≈ 50,9%) */
export const ESQ2022_NACIONAL = SIGLAS_UF.reduce((a, k) => a + UF_DADOS[k].esq2022 * UF_DADOS[k].eleitores, 0) / TOTAL_ELEITORES;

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
 * algo entre os dois para o centro: o mapa de 2022 se inverte para um governo de direita.
 */
export function votoPorUF(nacional: number, lado: number, desvio: Record<Regiao, number>): Record<string, number> {
  const bruto = Object.fromEntries(SIGLAS_UF.map((k) => { const u = UF_DADOS[k]; return [k, (u.esq2022 - ESQ2022_NACIONAL) * lado + desvio[u.regiao]]; }));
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
