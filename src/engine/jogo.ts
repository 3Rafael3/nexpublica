import {prepararContinuidade,registrarContinuidade} from './continuidade';
import {prepararDebateLegado} from './experiencias';
import {registrarEscolhaNarrativa,tituloOpcaoEvento} from './narrativa';
/**
 * Orquestra um mandato: liga economia, Congresso, opinião pública, eventos e imprensa.
 * Todas as funções recebem o estado e devolvem um estado novo (o original não é alterado).
 */
import { deputadoReal } from './reais';
import type { Gestao } from './gestao-tipos';
import { apoioGovernadores, impactoFederativo } from './federacao';
import { REFORMA_INICIAL, eventoReforma, type EstadoReforma } from './reforma';
import { explicarRodada,type BalancoRodada } from './consequencias';
import { candidatos, desvioRegional, ladoDoGoverno, votoPorUF } from './eleicao';
import { JUSTICA_INICIAL, situacao, type EstadoJustica, type Situacao } from './justica';
import { montarPropria, type ConfigPropria, type Proposta } from './propria';
import { CRESC_MAX, CRESC_MIN, FATOR_GATILHO, FATOR_NORMAL, crescimentoPermitido, despesaPrevista, limiteInicial, novoLimite, receitaRealEntre, receitaTotal, type LimiteFiscal } from './arcabouco';
import { Rng, RngNeutro, clamp } from './rng';
import {
  AJUSTE_META, DESPESAS, economiaInicial, emReais, passoEconomia, politicaInicial, primarioMeta, RECEITAS, ano,
  type DespesaId, type Economia, type Politica, type ReceitaId,
} from './economia';
import {
  COMPROMISSOS, DIFS, ELEICAO_MES, ESPECTROS, EVENTOS, FIM_MES, G, GRUPOS, M, MESES, MUNICIPAL, P, PARTIDOS, PASTAS, ULTIMO_MES, VOZES,
  type CompromissoId, type DifId, type Efeito, type EspectroId, type Evento, type GrupoId, type Instrumento, type Medida, type OpcaoEvento,
} from './dados';
import { estimar, geraDeputados, geraSenadores, porPartido, votar, type ContextoVoto, type Parlamentar, type ResultadoVotacao, type TipoVotacao } from './congresso';
import {
  ACRESCIMOS, ELEICAO_MESA, JURIDICO, MES_LDO, MES_LOA, MES_PARECER_TCU, MES_PLOA, PROJETOS_CONGRESSO, emRecesso, juridico, prazoMP, proximaSessao, trancaMP,
  type Dispositivo,
} from './processo';
import {
  avaliarContas, candidatosPGR, candidatosSTF, deferenciaSTF, geraSTF, LEGITIMADOS, PERFIS_PGR, pgrInicial, sorteiaRelator,
  type AcaoSTF, type Indicacao, type MinistroSTF, type Parecer, type PGR,
} from './instituicoes';
import { pessoa } from './pessoas';
import { CENARIOS, type ModoInicio } from './cenarios';
import { calcOpiniao, explicarVariacao, type Fator, type Opiniao } from './opiniao';

export const VERSAO_ESTADO = 6;
/** Baixa só a primeira letra quando o texto começa com palavra comum; siglas como IPCA, PIB e PRF ficam intactas. */
const inicialMinuscula = (t: string) => (/^[A-ZÀ-Ú][a-zà-ú]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
export type HistExtra = 'renda' | 'informalidade' | 'reservas' | 'balanca' | 'confianca' | 'juros' | 'receita';
/** Limite de despesa do ano (LC 200/2023). Mandatos salvos antes desta regra recebem o limite calculado na hora. */
export const limiteFiscal = (s: EstadoJogo): LimiteFiscal => s.orc.lim ?? limiteInicial(s.econ, s.pol, ano(s.mes));
/** Folga do limite: quanto ainda cabe de despesa nova no ano, em % do PIB. Negativa quando a despesa já passou do limite. */
export const folgaFiscal = (s: EstadoJogo) => limiteFiscal(s).limite - despesaPrevista(s.econ, s.pol);
export { CRESC_MAX, CRESC_MIN, despesaPrevista };
/** Situação de Jair Bolsonaro, Eduardo Bolsonaro e dos condenados do 8 de janeiro. */
export const situacaoJustica = (s: EstadoJogo) => situacao(s.vig.map((v) => v.id), s.justica ?? JUSTICA_INICIAL);
/** Medidas que distribuem benefícios: vedadas no ano da eleição (Lei 9.504/1997, art. 73, §10). */
const VEDADAS_ANO_ELEITORAL = ['bolsa', 'casa'];
const ANO_ELEITORAL = 36; // janeiro de 2030
const INICIO_DEFESO = 42; // julho de 2030: três meses antes da eleição

export interface ItemFeed { mes: number; k: 'm' | 'p' | 's'; txt: string; autor?: string; h?: string }
export interface Decisao { mes: number; tipo: string; descricao: string; dados?: Record<string, unknown> }
export interface Pendencia { mes: number; ef: Efeito; rotulo: string; src?: string }
/** Projeto aprovado pelo Congresso, à espera de sanção ou veto (art. 66). */
export interface Autografo {
  n: number; titulo: string; d: string; tipo: 'PL' | 'PLP' | 'PLV'; ideo: number; mes: number;
  origem: 'governo' | 'congresso' | 'mp';
  medida?: string; projeto?: string; ef?: Efeito; inconst?: string;
  acrescimos: Dispositivo[];
}
/** Veto à espera da sessão conjunta do Congresso (art. 66, §§4º a 6º). */
export interface VetoPendente {
  n: number; titulo: string; total: boolean; itens: Dispositivo[]; mes: number; ideo: number; vies: number;
  motivo: 'inconst' | 'interesse'; medida?: string; projeto?: string; ef?: Efeito;
}
export interface Contestavel { k: 'item' | 'pdl'; titulo: string; risco: number; ef?: Efeito; medida?: string }
export interface MPEmTramite { id: string; ed: number; vota: number; tranca: number }

export interface EstadoJogo {
  /** Correspondências, notas, preferências e relatos; opcional em saves anteriores. */
  eventosEncadeados?:import('./continuidade').FioEvento[];
  tutorial?:import('./tutorial').TutorialMandato;
  vidaPresidencial?:import('./experiencias').VidaPresidencial;
  capituloIA?:import('./narrativa').CapituloIA;
  memoriaNarrativa?:import('./narrativa').MemoriaNarrativa[];
  /** Pareceres ficcionais de IA, sem efeitos até uma decisão explícita. */
  gabineteIA?: import('./gabinete-ia').ConsultaGabinete[];
  /** Agenda, cooperação por UF e projetos persistentes; ausente em saves anteriores. */
  gestao?: Gestao;
  ultimoBalanco?:BalancoRodada;
  v: number;
  rng: number;
  seedParlamento: number;
  nome: string;
  /** Rosto do presidente: variação do gerador e se é feminino. */
  avatar: { variacao: number; fem: boolean };
  esp: EspectroId;
  dif: DifId;
  ideo: number;
  partido: string;
  mes: number;
  comp: CompromissoId[];
  econ: Economia;
  pol: Politica;
  /** Humor positivo por grupo: some rápido. */
  mood: Record<GrupoId, number>;
  /** Humor negativo por grupo: o eleitor demora mais a esquecer. */
  moodNeg: Record<GrupoId, number>;
  /** Quanto cada grupo já ganhou recentemente: o próximo agrado rende menos. */
  saturacao: Record<GrupoId, number>;
  /** Despesa permanente nova criada no ano (% do PIB) e o ano em que o teto foi furado. */
  despesaNovaAno: number;
  furouTeto: number | null;
  /** Ressentimento de cada partido (perdeu ministério, foi recusado, teve ministro afastado). */
  magoa: Record<string, number>;
  /** Emendas recebidas que o partido ainda vai cobrar. */
  fatura: Record<string, number>;
  presCamara: { nome: string; p: string; uf: string };
  /** Medida liberada para votação depois de negociar com o presidente da Câmara. */
  pautaLiberada: string | null;
  lua: number;
  op: Opiniao;
  mundo: number;
  cp: number;
  rel: Record<string, number>;
  min: Record<string, string>;
  vig: { id: string; mes: number; despesaDiferida?:Partial<Record<DespesaId,number>> }[];
  usadas: Record<string, number>;
  pend: Pendencia[];
  hist: Record<'aprov' | 'pib' | 'ipca' | 'desemprego' | 'dbgg' | 'selic' | 'cambio' | 'primario' | 'risco', number[]>
    /** séries acrescentadas depois: em mandatos antigos começam no meio, por isso são opcionais */
    & Partial<Record<HistExtra, number[]>>;
  agHist: Record<GrupoId, number[]>;
  feed: ItemFeed[];
  ev: Evento | null;
  evRes: number | null;
  evHist: Record<string, number>;
  medida: { id: string; st: 'ok' | 'mp' | 'no' | 'retirada' | 'gaveta' | 'sancao' | 'vetada'; placar?: string } | null;
  mps: MPEmTramite[];
  /* ---- processo legislativo ---- */
  presSenado: { nome: string; p: string; uf: string };
  /** Medida com urgência constitucional pedida neste mês (art. 64, §1º). */
  urgente: string | null;
  /** Mês em que o presidente convocou o Congresso extraordinariamente (art. 57, §6º, II). */
  convocado: number | null;
  /** Medida rejeitada: só volta a partir deste mês (arts. 60, §5º, 62, §10, e 67). */
  bloq: Record<string, number>;
  autografos: Autografo[];
  vetos: VetoPendente[];
  leis: { id: string; titulo: string; mes: number }[];
  pdlTentado: string[];
  contestaveis: Contestavel[];
  seq: number;
  /* ---- órgãos ---- */
  stf: MinistroSTF[];
  acoes: AcaoSTF[];
  contestados: string[];
  pgr: PGR;
  indicacoes: Indicacao[];
  tcu: { pareceres: Parecer[]; alertas: Record<number, number>; ignorados: Record<number, number> };
  /** propostas criadas pelo jogador (registradas no catálogo ao carregar) */
  propostas?: Proposta[];
  /** STF, 8 de janeiro e anistia; ausente em mandatos salvos antes desta regra */
  justica?: EstadoJustica & { ultima?: Situacao };
  /** reforma tributária do consumo (EC 132/2023); ausente em mandatos salvos antes desta regra */
  reforma?: EstadoReforma;
  orc: {
    metas: Record<number, number>; duodecimo: boolean; gatilho: number | null;
    /** limite de despesa do ano corrente (LC 200/2023) */
    lim?: LimiteFiscal;
    /** ano em que a despesa obrigatória passou do limite mesmo depois dos bloqueios */
    pressao?: number | null;
  };
  tetoFurado: number[];
  congelou: number[];
  emendaPix: number[];
  crimes: string[];
  escandalos: number;
  denuncia: number | null;
  pronun: number;
  baixa: number;
  impeach: number | null;
  lido: number;
  /** Alavancas de decreto já usadas neste mês (uma mudança por instrumento por mês). */
  alavancasMes: string[];
  st: { aprovadas: number; rejeitadas: number; emendas: number; ministros: number; piorIpca: number; minAprov: number; maxAprov: number; sobreviveu: boolean; pibs: number[]; municipal: { bom: boolean; cap: number } | null };
  fim: { tipo: 'eleito' | 'derrotado' | 'impeachment'; pct?: number; motivo?: string } | null;
  /* ---- chapa ---- */
  modo: ModoInicio;
  vice: { nome: string; partido: string };
  coligacao: string[];
  /** false para quem já está no segundo mandato seguido: em 2030 o campo lança um sucessor. */
  podeReeleger: boolean;
  /** Resultado da eleição de outubro de 2030. */
  urna: {
    turno1: number; turno2: number | null; venceu: boolean; foiAo2: boolean; sucessor: boolean;
    /** candidatos reais e mapa por UF (votos válidos do governo no turno decisivo); ausentes em mandatos antigos */
    candidato?: string; oponente?: string; oponentePartido?: string; opo1?: number; uf?: Record<string, number>;
  } | null;
  /** pesquisas mensais de 2º turno a partir de julho de 2029: % dos votos válidos do candidato do governo */
  pesquisas?: { mes: number; gov: number }[];
  /** Decisões ainda não enviadas ao banco. */
  log: Decisao[];
}

/* ---------- utilidades ---------- */
const cache = new Map<number, { dep: Parlamentar[]; sen: Parlamentar[] }>();
export function parlamento(s: EstadoJogo) {
  let c = cache.get(s.seedParlamento);
  if (!c) { c = { dep: geraDeputados(s.seedParlamento), sen: geraSenadores(s.seedParlamento) }; cache.set(s.seedParlamento, c); }
  return c;
}
export const ctx = (s: EstadoJogo): ContextoVoto => ({ rel: s.rel, aprov: s.op.aprov, mes: s.mes, apoioUF: s.gestao ? apoioGovernadores(s) : undefined });
export const dataMes = (i: number) => `${MESES[i % 12]} de ${2027 + Math.floor(i / 12)}`;
export const dataCurta = (i: number) => `${MESES[i % 12].slice(0, 3)}/${27 + Math.floor(i / 12)}`;
export const f = (n: number, d = 1) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const clone = <T,>(x: T): T => structuredClone(x);
export function comRng<T>(s: EstadoJogo, fn: (r: Rng) => T): T { const r = new Rng(s.rng); const out = fn(r); s.rng = r.s; return out; }
const registraDecisao = (s: EstadoJogo, tipo: string, descricao: string, dados?: Record<string, unknown>) => s.log.push({ mes: s.mes, tipo, descricao, dados });
const emVigor = (s: EstadoJogo, id: string) => s.vig.some((v) => v.id === id);

/* ---------- novo mandato ---------- */
export interface ConfigPosse {
  nome: string;
  dif: DifId;
  comp: CompromissoId[];
  avatar?: { variacao: number; fem: boolean };
  /** Como o mandato começa: a chapa eleita em 2026, a derrotada (hipótese) ou um personagem criado do zero. */
  modo?: ModoInicio;
  /** Modo livre: partido do presidente, vice e coligação. */
  partido?: string;
  vice?: { nome: string; partido: string };
  coligacao?: string[];
  /** Compatibilidade: campo político sem partido escolhido. */
  esp?: EspectroId;
}
/** Partidos que um personagem próprio pode escolher. */
export const PARTIDOS_ESCOLHA = PARTIDOS.filter((p) => p.cad >= 5);
const espectroDe = (ideo: number) => [...ESPECTROS].sort((a, b) => Math.abs(a.ideo - ideo) - Math.abs(b.ideo - ideo))[0];

export function novoJogo(cfg: ConfigPosse, seed = Math.floor(Math.random() * 1e9)): EstadoJogo {
  const modo: ModoInicio = cfg.modo ?? 'livre';
  const cen = modo === 'livre' ? null : CENARIOS[modo];
  const partido = cen?.partido ?? cfg.partido ?? ESPECTROS.find((e) => e.id === (cfg.esp ?? 'centro'))!.partido;
  const ideo = P[partido].ideo;
  const esp = espectroDe(ideo);
  const vice = cen ? { nome: cen.viceNome, partido: cen.vicePartido } : { nome: (cfg.vice?.nome ?? '').trim().slice(0, 40), partido: cfg.vice?.partido && P[cfg.vice.partido] ? cfg.vice.partido : partido };
  const coligacao = [...new Set([partido, vice.partido, ...(cen?.coligacao ?? cfg.coligacao ?? [])])].filter((id) => P[id] && P[id].cad > 0).slice(0, 6);
  const apoio = cen?.apoio ?? [];
  const dif = DIFS[cfg.dif];
  const econ = economiaInicial();
  const zeros = () => Object.fromEntries(GRUPOS.map((g) => [g.id, 0])) as Record<GrupoId, number>;
  const mood = zeros();
  const s: EstadoJogo = {
    v: VERSAO_ESTADO, rng: seed, seedParlamento: seed ^ 0x1234, nome: cfg.nome.trim().slice(0, 40) || 'Presidente', avatar: cfg.avatar ?? { variacao: 0, fem: false }, esp: esp.id, dif: cfg.dif,
    ideo, partido, mes: 0, comp: cfg.comp.slice(0, 3), econ, pol: politicaInicial(), mood, moodNeg: zeros(), saturacao: zeros(), lua: dif.lua,
    despesaNovaAno: 0, furouTeto: null, magoa: {}, fatura: {}, presCamara: { nome: '', p: '', uf: '' }, pautaLiberada: null,
    op: calcOpiniao(econ, ideo, mood, dif.lua), mundo: 52, cp: dif.cp, rel: {}, min: {}, vig: [], usadas: {}, pend: [],
    hist: { aprov: [], pib: [], ipca: [], desemprego: [], dbgg: [], selic: [], cambio: [], primario: [], risco: [] },
    agHist: Object.fromEntries(GRUPOS.map((g) => [g.id, []])) as unknown as Record<GrupoId, number[]>,
    feed: [], ev: null, evRes: null, evHist: {}, medida: null, mps: [], pronun: -9, baixa: 0, impeach: null, lido: 0, alavancasMes: [],
    st: { aprovadas: 0, rejeitadas: 0, emendas: 0, ministros: 0, piorIpca: 0, minAprov: 100, maxAprov: 0, sobreviveu: false, pibs: [], municipal: null },
    fim: null, log: [],
    presSenado: { nome: '', p: '', uf: '' }, urgente: null, convocado: null, bloq: {}, autografos: [], vetos: [], leis: [], pdlTentado: [], contestaveis: [], seq: 0,
    stf: geraSTF(seed), acoes: [], contestados: [], pgr: pgrInicial(seed), indicacoes: [],
    tcu: { pareceres: [], alertas: {}, ignorados: {} }, orc: { metas: { 0: 0.5, 1: 1.0, 2: 1.0, 3: 1.0 }, duodecimo: false, gatilho: null },
    tetoFurado: [], congelou: [], emendaPix: [], crimes: [], escandalos: 0, denuncia: null,
    modo, vice, coligacao, podeReeleger: cen?.podeReeleger ?? true, urna: null,
  };
  PARTIDOS.forEach((p) => {
    const d = Math.abs(p.ideo - s.ideo);
    const base = clamp(50 - d * 10 * (1 - p.fis * 0.6) + p.fis * 8 + dif.rel, 5, 75);
    s.rel[p.id] = p.id === s.partido ? 88 : coligacao.includes(p.id) ? clamp(base + 18, 0, 82) : apoio.includes(p.id) ? clamp(base + 8, 0, 75) : base;
  });
  // ministério: cinco pastas para o partido do presidente; o resto para a coligação e os aliados de governo
  const proprias = ['faz', 'casa', 'educ', 'just', 'rel'];
  const outros = PARTIDOS.filter((p) => p.cad > 0 && !coligacao.includes(p.id) && !apoio.includes(p.id) && p.id !== s.partido)
    .map((p) => ({ p, sc: p.fis * 1.5 - Math.abs(p.ideo - s.ideo) * 0.7 })).sort((a, b) => b.sc - a.sc).map((x) => x.p.id);
  const aliados = [...coligacao.filter((id) => id !== s.partido), ...apoio.filter((id) => id !== s.partido), ...outros].slice(0, 5);
  let k = 0;
  PASTAS.forEach((pa) => (s.min[pa.id] = proprias.includes(pa.id) || !aliados.length ? s.partido : aliados[k++ % aliados.length]));
  PARTIDOS.forEach((p) => { s.magoa[p.id] = 0; s.fatura[p.id] = 0; });
  // até fevereiro, seguem as Mesas eleitas em 2025: Republicanos na Câmara, União Brasil no Senado
  // até fevereiro de 2027 seguem os presidentes eleitos em 2025: Hugo Motta na Câmara e Davi Alcolumbre no Senado
  s.presCamara = { nome: 'Hugo Motta', p: 'Republicanos', uf: 'PB' };
  s.presSenado = { nome: 'Davi Alcolumbre', p: 'União-PP', uf: 'AP' };
  s.orc.lim = limiteInicial(s.econ, s.pol);
  s.reforma = { ...REFORMA_INICIAL };
  s.justica = { ...JUSTICA_INICIAL, pedidos: [] };
  registra(s);
  const tit = s.avatar.fem ? 'Presidenta' : 'Presidente';
  s.feed.unshift({ mes: 0, k: 'm', txt: `${tit} ${s.nome} (${s.partido}) toma posse em 5 de janeiro${s.vice.nome ? `, ao lado de ${s.vice.nome} (${s.vice.partido})` : `, com vice do ${s.vice.partido}`}` });
  s.feed.unshift({ mes: 0, k: 's', txt: `Ministério anunciado: ${PASTAS.filter((p) => s.min[p.id] !== s.partido).length} das 12 pastas vão para partidos aliados.` });
  registraDecisao(s, 'posse', `Posse (${modo === 'eleito' ? 'chapa eleita em 2026' : modo === 'derrotado' ? 'chapa derrotada em 2026, hipótese' : 'personagem próprio'}), partido ${partido}, dificuldade ${dif.nome}`, { comp: s.comp, coligacao });
  return s;
}

function registra(s: EstadoJogo) {
  const e = s.econ;
  s.hist.aprov.push(s.op.aprov); s.hist.pib.push(e.crescimento); s.hist.ipca.push(e.ipca); s.hist.desemprego.push(e.desemprego);
  s.hist.dbgg.push(e.dbgg); s.hist.selic.push(e.selic); s.hist.cambio.push(e.cambio); s.hist.primario.push(e.primario); s.hist.risco.push(e.risco);
  const extra: Record<HistExtra, number> = { receita: receitaTotal(e), renda: e.rendaMedia, informalidade: e.informalidade, reservas: e.reservas, balanca: e.balanca, confianca: e.confianca, juros: e.juros };
  for (const [k, v] of Object.entries(extra)) (s.hist[k as HistExtra] ??= []).push(v);
  GRUPOS.forEach((g) => s.agHist[g.id].push(s.op.ag[g.id]));
}
const humorTotal = (s: EstadoJogo) => Object.fromEntries(GRUPOS.map((g) => [g.id, s.mood[g.id] + s.moodNeg[g.id]])) as Record<GrupoId, number>;
export const recalcula = (s: EstadoJogo) => {
  s.op = calcOpiniao(s.econ, s.ideo, humorTotal(s), s.lua);
  if (s.gestao) {
    const delta = impactoFederativo(s);
    for (const g of GRUPOS) s.op.ag[g.id] = clamp(s.op.ag[g.id] + delta, 3, 96);
    s.op.aprov = GRUPOS.reduce((a,g) => a + s.op.ag[g.id]*g.peso,0);
  }
};

/* ---------- efeitos ---------- */
function proximoJaneiro(mes: number) { return (Math.floor(mes / 12) + 1) * 12; }

export function aplicarEfeito(s: EstadoJogo, ef: Efeito, src?: string, sinal: 1 | -1 = 1) {
  const e = s.econ;
  if (ef.aliquota) for (const [k, v] of Object.entries(ef.aliquota) as [ReceitaId, number][]) {
    const aumento = sinal > 0 ? v > 1 : v < 1;
    // anterioridade e noventena: aumentos de IR valem em janeiro; de CBS e IPI, em 90 dias
    if (sinal > 0 && aumento && src && (k === 'ir' || k === 'contrib' || k === 'ipi')) {
      const quando = k === 'ir' ? proximoJaneiro(s.mes) : s.mes + 3;
      s.pend.push({ mes: quando, ef: { aliquota: { [k]: v } }, rotulo: `Começa a valer o aumento de ${k === 'ir' ? 'Imposto de Renda' : k === 'ipi' ? 'Imposto Seletivo e IPI' : 'CBS'}`, src });
    } else {
      s.pol.aliquota[k] = clamp(sinal > 0 ? s.pol.aliquota[k] * v : s.pol.aliquota[k] / v, 0.5, 1.6);
    }
  }
  if (ef.despesa) for (const [k, v] of Object.entries(ef.despesa) as [DespesaId, number][]) e.despesaEstrutural[k] = Math.max(0, e.despesaEstrutural[k] + v * sinal);
  if (ef.despesa && src && (M[src] || src.startsWith('lei:')) && sinal > 0) {
    const nova = Object.values(ef.despesa).reduce((a, b) => a + (b ?? 0), 0);
    s.despesaNovaAno += nova;
    // estoura quem cria despesa sem folga no limite do ano (LC 200/2023)
    if (nova > 1e-9 && folgaFiscal(s) < -1e-9 && s.furouTeto !== ano(s.mes)) {
      s.furouTeto = ano(s.mes);
      if (!s.tetoFurado.includes(ano(s.mes))) s.tetoFurado.push(ano(s.mes));
      if (s.tetoFurado.length >= 2 && !s.crimes.some((c) => c.startsWith('Descumprimento'))) s.crimes.push('Descumprimento reiterado do limite de despesas (LC 200/2023 e Lei de Responsabilidade Fiscal)');
      e.risco = clamp(e.risco + 30, 60, 900); e.confianca = clamp(e.confianca - 5, 5, 95); e.credibilidadeBC = clamp(e.credibilidadeBC - 4, 0, 100);
      s.feed.unshift({ mes: s.mes, k: 'm', txt: `Governo estoura o limite do arcabouço fiscal de ${ano(s.mes)}; juros futuros disparam` });
      registraDecisao(s, 'fiscal', `Limite de despesa nova de ${ano(s.mes)} estourado`);
    }
  }
  if (ef.potencial && sinal > 0) e.pendentes.push({ mes: e.mes + (ef.defasagem ?? 12), potencial: ef.potencial, rotulo: src && M[src] ? `${M[src].n} começa a elevar o crescimento potencial` : 'Investimento amplia a capacidade da economia' });
  if (ef.oferta) e.choqueOferta += ef.oferta * sinal;
  if (ef.demanda) e.choqueDemanda += ef.demanda * sinal;
  if (ef.risco) e.risco = clamp(e.risco + ef.risco * sinal, 60, 900);
  if (ef.confianca) e.confianca = clamp(e.confianca + ef.confianca * sinal, 5, 95);
  if (ef.cambio) e.choqueCambio += ef.cambio * sinal;
  if (ef.divida && sinal > 0) e.dbgg += ef.divida;
  if (ef.commodities) e.commodities += ef.commodities * sinal;
  if (ef.vendaReservas && sinal > 0) comRng(s, (r) => {
    const aceita = !s.pol.bcAutonomo || r.next() < 0.7;
    if (aceita) { s.pol.vendaReservas += ef.vendaReservas!; s.feed.unshift({ mes: s.mes, k: 'm', txt: `Banco Central anuncia venda de US$ ${ef.vendaReservas} bi das reservas` }); }
    else s.feed.unshift({ mes: s.mes, k: 'm', txt: 'Banco Central diz que o câmbio é flutuante e não vende reservas' });
  });
  if (ef.politica) {
    if (sinal > 0) Object.assign(s.pol, ef.politica);
    else { const base = politicaInicial(); for (const k of Object.keys(ef.politica) as (keyof typeof ef.politica)[]) (s.pol as unknown as Record<string, unknown>)[k] = base[k]; }
  }
  if (ef.g) for (const [k, v] of Object.entries(ef.g) as [GrupoId | 'todos', number][]) {
    const alvos = k === 'todos' ? GRUPOS.map((g) => g.id) : [k];
    for (const gid of alvos) {
      if (sinal < 0) { s.mood[gid] -= v * 0.6; continue; }
      if (v > 0) {
        // retorno decrescente: quem acabou de ganhar valoriza menos o próximo agrado
        s.mood[gid] += (v * 15) / (15 + s.saturacao[gid]);
        s.saturacao[gid] += v;
      } else s.moodNeg[gid] += v;
    }
  }
  if (ef.magoa && sinal > 0) for (const [k, v] of Object.entries(ef.magoa)) s.magoa[k] = clamp((s.magoa[k] ?? 0) + v, 0, 60);
  if (ef.mundo) s.mundo = clamp(s.mundo + ef.mundo * sinal, 0, 100);
  if (ef.cp && sinal > 0) s.cp = clamp(s.cp + ef.cp, 0, 99);
  if (ef.rel) for (const [k, v] of Object.entries(ef.rel)) PARTIDOS.forEach((p) => {
    const hit = k === '*' || k === p.id || (k === '*fis' && p.fis >= 0.7) || (k === '*opp' && s.rel[p.id] < 35);
    if (hit && p.id !== s.partido) s.rel[p.id] = clamp(s.rel[p.id] + v * sinal, 0, 100);
  });
  if (ef.depois && sinal > 0) {
    const { meses, rotulo, ...resto } = ef.depois;
    s.pend.push({ mes: s.mes + meses, ef: resto, rotulo, src });
  }
  recalcula(s);
}

/** Registra despesa efetivamente maturada para que a revogação não desfaça gasto futuro não aplicado. */
export function aplicarPendencia(s:EstadoJogo,p:Pendencia) {
  aplicarEfeito(s,p.ef,p.ef.despesa?p.src:undefined);
  const v=s.vig.find(v=>v.id===p.src);
  if(v&&p.ef.despesa){v.despesaDiferida??={};for(const [k,valor]of Object.entries(p.ef.despesa))v.despesaDiferida[k as DespesaId]=(v.despesaDiferida[k as DespesaId]??0)+(valor??0);}
}

function revogar(s: EstadoJogo, id: string) {
  const m = M[id];
  if(!m||!s.vig.some(v=>v.id===id))return;
  const despesaDiferida=s.vig.find(v=>v.id===id)?.despesaDiferida;
  const diferidas=new Set(s.pend.filter(p=>p.src===id).flatMap(p=>Object.keys(p.ef.aliquota??{})));
  s.vig = s.vig.filter((v) => v.id !== id);
  s.pend = s.pend.filter((p) => p.src !== id);
  s.econ.pendentes = s.econ.pendentes.filter((p) => !p.rotulo.startsWith(m.n));
  const { depois: _d, potencial: _p, divida: _dv, ...reversivel } = m.ef;
  const aliquota=Object.fromEntries(Object.entries(reversivel.aliquota??{}).filter(([k])=>!diferidas.has(k)));
  aplicarEfeito(s, {...reversivel,aliquota}, undefined, -1);
  if(despesaDiferida)aplicarEfeito(s,{despesa:despesaDiferida},undefined,-1);
}

/* ---------- medidas ---------- */
export function medidaBloqueada(s: EstadoJogo, id: string) {
  const usada = s.usadas[id];
  return emVigor(s, id) || (usada != null && s.mes - usada < 6) || vedadaEleitoral(s, id) || (s.bloq[id] ?? -1) > s.mes || s.mps.some((x) => x.id === id) || s.autografos.some((a) => a.medida === id);
}
export const vedadaEleitoral = (s: EstadoJogo, id: string) => s.mes >= ANO_ELEITORAL && (VEDADAS_ANO_ELEITORAL.includes(id) || !!(M[id] as Medida & { distribui?: boolean } | undefined)?.distribui);

/** Põe as propostas do jogador no catálogo e na tabela de risco jurídico (o resto do motor as trata como qualquer medida). */
export function registrarPropostas(s: EstadoJogo) {
  for (const p of s.propostas ?? []) { M[p.medida.id] = p.medida; JURIDICO[p.medida.id] = p.juridico; }
}
/** Cria uma proposta do jogador. Ela ainda precisa ser assinada e seguir o rito do instrumento escolhido. */
export function criarPropria(s0: EstadoJogo, cfg: ConfigPropria): { s: EstadoJogo; id: string } {
  const s = clone(s0);
  const id = `propria-${(s.propostas?.length ?? 0) + 1}`;
  const p = montarPropria(cfg, id);
  (s.propostas ??= []).push(p);
  registrarPropostas(s);
  registraDecisao(s, 'proposta', `Proposta própria criada: ${p.medida.n} (${p.medida.tipo})`);
  return { s, id };
}
export const defesoEleitoral = (s: EstadoJogo) => s.mes >= INICIO_DEFESO && s.mes <= ELEICAO_MES;
/** O Congresso só vota fora do recesso, ou se o presidente o convocar (art. 57, §6º, II). */
export const congressoVotando = (s: EstadoJogo) => !emRecesso(s.mes) || s.convocado === s.mes;
/** MP com mais de 45 dias tranca a pauta da Câmara para projetos de lei ordinária (art. 62, §6º; MS 27.931). */
export const mpTrancando = (s: EstadoJogo) => (congressoVotando(s) ? s.mps.find((x) => x.tranca <= s.mes) ?? null : null);

/** Motivo pelo qual a medida não pode ser assinada agora, ou null. */
export function impedimento(s: EstadoJogo, id: string): string | null {
  const m = M[id];
  if(!m)return 'Medida não encontrada.';
  const propria=s.propostas?.find(p=>p.medida.id===id)?.medida;
  if(propria?.desenvolvimento&&!s.vig.some(v=>v.id===id)&&s.vig.filter(v=>s.propostas?.some(p=>p.medida.id===v.id&&p.medida.desenvolvimento)).length>=3)return 'Capacidade de gestão: há três programas de desenvolvimento vigentes. Revogue um antes de ampliar a carteira; regra de jogabilidade, não limite legal.';
  if(Object.entries(m.ef.despesa??{}).some(([k,v])=>s.econ.despesaEstrutural[k as DespesaId]+s.pend.reduce((a,p)=>a+Math.min(0,p.ef.despesa?.[k as DespesaId]??0),0)+(v??0)+(m.ef.depois?.despesa?.[k as DespesaId]??0)<-1e-9))return 'A compensação ultrapassa a despesa disponível na rubrica.';
  if(Object.values(m.ef.aliquota??{}).some(v=>!Number.isFinite(v)||v!>1.6||v!<=0))return 'A proposta tributária excede os limites de carga do modelo.';
  if(s.propostas?.some(p=>p.medida.id===id)&&Object.entries(m.ef.aliquota??{}).some(([k,v])=>s.pol.aliquota[k as ReceitaId]*(v??1)>1.6+1e-9||s.pol.aliquota[k as ReceitaId]*(v??1)<.5-1e-9))return 'A carga resultante ultrapassa os limites do modelo. Reduza esta fonte de financiamento.';
  const alvo=(m as Medida & {revoga?:string}).revoga;
  if(alvo){
    const original=M[alvo];
    if(!original||!s.vig.some(v=>v.id===alvo))return 'A medida selecionada não está mais em vigor.';
    if(!['Decreto','PL','PLP'].includes(original.tipo))return 'Este instrumento exige um procedimento próprio de revisão.';
    if(original.tipo!=='Decreto'&&!['PL','PLP'].includes(m.tipo))return 'Revogar uma lei exige nova lei aprovada pelo Congresso.';
    if(original.tipo==='PLP'&&m.tipo!=='PLP')return 'A matéria complementar precisa de projeto de lei complementar.';
  }
  if (s.gestao?.projetos.some(p=>(p.medida===id||p.origemMedida===id) && p.fase!=='encerrado')) return 'Este projeto já está em tramitação. Acompanhe-o no Congresso.';
  if (emVigor(s, id)) return 'Já está em vigor.';
  if (s.mps.some((x) => x.id === id)) return 'A medida provisória ainda tramita no Congresso.';
  if (s.autografos.some((a) => a.medida === id)) return 'Aprovada, aguarda a sua sanção.';
  const b = s.bloq[id];
  if (b != null && b > s.mes) return b >= 900 ? 'Declarada inconstitucional pelo STF.' : `Rejeitada nesta sessão legislativa. Só volta em ${dataMes(b)} (${m.tipo === 'PEC' ? 'art. 60, §5º' : m.tipo === 'MP' ? 'art. 62, §10' : 'art. 67'}).`;
  if (vedadaEleitoral(s, id)) return 'Vedada no ano da eleição (Lei 9.504/1997, art. 73, §10).';
  const usada = s.usadas[id];
  if (usada != null && s.mes - usada < 6) return 'Usada há menos de seis meses.';
  if (m.tipo !== 'Decreto' && m.tipo !== 'MP' && !congressoVotando(s)) return s.mes === 0 ? 'Recesso: os deputados e senadores eleitos tomam posse em 1º de fevereiro.' : 'Congresso em recesso. Convoque uma sessão extraordinária para votar.';
  const tr = mpTrancando(s);
  if (m.tipo === 'PL' && tr) return `Pauta da Câmara trancada pela MP "${M[tr.id].n}" (art. 62, §6º). Vote a MP antes.`;
  return null;
}
/** Quanto a medida consome da folga do arcabouço no ano. */
export function custoTeto(s: EstadoJogo, id: string) {
  const d = M[id].ef.despesa;
  const custo = d ? Object.values(d).reduce((a, b) => a + (b ?? 0), 0) : 0;
  const folga = folgaFiscal(s);
  return { custo, folga, limite: limiteFiscal(s).limite, estoura: custo > 1e-9 && custo > folga + 1e-9 };
}
/** Chance de o presidente da Câmara engavetar um projeto do governo. */
export function chanceGaveta(s: EstadoJogo, tipo: Instrumento) {
  if (tipo === 'Decreto' || tipo === 'MP') return 0;
  const p = s.presCamara.p;
  const base = clamp((52 - s.rel[p] + (s.magoa[p] ?? 0)) / 55, 0, 0.75);
  return tipo === 'PL' ? base * 0.6 : base;
}
/** O presidente do Senado também controla a pauta da Casa. */
export function chanceGavetaSenado(s: EstadoJogo, tipo: Instrumento) {
  if (tipo === 'Decreto' || tipo === 'MP') return 0;
  const p = s.presSenado.p;
  return clamp((48 - s.rel[p] + (s.magoa[p] ?? 0)) / 70, 0, 0.5) * (tipo === 'PL' ? 0.5 : 0.8);
}

function entrarEmVigor(s: EstadoJogo, id: string) {
  const alvo=(M[id] as typeof M[string]&{revoga?:string}).revoga;
  if(alvo)revogar(s,alvo);
  s.vig.push({ id, mes: s.mes }); s.usadas[id] = s.mes; aplicarEfeito(s, M[id].ef, id);
  if (id === 'congela') s.congelou.push(ano(s.mes));
}

/** Decreto e MP valem na hora. Projetos voltam pedindo votação. */
export function assinar(s0: EstadoJogo, id: string): { s: EstadoJogo; precisaVotar: boolean } {
  const s = clone(s0);
  const m = M[id];
  if (s.medida || impedimento(s, id)) return { s, precisaVotar: false };
  if (m.tipo === 'Decreto' || m.tipo === 'MP') {
    entrarEmVigor(s, id);
    if (m.tipo === 'Decreto') { s.medida = { id, st: 'ok' }; s.st.aprovadas++; s.feed.unshift({ mes: s.mes, k: 'm', txt: `Decreto publicado no Diário Oficial: ${m.n}` }); }
    else {
      s.medida = { id, st: 'mp' };
      s.mps.push({ id, ed: s.mes, vota: prazoMP(s.mes), tranca: trancaMP(s.mes) });
      s.feed.unshift({ mes: s.mes, k: 'm', txt: `Governo edita medida provisória: ${m.n}. Vale já; o Congresso tem até 120 dias para votar` });
    }
    registraDecisao(s, 'medida', `${m.tipo}: ${m.n}`, { id });
    return { s, precisaVotar: false };
  }
  if (s.pautaLiberada !== id) {
    const gaveta = comRng(s, (r) => r.next() < chanceGaveta(s, m.tipo));
    if (gaveta) {
      s.medida = { id, st: 'gaveta' };
      s.feed.unshift({ mes: s.mes, k: 'm', txt: `Presidente da Câmara, ${s.presCamara.nome} (${s.presCamara.p}), engaveta ${m.tipo === 'PEC' ? 'a PEC' : 'o projeto'} do governo: ${m.n}` });
      registraDecisao(s, 'gaveta', `${m.n} engavetada pelo presidente da Câmara`);
      return { s, precisaVotar: false };
    }
  }
  s.pautaLiberada = null;
  return { s, precisaVotar: true };
}

/** Negociar a pauta: custa capital político e libera a votação neste mês. */
export function negociarPauta(s0: EstadoJogo): EstadoJogo {
  const s = clone(s0);
  if (!s.medida || s.medida.st !== 'gaveta' || s.cp < 6) return s;
  s.cp -= 6; s.rel[s.presCamara.p] = clamp(s.rel[s.presCamara.p] + 4, 0, 100);
  s.pautaLiberada = s.medida.id; s.medida = null;
  registraDecisao(s, 'pauta', `Pauta negociada com o presidente da Câmara`);
  return s;
}
/**
 * Urgência constitucional (art. 64, §§1º e 2º): só para projeto de lei do presidente. Se a Casa não votar em 45 dias,
 * a pauta tranca. Força a votação nas duas Casas, mas irrita quem controla a pauta.
 */
export function pedirUrgencia(s0: EstadoJogo): EstadoJogo {
  const s = clone(s0);
  if (!s.medida || s.medida.st !== 'gaveta' || M[s.medida.id].tipo === 'PEC') return s;
  s.rel[s.presCamara.p] = clamp(s.rel[s.presCamara.p] - 6, 0, 100);
  s.rel[s.presSenado.p] = clamp(s.rel[s.presSenado.p] - 3, 0, 100);
  s.magoa[s.presCamara.p] = clamp((s.magoa[s.presCamara.p] ?? 0) + 4, 0, 60);
  s.urgente = s.medida.id; s.pautaLiberada = s.medida.id;
  s.feed.unshift({ mes: s.mes, k: 'm', txt: `Planalto pede urgência constitucional para ${M[s.medida.id].n}; Câmara e Senado têm 45 dias cada` });
  registraDecisao(s, 'urgencia', `Urgência constitucional: ${M[s.medida.id].n}`);
  s.medida = null;
  return s;
}
export function desistirDaGaveta(s0: EstadoJogo): EstadoJogo {
  const s = clone(s0);
  if (s.medida?.st === 'gaveta') { s.usadas[s.medida.id] = s.mes; s.medida = { id: s.medida.id, st: 'retirada' }; }
  return s;
}
/** Convocação extraordinária no recesso (art. 57, §6º, II). As MPs em vigor entram na pauta (§8º). */
export function convocarCongresso(s0: EstadoJogo): EstadoJogo {
  const s = clone(s0);
  if (!emRecesso(s.mes) || s.mes === 0 || s.cp < 8 || s.convocado === s.mes) return s;
  s.cp -= 8; s.convocado = s.mes;
  s.feed.unshift({ mes: s.mes, k: 'm', txt: 'Presidente convoca o Congresso em pleno recesso; parlamentares reclamam, mas voltam a Brasília' });
  registraDecisao(s, 'convocacao', 'Convocação extraordinária do Congresso');
  return s;
}

export function previsao(s: EstadoJogo, ideo: number, tipo: TipoVotacao, vies = 0) {
  const { dep, sen } = parlamento(s);
  return { camara: estimar('camara', dep, ideo, tipo, ctx(s), vies), senado: estimar('senado', sen, ideo, tipo, ctx(s), vies) };
}
export function bancadasDivididas(s: EstadoJogo, ideo: number, tipo: Instrumento) {
  const pp = porPartido(parlamento(s).dep, ideo, tipo, ctx(s));
  return PARTIDOS.filter((p) => p.id !== s.partido).map((p) => ({ p, sim: pp[p.id], frac: pp[p.id] / p.cad }))
    .filter((x) => x.frac > 0.12 && x.frac < 0.85).sort((a, b) => b.p.cad * (1 - Math.abs(b.frac - 0.5)) - a.p.cad * (1 - Math.abs(a.frac - 0.5)));
}

/* ---------- tramitação ---------- */
export interface Etapa { nome: string; casa: 'camara' | 'senado' | 'outro'; r?: ResultadoVotacao; txt?: string; ok: boolean }
export interface Tramitacao {
  tipo: TipoVotacao;
  etapas: Etapa[];
  aprovada: boolean;
  parouEm?: string;
  /** Dispositivos que o Congresso incluiu e que o presidente pode vetar. */
  acrescimos: Dispositivo[];
  rotulo: string;
  /** Se o resultado é bom para o governo. */
  favoravel: boolean;
  /** Parou por falta de pauta, não por derrota no voto. */
  semPauta?: boolean;
}
export const primeiraVotacao = (t: Tramitacao) => t.etapas.find((e) => e.r)?.r;
const mediaRel = (s: EstadoJogo, filtro: (p: (typeof PARTIDOS)[number]) => boolean) => {
  const ps = PARTIDOS.filter((p) => filtro(p) && p.id !== s.partido);
  return ps.reduce((a, p) => a + s.rel[p.id], 0) / Math.max(1, ps.length);
};

/** Câmara e Senado, na ordem da Constituição, com o que cada etapa produz. */
export function tramitar(s: EstadoJogo, ideo: number, tipo: Instrumento | 'MPV', medida?: string): Tramitacao {
  const { dep, sen } = parlamento(s);
  return comRng(s, (r) => {
    const c = ctx(s);
    const etapas: Etapa[] = [];
    const vota = (casa: 'camara' | 'senado', nome: string, t: TipoVotacao, vies = 0) => { const res = votar(casa, casa === 'camara' ? dep : sen, ideo, t, c, r, vies); const e: Etapa = { nome, casa, r: res, ok: res.aprovada }; etapas.push(e); return e; };
    const texto = (nome: string, txt: string, ok = true, casa: Etapa['casa'] = 'outro') => { etapas.push({ nome, casa, txt, ok }); };
    const falha = (onde: string, semPauta = false): Tramitacao => ({ tipo, etapas, aprovada: false, parouEm: onde, acrescimos: [], rotulo: semPauta ? 'SEM PAUTA' : tipo === 'MPV' ? 'MP REJEITADA' : 'REJEITADA', favoravel: false, semPauta });
    const t = tipo === 'MPV' ? 'MPV' : tipo;
    const urgente = medida != null && s.urgente === medida;

    if (tipo === 'MPV') texto('Comissão mista', 'Doze deputados e doze senadores aprovam o parecer sobre relevância, urgência e mérito.');
    if (tipo === 'PEC') texto('Câmara · CCJ e comissão especial', 'Admissibilidade aprovada na CCJ; mérito aprovado na comissão especial.', true, 'camara');
    const c1 = vota('camara', tipo === 'PEC' ? 'Câmara · 1º turno' : 'Câmara dos Deputados', t);
    if (!c1.ok) return falha(c1.nome);
    if (tipo === 'PEC') { const c2 = vota('camara', 'Câmara · 2º turno', t); if (!c2.ok) return falha(c2.nome); }

    // o plenário inclui emendas no texto (projetos de lei e MPs)
    const acrescimos: Dispositivo[] = [];
    if (tipo !== 'PEC') {
      const fatura = Object.values(s.fatura).reduce((a, b) => a + b, 0);
      const pAcr = clamp(0.28 + fatura / 25 + Math.max(0, 52 - mediaRel(s, (p) => p.fis >= 0.7)) / 90 + (tipo === 'MPV' ? 0.12 : 0), 0.15, 0.75);
      const pool = [...ACRESCIMOS].sort(() => r.next() - 0.5);
      if (r.next() < pAcr) acrescimos.push(pool[0]);
      if (r.next() < pAcr * 0.35) acrescimos.push(pool[1]);
      if (tipo === 'MPV') acrescimos.forEach((d, i) => (acrescimos[i] = { ...d, inconst: d.inconst ?? 'Emenda sem pertinência temática com a MP: o STF proíbe esse "contrabando legislativo" (ADI 5.127).' }));
      if (acrescimos.length) texto('Emendas de plenário', `Deputados incluíram no texto: ${acrescimos.map((d) => inicialMinuscula(d.t)).join('; ')}.`, true, 'camara');
    }

    // Senado
    if (!urgente && tipo !== 'MPV' && r.next() < chanceGavetaSenado(s, tipo)) {
      texto('Senado Federal', `O presidente do Senado, ${s.presSenado.nome} (${s.presSenado.p}), não pautou a matéria.`, false, 'senado');
      return falha('Senado, sem pauta', true);
    }
    if (tipo === 'PEC') texto('Senado · CCJ', 'Parecer aprovado na Comissão de Constituição e Justiça.', true, 'senado');
    const s1 = vota('senado', tipo === 'PEC' ? 'Senado · 1º turno' : 'Senado Federal', t);
    if (!s1.ok) return falha(s1.nome);
    if (tipo === 'PEC') {
      const s2 = vota('senado', 'Senado · 2º turno', t); if (!s2.ok) return falha(s2.nome);
      if (r.next() < 0.18) {
        texto('Volta à Câmara', 'O Senado mudou o mérito. A parte alterada precisa de nova aprovação da Câmara em dois turnos.', true, 'camara');
        const c3 = vota('camara', 'Câmara · texto do Senado, 1º turno', t); if (!c3.ok) return falha(c3.nome);
        const c4 = vota('camara', 'Câmara · texto do Senado, 2º turno', t); if (!c4.ok) return falha(c4.nome);
      }
      texto('Promulgação', 'Promulgada pelas Mesas da Câmara e do Senado, sem sanção (art. 60, §3º).');
      return { tipo, etapas, aprovada: true, acrescimos: [], rotulo: 'PROMULGADA', favoravel: true };
    }
    // o Senado, como casa revisora, também pode emendar
    if (r.next() < 0.22) {
      const extra = ACRESCIMOS.filter((d) => !acrescimos.some((a) => a.id === d.id))[Math.floor(r.next() * (ACRESCIMOS.length - acrescimos.length))];
      if (extra) {
        texto('Emenda do Senado', `O Senado incluiu: ${inicialMinuscula(extra.t)}. O texto volta à Câmara, que dá a palavra final (art. 65, parágrafo único).`, true, 'senado');
        const ret = vota('camara', 'Câmara · emendas do Senado', 'RET', -0.2);
        if (ret.ok) acrescimos.push(tipo === 'MPV' ? { ...extra, inconst: extra.inconst ?? 'Emenda sem pertinência temática com a MP (ADI 5.127).' } : extra);
      }
    }
    if (tipo === 'MPV' && !acrescimos.length) {
      texto('Promulgação', 'Aprovada sem mudanças: promulgada pelo presidente da Mesa do Congresso, sem sanção.');
      return { tipo, etapas, aprovada: true, acrescimos, rotulo: 'CONVERTIDA EM LEI', favoravel: true };
    }
    texto('Sanção', `${tipo === 'MPV' ? 'O texto mudou e virou projeto de lei de conversão. ' : ''}Vai ao presidente, que tem 15 dias úteis para sancionar ou vetar (art. 66, §1º).`);
    return { tipo, etapas, aprovada: true, acrescimos, rotulo: 'APROVADA · VAI À SANÇÃO', favoravel: true };
  });
}

/** Votações em que o governo se defende: veto, decreto legislativo, autoridades, impeachment e denúncia. */
export function tramitarEspecial(s: EstadoJogo, tipo: 'VETO' | 'PDL' | 'SAB' | 'IMP' | 'DEN', ideo: number, vies = 0): Tramitacao {
  const { dep, sen } = parlamento(s);
  return comRng(s, (r) => {
    const c = ctx(s);
    const etapas: Etapa[] = [];
    const vota = (casa: 'camara' | 'senado', nome: string, t: TipoVotacao, v = vies) => { const res = votar(casa, casa === 'camara' ? dep : sen, ideo, t, c, r, v); const e: Etapa = { nome, casa, r: res, ok: res.aprovada }; etapas.push(e); return e; };
    const texto = (nome: string, txt: string, ok = true, casa: Etapa['casa'] = 'outro') => { etapas.push({ nome, casa, txt, ok }); };
    if (tipo === 'VETO') {
      texto('Sessão conjunta', `Convocada pelo presidente do Congresso, ${s.presSenado.nome}. Votação aberta e nominal, pela cédula eletrônica.`);
      const c1 = vota('camara', 'Votos dos deputados', 'VETO');
      if (!c1.ok) return { tipo, etapas, aprovada: false, acrescimos: [], rotulo: 'VETO MANTIDO', favoravel: true, parouEm: 'Câmara' };
      const s1 = vota('senado', 'Votos dos senadores', 'VETO');
      if (!s1.ok) return { tipo, etapas, aprovada: false, acrescimos: [], rotulo: 'VETO MANTIDO', favoravel: true, parouEm: 'Senado' };
      texto('Promulgação', 'O presidente tem 48 horas para promulgar o trecho; se não o fizer, o presidente do Senado promulga (art. 66, §7º).');
      return { tipo, etapas, aprovada: true, acrescimos: [], rotulo: 'VETO DERRUBADO', favoravel: false };
    }
    if (tipo === 'PDL') {
      const c1 = vota('camara', 'Câmara dos Deputados', 'PDL');
      if (!c1.ok) return { tipo, etapas, aprovada: false, acrescimos: [], rotulo: 'DECRETO MANTIDO', favoravel: true, parouEm: 'Câmara' };
      const s1 = vota('senado', 'Senado Federal', 'PDL');
      if (!s1.ok) return { tipo, etapas, aprovada: false, acrescimos: [], rotulo: 'DECRETO MANTIDO', favoravel: true, parouEm: 'Senado' };
      texto('Promulgação', 'Decreto legislativo promulgado pelo presidente do Congresso: o decreto presidencial deixa de valer (art. 49, V).');
      return { tipo, etapas, aprovada: true, acrescimos: [], rotulo: 'DECRETO SUSTADO', favoravel: false };
    }
    if (tipo === 'SAB') {
      texto('Sabatina na CCJ do Senado', 'Horas de perguntas dos senadores; o parecer da comissão é aprovado e segue ao plenário.', true, 'senado');
      const s1 = vota('senado', 'Plenário do Senado', 'SAB');
      return { tipo, etapas, aprovada: s1.ok, acrescimos: [], rotulo: s1.ok ? 'APROVADO PELO SENADO' : 'REJEITADO PELO SENADO', favoravel: s1.ok, parouEm: s1.ok ? undefined : 'Senado' };
    }
    if (tipo === 'DEN') {
      texto('Denúncia da PGR', `${s.pgr.nome}, procurador${s.pgr.fem ? 'a' : ''}-geral da República, denuncia o presidente por crime comum. O STF pede autorização à Câmara (art. 86).`);
      const c1 = vota('camara', 'Câmara · autorização', 'DEN');
      if (!c1.ok) return { tipo, etapas, aprovada: false, acrescimos: [], rotulo: 'DENÚNCIA BARRADA', favoravel: true, parouEm: 'Câmara' };
      const recebe = r.next() < 0.7;
      texto('Supremo Tribunal Federal', recebe ? 'O plenário do STF recebe a denúncia. O presidente fica suspenso das funções por até 180 dias (art. 86, §1º, I).' : 'O plenário do STF rejeita a denúncia por falta de provas.', !recebe);
      return { tipo, etapas, aprovada: recebe, acrescimos: [], rotulo: recebe ? 'PRESIDENTE AFASTADO' : 'DENÚNCIA REJEITADA NO STF', favoravel: !recebe };
    }
    // impeachment (art. 51, I; art. 52, I; art. 86; Lei 1.079/1950)
    texto('Comissão especial', 'A Câmara elege a comissão especial, que dá parecer sobre a denúncia por crime de responsabilidade.', true, 'camara');
    const c1 = vota('camara', 'Câmara · autorização', 'IMP');
    if (!c1.ok) return { tipo, etapas, aprovada: false, acrescimos: [], rotulo: 'IMPEACHMENT BARRADO', favoravel: true, parouEm: 'Câmara' };
    const s1 = vota('senado', 'Senado · instauração do processo', 'IMPS');
    if (!s1.ok) return { tipo, etapas, aprovada: false, acrescimos: [], rotulo: 'IMPEACHMENT BARRADO', favoravel: true, parouEm: 'Senado, na admissão' };
    texto('Afastamento', 'Instaurado o processo, o presidente é afastado por até 180 dias. O julgamento é presidido pelo presidente do STF.');
    const s2 = vota('senado', 'Senado · julgamento', 'IMP');
    return { tipo, etapas, aprovada: s2.ok, acrescimos: [], rotulo: s2.ok ? 'PRESIDENTE CONDENADO' : 'PRESIDENTE ABSOLVIDO', favoravel: !s2.ok, parouEm: s2.ok ? undefined : 'Senado, no julgamento' };
  });
}

const placarDe = (t: Tramitacao) => {
  const c = t.etapas.find((e) => e.r?.casa === 'camara')?.r; const se = t.etapas.find((e) => e.r?.casa === 'senado')?.r;
  return [c && `${c.sim} a ${c.nao} na Câmara`, se && `${se.sim} a ${se.nao} no Senado`].filter(Boolean).join(', ');
};

export function aplicarTramitacao(s0: EstadoJogo, id: string, t: Tramitacao): EstadoJogo {
  const s = clone(s0);
  const m = M[id];
  const placar = placarDe(t);
  if (s.urgente === id) s.urgente = null;
  if (t.aprovada) {
    s.st.aprovadas++; s.cp = clamp(s.cp + 2, 0, 99);
    if (m.tipo === 'PEC') {
      entrarEmVigor(s, id);
      s.medida = { id, st: 'ok', placar };
      s.feed.unshift({ mes: s.mes, k: 'm', txt: `Congresso promulga emenda constitucional: ${m.n} (${placar})` });
    } else {
      s.autografos.push({ n: ++s.seq, titulo: m.n, d: m.d, tipo: m.tipo as 'PL' | 'PLP', ideo: m.ideo, mes: s.mes, origem: 'governo', medida: id, acrescimos: t.acrescimos });
      s.medida = { id, st: 'sancao', placar };
      s.feed.unshift({ mes: s.mes, k: 'm', txt: `Congresso aprova ${m.n} (${placar}); texto vai à sanção${t.acrescimos.length ? ` com ${t.acrescimos.length} emenda${t.acrescimos.length > 1 ? 's' : ''} dos parlamentares` : ''}` });
    }
  } else if (t.semPauta) {
    s.usadas[id] = s.mes;
    s.medida = { id, st: 'retirada', placar: 'Sem pauta no Senado' };
    s.feed.unshift({ mes: s.mes, k: 'm', txt: `Aprovado na Câmara, ${m.n} fica parado no Senado: o presidente da Casa não pauta` });
  } else {
    s.medida = { id, st: 'no', placar }; s.usadas[id] = s.mes; s.bloq[id] = proximaSessao(s.mes);
    s.st.rejeitadas++; s.cp = clamp(s.cp - 4, 0, 99);
    s.feed.unshift({ mes: s.mes, k: 'm', txt: `Derrota do governo: ${m.n} cai ${t.parouEm ? `na etapa "${t.parouEm}"` : ''} (${placar})` });
  }
  registraDecisao(s, 'votacao', `${m.tipo}: ${m.n} ${t.aprovada ? 'aprovada' : 'rejeitada'}`, { id, placar });
  return s;
}

/* ---------- sanção e veto (art. 66) ---------- */
export function sancionar(s0: EstadoJogo, n: number, vetados: string[], total: boolean, motivo: 'inconst' | 'interesse'): EstadoJogo {
  const s = clone(s0);
  const a = s.autografos.find((x) => x.n === n);
  if (!a) return s;
  s.autografos = s.autografos.filter((x) => x.n !== n);
  const motivoTxt = motivo === 'inconst' ? 'inconstitucionalidade' : 'contrariedade ao interesse público';
  if (total && a.origem !== 'mp') {
    s.vetos.push({ n: a.n, titulo: a.titulo, total: true, itens: a.acrescimos, mes: s.mes, ideo: a.ideo, motivo, medida: a.medida, projeto: a.projeto, ef: a.ef,
      vies: a.origem === 'governo' ? -0.6 : 0.55 + (motivo === 'inconst' && a.inconst ? -0.5 : 0) });
    if (a.origem === 'congresso') aplicarEfeito(s, { rel: { '*': -2 } });
    if (a.medida && s.medida?.id === a.medida) s.medida = { ...s.medida, st: 'vetada' };
    s.feed.unshift({ mes: s.mes, k: 'm', txt: `Presidente veta integralmente "${a.titulo}" por ${motivoTxt}; o Congresso tem 30 dias para analisar o veto` });
    registraDecisao(s, 'veto', `Veto total: ${a.titulo}`, { motivo });
    return s;
  }
  if (a.medida && a.origem === 'governo') entrarEmVigor(s, a.medida);
  if (a.projeto && a.ef) { aplicarEfeito(s, a.ef, `lei:${a.projeto}`); s.leis.push({ id: a.projeto, titulo: a.titulo, mes: s.mes }); }
  const itensVetados = a.acrescimos.filter((d) => vetados.includes(d.id));
  for (const d of a.acrescimos) if (!vetados.includes(d.id)) { aplicarEfeito(s, d.ef, `lei:${d.id}`); if (d.id === 'emendaPix') s.emendaPix.push(ano(s.mes)); }
  if (itensVetados.length) {
    const todosInconst = itensVetados.every((d) => d.inconst);
    s.vetos.push({ n: a.n, titulo: a.titulo, total: false, itens: itensVetados, mes: s.mes, ideo: a.ideo, motivo,
      vies: 0.55 + (motivo === 'inconst' ? (todosInconst ? -0.55 : 0.15) : 0) });
    aplicarEfeito(s, { rel: { '*fis': -1.5 * itensVetados.length } });
  }
  if (a.medida && s.medida?.id === a.medida) s.medida = { ...s.medida, st: 'ok' };
  s.feed.unshift({ mes: s.mes, k: 'm', txt: itensVetados.length ? `Presidente sanciona "${a.titulo}" com veto a ${itensVetados.length} dispositivo${itensVetados.length > 1 ? 's' : ''}, por ${motivoTxt}` : `Presidente sanciona "${a.titulo}"` });
  registraDecisao(s, 'sancao', `Sanção: ${a.titulo}${itensVetados.length ? ` (veto parcial: ${itensVetados.map((d) => d.t).join('; ')})` : ''}`);
  return s;
}

/** Veto em sessão conjunta: derrubado, o trecho é promulgado; mantido, o texto fica como o presidente quis. */
export function aplicarVeto(s0: EstadoJogo, n: number, t: Tramitacao): EstadoJogo {
  const s = clone(s0);
  const v = s.vetos.find((x) => x.n === n);
  if (!v) return s;
  s.vetos = s.vetos.filter((x) => x.n !== n);
  if (t.aprovada) {
    if (v.total) {
      if (v.medida) entrarEmVigor(s, v.medida);
      if (v.projeto && v.ef) { aplicarEfeito(s, v.ef, `lei:${v.projeto}`); s.leis.push({ id: v.projeto, titulo: v.titulo, mes: s.mes }); }
    }
    for (const d of v.itens) {
      aplicarEfeito(s, d.ef, `lei:${d.id}`);
      if (d.id === 'emendaPix') s.emendaPix.push(ano(s.mes));
      if (d.inconst) s.contestaveis.push({ k: 'item', titulo: d.t, risco: 0.6, ef: d.ef });
    }
    s.cp = clamp(s.cp - 3, 0, 99);
    s.feed.unshift({ mes: s.mes, k: 'm', txt: `Congresso derruba o veto a "${v.titulo}" (${placarDe(t)})` });
  } else {
    s.cp = clamp(s.cp + 1, 0, 99);
    s.feed.unshift({ mes: s.mes, k: 'm', txt: `Congresso mantém o veto a "${v.titulo}"` });
  }
  registraDecisao(s, 'veto', `Veto a ${v.titulo}: ${t.aprovada ? 'derrubado' : 'mantido'}`);
  return s;
}

/** Decreto legislativo que susta decreto presidencial (art. 49, V). */
export function aplicarPDL(s0: EstadoJogo, id: string, t: Tramitacao): EstadoJogo {
  const s = clone(s0);
  if (t.aprovada) {
    revogar(s, id); s.cp = clamp(s.cp - 4, 0, 99);
    s.contestaveis.push({ k: 'pdl', titulo: `Decreto legislativo que sustou "${M[id].n}"`, risco: 0.5, medida: id });
    s.feed.unshift({ mes: s.mes, k: 'm', txt: `Congresso susta o decreto "${M[id].n}" (${placarDe(t)}); governo estuda recorrer ao STF` });
  } else s.feed.unshift({ mes: s.mes, k: 'm', txt: `Tentativa de sustar o decreto "${M[id].n}" fracassa no Congresso` });
  registraDecisao(s, 'pdl', `PDL contra ${M[id].n}: ${t.aprovada ? 'decreto sustado' : 'rejeitado'}`);
  return s;
}

/** Itens que o Congresso vota no fim do mês: MPs no prazo, vetos com mais de 30 dias e decretos questionados. */
export type ItemPauta = { k: 'mp'; id: string } | { k: 'veto'; n: number } | { k: 'pdl'; id: string };
export function agendaCongresso(s0: EstadoJogo): { s: EstadoJogo; itens: ItemPauta[] } {
  const s = clone(s0);
  const itens: ItemPauta[] = [];
  if (!congressoVotando(s)) return { s, itens };
  s.mps.filter((x) => x.vota <= s.mes).forEach((x) => itens.push({ k: 'mp', id: x.id }));
  comRng(s, (r) => {
    for (const v of s.vetos) if (v.mes < s.mes && r.next() < (s.mes - v.mes >= 2 ? 0.6 : 0.4)) itens.push({ k: 'veto', n: v.n });
    const relFis = mediaRel(s, (p) => p.fis >= 0.7);
    const alvo = s.vig.find((v) => M[v.id].tipo === 'Decreto' && juridico(v.id).pdl && !s.pdlTentado.includes(v.id) && v.mes < s.mes);
    if (alvo && r.next() < 0.08 + Math.max(0, 50 - relFis) / 110 + juridico(alvo.id).risco * 0.25) { s.pdlTentado.push(alvo.id); itens.push({ k: 'pdl', id: alvo.id }); }
  });
  return { s, itens };
}

/* ---------- ações sem gastar a assinatura do mês ---------- */
export function emendas(s0: EstadoJogo, pid: string): EstadoJogo {
  const s = clone(s0);
  if (s.cp < 5) return s;
  s.cp -= 5; s.rel[pid] = clamp(s.rel[pid] + 12, 0, 100); s.econ.despesaEstrutural.outras += 0.002; s.st.emendas++;
  s.fatura[pid] = (s.fatura[pid] ?? 0) + 1;
  s.feed.unshift({ mes: s.mes, k: 's', txt: `Governo libera R$ 2,4 bi em emendas para a bancada do ${pid}.` });
  registraDecisao(s, 'emendas', `Emendas para o ${pid}`);
  return s;
}
export function trocaMin(s0: EstadoJogo, pasta: string, pid: string): EstadoJogo {
  const s = clone(s0);
  if (s.cp < 4 || s.min[pasta] === pid) return s;
  const old = s.min[pasta]; s.cp -= 4; s.min[pasta] = pid; s.st.ministros++;
  if (old !== s.partido) { s.rel[old] = clamp(s.rel[old] - 10, 0, 100); s.magoa[old] = clamp((s.magoa[old] ?? 0) + 18, 0, 60); }
  s.rel[pid] = clamp(s.rel[pid] + 8, 0, 100);
  const nome = PASTAS.find((p) => p.id === pasta)!.nome;
  s.feed.unshift({ mes: s.mes, k: 'm', txt: `Reforma ministerial: ${nome} sai do ${old} e vai para o ${pid}` });
  registraDecisao(s, 'ministerio', `${nome}: ${old} → ${pid}`);
  return s;
}
export function pronunciamento(s0: EstadoJogo): EstadoJogo {
  const s = clone(s0);
  if (s.cp < 8 || s.mes - s.pronun < 4 || defesoEleitoral(s)) return s;
  s.cp -= 8; s.pronun = s.mes; GRUPOS.forEach((g) => (s.mood[g.id] += 3)); recalcula(s);
  s.feed.unshift({ mes: s.mes, k: 'm', txt: 'Em rede nacional, presidente defende o governo; panelaço em bairros de classe média' });
  registraDecisao(s, 'comunicacao', 'Pronunciamento em rede nacional');
  return s;
}

/** Decretos tributários (art. 153, §1º): IPI, IOF e Imposto de Importação. */
export const ALIQ_DECRETO: ReceitaId[] = ['ipi', 'iof', 'importacao'];
/** Programação orçamentária: só despesas discricionárias. Saúde e educação têm piso constitucional. */
export const DOTACAO_DECRETO: DespesaId[] = ['saude', 'educacao', 'investimento', 'outras'];
export const LIMITE_DOTACAO: Record<string, [number, number]> = { saude: [1, 1.15], educacao: [1, 1.15], investimento: [0.7, 1.4], outras: [0.85, 1.1] };

export function ajustarAliquota(s0: EstadoJogo, k: ReceitaId, alvo: number): EstadoJogo {
  const s = clone(s0);
  if (!ALIQ_DECRETO.includes(k) || s.alavancasMes.includes(k)) return s;
  alvo = clamp(Math.round(alvo * 100) / 100, 0.7, 1.4);
  const atual = s.pol.aliquota[k];
  if (alvo === atual) return s;
  s.alavancasMes.push(k);
  if (k === 'ipi' && alvo > atual) s.pend.push({ mes: s.mes + 3, ef: { aliquota: { ipi: alvo / atual } }, rotulo: 'Começa a valer o aumento do IPI (noventena)' });
  else s.pol.aliquota[k] = alvo;
  const nome = { ipi: 'IPI', iof: 'IOF', importacao: 'Imposto de Importação' }[k as 'ipi'];
  const g: Partial<Record<GrupoId, number>> = k === 'importacao' ? { empres: (alvo - atual) * 20, media: -(alvo - atual) * 10 } : { media: -(alvo - atual) * 15, empres: -(alvo - atual) * 20 };
  aplicarEfeito(s, { g });
  s.feed.unshift({ mes: s.mes, k: 'm', txt: `Decreto ${alvo > atual ? 'aumenta' : 'reduz'} alíquotas de ${nome}` });
  registraDecisao(s, 'decreto-tributo', `${nome}: ${Math.round(atual * 100)}% → ${Math.round(alvo * 100)}% da alíquota atual`);
  return s;
}
export function ajustarDotacao(s0: EstadoJogo, k: DespesaId, alvo: number): EstadoJogo {
  const s = clone(s0);
  if (!DOTACAO_DECRETO.includes(k) || s.alavancasMes.includes(k)) return s;
  const [lo, hi] = LIMITE_DOTACAO[k];
  alvo = clamp(Math.round(alvo * 100) / 100, lo, hi);
  const atual = s.pol.dotacao[k];
  // decreto não cria despesa acima do limite do arcabouço: amplia só até onde a folga deixa
  if (alvo > atual) alvo = Math.min(alvo, Math.floor((atual + Math.max(0, folgaFiscal(s)) / s.econ.despesaEstrutural[k]) * 100) / 100);
  if (alvo === atual || Math.abs(alvo - atual) < 0.005) {
    if (alvo >= atual) s.feed.unshift({ mes: s.mes, k: 's', txt: 'Sem folga no limite de despesas do ano: a verba não pode ser ampliada por decreto.' });
    return s;
  }
  s.alavancasMes.push(k);
  s.pol.dotacao[k] = alvo;
  const sentido = alvo - atual;
  const g: Partial<Record<GrupoId, number>> = k === 'saude' ? { pobres: sentido * 25, media: sentido * 12 } : k === 'educacao' ? { jovens: sentido * 25, media: sentido * 10 } : k === 'investimento' ? { trab: sentido * 8, empres: sentido * 8 } : { serv: sentido * 20 };
  aplicarEfeito(s, { g });
  const nome = { saude: 'saúde', educacao: 'educação', investimento: 'investimento público', outras: 'custeio' }[k as 'saude'];
  s.feed.unshift({ mes: s.mes, k: 's', txt: `${sentido > 0 ? 'Governo amplia' : 'Governo contingencia'} a verba de ${nome}.` });
  registraDecisao(s, 'orcamento', `Dotação de ${nome}: ${Math.round(atual * 100)}% → ${Math.round(alvo * 100)}%`);
  return s;
}
export function pedirSelic(s0: EstadoJogo, valor: number | null): EstadoJogo {
  const s = clone(s0);
  s.pol.pedidoSelic = valor;
  if (valor !== null) {
    if (s.pol.bcAutonomo) { s.econ.risco = clamp(s.econ.risco + (valor < s.econ.selic ? 8 : -3), 60, 900); s.cp = clamp(s.cp - 3, 0, 99); }
    s.feed.unshift({ mes: s.mes, k: 'm', txt: s.pol.bcAutonomo ? `Presidente cobra Selic de ${f(valor, 2)}% do Banco Central` : `Planalto define Selic de ${f(valor, 2)}% para a próxima reunião` });
    registraDecisao(s, 'juros', `Pedido de Selic em ${f(valor, 2)}%`);
  }
  return s;
}
export function sugerirReservas(s0: EstadoJogo, valor: number): EstadoJogo {
  const s = clone(s0);
  if (s.alavancasMes.includes('reservas')) return s;
  s.alavancasMes.push('reservas');
  aplicarEfeito(s, { vendaReservas: valor });
  registraDecisao(s, 'cambio', `Sugestão de venda de US$ ${valor} bi das reservas`);
  return s;
}

/* ---------- eventos ---------- */
/** Eventos do calendário institucional, que têm prioridade sobre as crises sorteadas. */
function eventoFixo(s: EstadoJogo): Evento | null {
  const rf = eventoReforma(s.mes, s.reforma ?? REFORMA_INICIAL);
  if (rf) return rf;
  if (ELEICAO_MESA.includes(s.mes)) {
    const c = PARTIDOS.filter((p) => p.fis >= 0.85 && p.id !== s.partido).sort((a, b) => b.cad - a.cad)[0];
    return { id: 'mesa', t: `Eleição para a presidência da Câmara e do Senado`, x: `Em 1º de fevereiro, deputados e senadores elegem quem comanda cada Casa por dois anos (art. 57, §4º). O presidente da Câmara decide o que vai a voto e se aceita pedidos de impeachment; o do Senado preside o Congresso. O favorito é do ${c.nome} (${c.id}).`, o: [
      { t: `Apoiar o favorito do ${c.id}`, d: 'Caminho seguro. Ele lembra de quem ajudou.', ef: { rel: { [c.id]: 8 }, cp: -3 }, mesa: 'centrao' },
      { t: 'Lançar candidato do seu campo', d: 'Se ganhar, a pauta é sua. Se perder, o Centrão cobra caro.', ef: { cp: -6 }, mesa: 'proprio' },
      { t: 'Ficar neutro', d: 'O Planalto não se mete. Ninguém fica devendo nada.', ef: { rel: { [c.id]: -3 } }, mesa: 'neutro' }] };
  }
  if (s.mes % 12 === MES_LDO && s.mes < FIM_MES) {
    const y = Math.floor(s.mes / 12) + 1;
    const plano = s.orc.metas[y] ?? 1.0;
    const op = (meta: number, d: string): OpcaoEvento => ({ t: `Meta de ${meta.toLocaleString('pt-BR', { minimumFractionDigits: meta % 1 ? 2 : 0 })}% do PIB`, d, meta, ef: { risco: Math.round((plano - meta) * 18), confianca: Math.round((meta - plano) * 3) } });
    return { id: 'ldo', t: `Projeto de LDO de ${2027 + y}: qual a meta fiscal?`, x: `Até 15 de abril, o governo envia a Lei de Diretrizes Orçamentárias com a meta de resultado primário do ano que vem. O plano atual é ${plano.toLocaleString('pt-BR')}% do PIB, com margem de 0,25 ponto. Descumprir a meta aciona os gatilhos do arcabouço e entra no parecer do TCU.`, o: [
      op(0, 'Folga para gastar. O mercado lê como afrouxamento.'),
      op(0.25, 'Meio-termo.'),
      op(0.5, 'Exige controle de despesa.'),
      op(1.0, 'Sinal forte de ajuste. Vai exigir cortes.')] };
  }
  return null;
}

/** Condições dos eventos do 8 de janeiro e dos Bolsonaro. */
function condJustica(s: EstadoJogo, cond: string | undefined, r: Rng) {
  const j = s.justica ?? JUSTICA_INICIAL;
  const sit = situacaoJustica(s);
  if (cond === 'humanitaria') return sit.bolsonaro === 'preso' && !j.pedidos.some((m) => s.mes - m < 12) && r.next() < 0.06;
  if (cond === 'sancoesEUA') return j.eduardo === 'eua' && r.next() < 0.05;
  if (cond === 'atoAnistia') return sit.oitoJan !== 'anistiados' && r.next() < 0.06;
  if (cond === 'voltaEduardo') return sit.bolsonaro === 'anistiado' && j.eduardo === 'eua';
  return false;
}
export function sorteiaEvento(s: EstadoJogo) {
  s.ev = null; s.evRes = null;
  const fixo = eventoFixo(s);
  if (fixo) { s.ev = fixo; return; }
  comRng(s, (r) => {
    const e = s.econ;
    const recente = (id: string) => s.evHist[id] != null && s.mes - s.evHist[id] < 14;
    const condicionais = EVENTOS.filter((x) => x.cond && !recente(x.id) && (
      (x.cond === 'rebaixamento' && e.risco > 250) || (x.cond === 'arrecadacao' && e.hiato < -1.5) ||
      (x.cond === 'commodities' && e.commodities > 115) || (x.cond === 'petroleo' && r.next() < 0.04) ||
      (x.cond === 'fatura' && Object.entries(s.fatura).some(([k, v]) => v >= 1.5 && k !== s.partido)) ||
      condJustica(s, x.cond, r)));
    const concessao = s.vig.find((v) => juridico(v.id).tcu && s.mes - v.mes >= 1 && s.mes - v.mes <= 6 && s.evHist[`tcu:${v.id}`] == null);
    if (concessao && r.next() < 0.45) {
      s.evHist[`tcu:${concessao.id}`] = s.mes;
      const m = M[concessao.id];
      s.ev = { id: 'tcu', t: 'O TCU mandou refazer o edital', x: `O plenário do Tribunal de Contas da União viu falhas no modelo de "${m.n}" e determinou ajustes antes de seguir (art. 71, IX e X). Sem cumprir, o processo para.`, o: [
        { t: 'Ajustar o edital', d: 'Atrasa os efeitos em seis meses.', ef: { g: { empres: -2 } }, tcu: 'ajusta' },
        { t: 'Pedir reexame ao plenário do TCU', d: 'Custa 5 de capital político. Metade das vezes funciona.', ef: { cp: -5 }, cpMin: 5, tcu: 'recorre' },
        { t: 'Desistir', d: 'A medida é revogada.', ef: { g: { empres: -4 } }, revoga: concessao.id }] };
      return;
    }
    let escolhido = condicionais.length && r.next() < 0.7 ? r.pick(condicionais) : null;
    if (!escolhido) {
      if (r.next() > DIFS[s.dif].ev) return;
      const cand = EVENTOS.filter((x) => {
        if (x.cond || recente(x.id)) return false;
        if (x.dyn === 'stf') return false; // o STF agora age pelas ações de controle de constitucionalidade
        if (x.dyn === 'escandalo') return PASTAS.some((pa) => s.min[pa.id] !== s.partido);
        if (x.dyn === 'centrao') return PARTIDOS.some((p) => p.cad >= 10 && p.fis >= 0.8 && s.rel[p.id] < 48);
        return true;
      });
      if (!cand.length) return;
      escolhido = r.pick(cand);
    }
    const x = escolhido;
    s.evHist[x.id] = s.mes;
    if (x.cond === 'petroleo') { s.econ.choqueOferta += 0.4; }
    if (x.dyn === 'escandalo') {
      s.escandalos++;
      const pa = r.pick(PASTAS.filter((p) => s.min[p.id] !== s.partido)); const pid = s.min[pa.id];
      s.ev = { id: x.id, t: `Escândalo no Ministério de ${pa.nome}`, x: `Áudio vazado mostra o ministro de ${pa.nome}, indicado pelo ${pid}, negociando propina com uma empreiteira. Por ora é suspeita: a PF abriu inquérito.`, o: [
        { t: 'Afastar o ministro e apoiar a investigação', d: `O ${pid} vai ficar furioso, e vai lembrar disso.`, ef: { rel: { [pid]: -18 }, magoa: { [pid]: 12 }, g: { media: 6, todos: 1 } } },
        { t: 'Manter o ministro até haver denúncia', d: 'Segura o partido, queima o governo. A PGR acompanha.', ef: { rel: { [pid]: 8 }, g: { media: -8, todos: -3 } } },
        { t: 'Trocar sem barulho', d: 'O partido indica outro nome.', ef: { rel: { [pid]: -5 }, g: { media: -2 } } }] };
    } else if (x.dyn === 'centrao') {
      const p = r.pick(PARTIDOS.filter((q) => q.cad >= 10 && q.fis >= 0.8 && s.rel[q.id] < 48));
      const pa = r.pick(PASTAS.filter((q) => s.min[q.id] !== p.id && !['faz', 'casa'].includes(q.id)));
      s.ev = { id: x.id, t: `O ${p.id} quer o Ministério de ${pa.nome}`, x: `Com ${p.cad} deputados, o ${p.nome} ameaça votar com a oposição se não ganhar a pasta, hoje com o ${s.min[pa.id]}.`, o: [
        { t: `Entregar ${pa.nome} ao ${p.id}`, d: `O ${s.min[pa.id]} perde a pasta e fica ressentido.`, ef: { rel: { [p.id]: 18, [s.min[pa.id]]: -10 }, magoa: { [s.min[pa.id]]: 15 } }, pasta: [pa.id, p.id] },
        { t: 'Liberar emendas no lugar', d: 'Custa 6 de capital político.', ef: { cp: -6, rel: { [p.id]: 10 }, divida: 0.03 }, cpMin: 6 },
        { t: 'Recusar', d: 'Governo não é balcão, você diz. O partido não esquece.', ef: { rel: { [p.id]: -14 }, magoa: { [p.id]: 12 }, g: { media: 2 } } }] };
    } else if (x.dyn === 'fatura') {
      const pid = Object.entries(s.fatura).filter(([k, v]) => v >= 1.5 && k !== s.partido).sort((a, b) => b[1] - a[1])[0][0];
      const p = P[pid];
      s.ev = { id: x.id, t: `O ${pid} cobra a fatura`, x: `A bancada do ${p.nome} diz que as emendas prometidas não foram pagas e ameaça travar a pauta do governo. São ${p.cad} deputados.`, o: [
        { t: 'Pagar o combinado', d: 'Custa 6 de capital político e um pouco de orçamento.', ef: { cp: -6, rel: { [pid]: 6 }, despesa: { outras: 0.01 } }, cpMin: 6, quita: pid },
        { t: 'Prometer para o mês que vem', d: 'Ganha tempo. A conta cresce.', ef: { rel: { [pid]: -4 } } },
        { t: 'Dizer que a conta já está paga', d: 'O partido sai magoado.', ef: { rel: { [pid]: -12 }, magoa: { [pid]: 15 } }, quita: pid }] };
    } else if (x.dyn === 'stf') {
      const v = r.pick(s.vig.filter((q) => M[q.id].tipo === 'Decreto')); const m = M[v.id];
      s.ev = { id: x.id, t: 'O Supremo suspendeu um decreto seu', x: `Por 6 a 5, o STF suspendeu "${m.n}". O relator entende que o tema exige lei aprovada pelo Congresso.`, o: [
        { t: 'Acatar a decisão', d: 'O decreto perde efeito.', ef: { g: { media: 1 } }, revoga: m.id },
        { t: 'Criticar o Supremo publicamente', d: 'Agrada parte da base; o decreto cai igual.', ef: { risco: 6, g: { evang: 3, media: -4 } }, revoga: m.id },
        { t: 'Pedir à AGU que recorra ao plenário', d: 'Custa 7 de capital político. O decreto fica até o julgamento.', ef: { cp: -7 }, cpMin: 7 }] };
    } else s.ev = { id: x.id, t: x.t!, x: x.x!, o: x.o! };
  });
}
export function resolverEvento(s0: EstadoJogo, i: number): EstadoJogo {
  const s = clone(s0);
  if (!s.ev || s.evRes != null || !Number.isInteger(i) || !s.ev.o[i]) return s;
  const o = s.ev.o[i];
  if (o.cpMin && s.cp < o.cpMin) return s;
  aplicarEfeito(s, o.ef);
  if (o.pasta) { s.min[o.pasta[0]] = o.pasta[1]; s.st.ministros++; }
  if (o.revoga) revogar(s, o.revoga);
  if (o.quita) s.fatura[o.quita] = 0;
  if (o.mesa) eleicaoMesa(s, o.mesa);
  if (o.meta != null) { const y = Math.floor(s.mes / 12) + 1; s.orc.metas[y] = o.meta; }
  if (o.reforma) s.reforma = { ...(s.reforma ?? REFORMA_INICIAL), ...o.reforma };
  if (s.ev.id === 'humanitaria') {
    const j = (s.justica ??= { ...JUSTICA_INICIAL, pedidos: [] });
    j.pedidos.push(s.mes);
    // quem decide é o relator no STF; a posição do governo não muda a chance
    const concede = comRng(s, (r) => r.next() < 0.35);
    j.domiciliar = j.domiciliar || concede;
    s.feed.unshift({ mes: s.mes, k: 'm', txt: concede ? 'STF concede prisão domiciliar humanitária a Jair Bolsonaro, com tornozeleira e proibição de redes sociais' : 'STF nega a prisão domiciliar humanitária: laudos não apontam risco que a unidade não possa tratar' });
  }
  if (s.ev.id === 'voltaEduardo') { (s.justica ??= { ...JUSTICA_INICIAL, pedidos: [] }).eduardo = 'brasil'; }
  if (o.tcu) {
    const alvo = s.vig.find((v) => juridico(v.id).tcu && s.evHist[`tcu:${v.id}`] === s.mes);
    const atrasa = o.tcu === 'ajusta' || comRng(s, (r) => r.next() < 0.5);
    if (alvo && atrasa) { s.pend.forEach((p) => { if (p.src === alvo.id) p.mes += 6; }); s.econ.pendentes.forEach((p) => { if (p.rotulo.startsWith(M[alvo.id].n)) p.mes += 6; }); }
  }
  if (s.ev.id === 'escandalo' || s.ev.t.startsWith('Escândalo')) { if (i === 1) s.escandalos++; if (i === 0) s.escandalos = Math.max(0, s.escandalos - 1); }
  s.evRes = i;
  if(s.ev.id==='debate-legado'&&s.vidaPresidencial?.legado)s.vidaPresidencial.legado.respondido=true;
  // manchete: tira a pergunta do título e só baixa a primeira letra da opção (preserva siglas como PIB e PRF)
  const tituloEv = s.ev.t.replace(/[?!.:\s]+$/, '');
  const escolha = inicialMinuscula(tituloOpcaoEvento(s,i));
  s.feed.unshift({ mes: s.mes, k: 'm', txt: `${tituloEv}: governo decide ${escolha}` });
  registraDecisao(s, 'crise', `${s.ev.t} → ${tituloOpcaoEvento(s,i)}`);
  registrarEscolhaNarrativa(s,i);
  registrarContinuidade(s);
  return s;
}

/* ---------- fim do mês ---------- */
export const mpsVencendo = (s: EstadoJogo) => s.mps.filter((x) => x.vota <= s.mes);
/** Conversão da MP: aprovada sem mudança é promulgada; com mudança, vira projeto de lei de conversão e vai à sanção. */
export function aplicarMP(s0: EstadoJogo, id: string, t: Tramitacao): EstadoJogo {
  const s = clone(s0);
  const m = M[id];
  s.mps = s.mps.filter((x) => x.id !== id);
  if (t.aprovada) {
    s.st.aprovadas++;
    if (t.acrescimos.length) {
      s.autografos.push({ n: ++s.seq, titulo: `${m.n} (projeto de lei de conversão)`, d: m.d, tipo: 'PLV', ideo: m.ideo, mes: s.mes, origem: 'mp', medida: id, acrescimos: t.acrescimos });
      s.feed.unshift({ mes: s.mes, k: 'm', txt: `Congresso aprova a MP "${m.n}" com mudanças; o projeto de lei de conversão vai à sanção` });
    } else s.feed.unshift({ mes: s.mes, k: 'm', txt: `Congresso converte em lei a MP: ${m.n}` });
  } else {
    revogar(s, id); s.st.rejeitadas++; s.cp = clamp(s.cp - 5, 0, 99); s.bloq[id] = proximaSessao(s.mes);
    s.feed.unshift({ mes: s.mes, k: 'm', txt: `MP rejeitada: ${m.n} perde efeito e não pode ser reeditada nesta sessão legislativa` });
  }
  registraDecisao(s, 'mp', `MP ${m.n}: ${t.aprovada ? 'convertida' : 'rejeitada'}`);
  return s;
}

/* ---------- Senado, Mesas e indicações ---------- */
function presidenteSenado(s: EstadoJogo, excluir: string | null) {
  const p = [...PARTIDOS].filter((x) => x.fis >= 0.7).sort((a, b) => b.sen * b.fis - a.sen * a.fis)[0];
  const cand = parlamento(s).sen.filter((x) => x.p === p.id && x.nome !== excluir);
  const d = cand[0] ?? parlamento(s).sen.find((x) => x.p === p.id)!;
  return { nome: d.nome, p: p.id, uf: d.uf };
}
function eleicaoMesa(s: EstadoJogo, opcao: 'centrao' | 'proprio' | 'neutro') {
  const anterior = s.presCamara.nome;
  const centrao = PARTIDOS.filter((p) => p.fis >= 0.85 && p.id !== s.partido).sort((a, b) => b.cad - a.cad)[0];
  // o partido vencedor indica o seu deputado real, quando há um no jogo; senão, um parlamentar da bancada
  const dep = (pid: string) => { const r = deputadoReal(pid, anterior); return r ? { nome: r.nome, uf: r.uf } : parlamento(s).dep.filter((d) => d.p === pid && d.nome !== anterior)[0]; };
  let vencedor = centrao.id;
  if (opcao === 'proprio') {
    const base = PARTIDOS.filter((p) => s.rel[p.id] >= 60 || p.id === s.partido).reduce((a, p) => a + p.cad, 0);
    const ganha = comRng(s, (r) => r.next() < clamp((base - 180) / 160 + (s.op.aprov - 45) / 60, 0.08, 0.8));
    if (ganha) vencedor = s.partido; else s.magoa[centrao.id] = clamp((s.magoa[centrao.id] ?? 0) + 15, 0, 60);
  }
  const d = dep(vencedor);
  s.presCamara = { nome: d.nome, p: vencedor, uf: d.uf };
  s.presSenado = presidenteSenado(s, s.mes > 12 ? s.presSenado.nome : null);
  s.feed.unshift({ mes: s.mes, k: 'm', txt: `${d.nome} (${vencedor}-${d.uf}) é eleito presidente da Câmara; ${s.presSenado.nome} (${s.presSenado.p}) comanda o Senado e o Congresso` });
}
function abreIndicacao(s: EstadoJogo, cargo: 'STF' | 'PGR', vaga: string) {
  if (s.indicacoes.some((i) => i.cargo === cargo)) return;
  const candidatos = cargo === 'STF' ? candidatosSTF(s.seedParlamento, s.mes, s.ideo) : candidatosPGR(s.seedParlamento, s.mes, s.pgr);
  s.indicacoes.push({ cargo, vaga, candidatos, tentativa: 0 });
}
/** Resultado da sabatina: aprovado, toma posse; rejeitado, o presidente indica outro nome. */
export function aplicarSabatina(s0: EstadoJogo, cargo: 'STF' | 'PGR', idx: number, t: Tramitacao): EstadoJogo {
  const s = clone(s0);
  const ind = s.indicacoes.find((i) => i.cargo === cargo);
  if (!ind) return s;
  const c = ind.candidatos[idx];
  if (t.aprovada) {
    s.indicacoes = s.indicacoes.filter((i) => i !== ind);
    if (cargo === 'STF') {
      const k = s.stf.findIndex((m) => m.vaga);
      if (k >= 0) s.stf[k] = { nome: c.nome, fem: c.fem, ideo: c.ideo, voce: true, aposenta: null };
      if (c.perfil.includes('Centrão')) aplicarEfeito(s, { rel: { '*fis': 4 } });
      s.feed.unshift({ mes: s.mes, k: 'm', txt: `Senado aprova ${c.nome} para o Supremo; ${c.fem ? 'a nova ministra' : 'o novo ministro'} toma posse` });
    } else {
      s.pgr = { nome: c.nome, fem: c.fem, perfil: c.pgr ?? 'carreira', ate: s.mes + 24 };
      s.feed.unshift({ mes: s.mes, k: 'm', txt: `Senado aprova ${c.nome} para a Procuradoria-Geral da República, com mandato de dois anos` });
    }
    aplicarEfeito(s, { g: { media: c.ef.imprensa } });
  } else {
    ind.tentativa++;
    ind.candidatos = cargo === 'STF' ? candidatosSTF(s.seedParlamento, s.mes * 7 + ind.tentativa, s.ideo) : candidatosPGR(s.seedParlamento, s.mes * 7 + ind.tentativa, s.pgr);
    s.cp = clamp(s.cp - 6, 0, 99); aplicarEfeito(s, { g: { media: -3 } });
    s.feed.unshift({ mes: s.mes, k: 'm', txt: `Derrota histórica: o Senado rejeita ${c.nome}, indicad${c.fem ? 'a' : 'o'} ${cargo === 'STF' ? 'ao Supremo' : 'à Procuradoria-Geral da República'}` });
  }
  registraDecisao(s, 'indicacao', `${cargo}: ${c.nome} ${t.aprovada ? 'aprovado' : 'rejeitado'} pelo Senado`);
  return s;
}

/* ---------- Supremo Tribunal Federal ---------- */
const reversivel = (id: string) => { const { depois: _d, potencial: _p, divida: _dv, ...r } = M[id].ef; return r; };
function suspende(s: EstadoJogo, a: AcaoSTF) {
  if (a.suspensa) return;
  if (a.medida) revogar(s, a.medida); else if (a.ef) aplicarEfeito(s, a.ef, undefined, -1);
  a.suspensa = true;
}
function restaura(s: EstadoJogo, a: AcaoSTF) {
  if (!a.suspensa) return;
  if (a.medida) { s.vig.push({ id: a.medida, mes: s.mes }); aplicarEfeito(s, reversivel(a.medida)); } else if (a.ef) aplicarEfeito(s, a.ef);
  a.suspensa = false;
}
/** O governo reforça a defesa no STF: a AGU defende a norma (art. 103, §3º, e art. 131). */
export function reforcarAGU(s0: EstadoJogo, n: number): EstadoJogo {
  const s = clone(s0);
  const a = s.acoes.find((x) => x.n === n);
  if (!a || a.agu || s.cp < 4) return s;
  s.cp -= 4; a.agu = true;
  registraDecisao(s, 'agu', `AGU reforça a defesa na ${a.classe} ${a.n}`);
  return s;
}
/** O presidente é legitimado para propor ADI e ADC (art. 103, I). */
export function ajuizar(s0: EstadoJogo, i: number): EstadoJogo {
  const s = clone(s0);
  const c = s.contestaveis[i];
  if (!c || s.cp < 3) return s;
  s.cp -= 3;
  s.contestaveis.splice(i, 1);
  const n = ++s.seq;
  s.acoes.push({ n, classe: c.k === 'pdl' ? 'ADC' : 'ADI', alvo: c.titulo, titulo: c.titulo, autor: 'Presidente da República, pela AGU', relator: sorteiaRelator(s.stf, `${n}:${c.titulo}`),
    mes: s.mes, liminar: 'negada', julga: s.mes + 3, risco: c.risco, agu: true, doGoverno: true, medida: c.medida, ef: c.ef, suspensa: c.k === 'pdl' });
  s.feed.unshift({ mes: s.mes, k: 'm', txt: `AGU vai ao Supremo: ${c.k === 'pdl' ? 'ação para restabelecer o decreto' : `ação contra "${c.titulo}"`}` });
  registraDecisao(s, 'stf', `Governo ajuíza ${c.k === 'pdl' ? 'ADC' : 'ADI'}: ${c.titulo}`);
  return s;
}
function processaSTF(s: EstadoJogo, r: Rng, avisos: string[]) {
  const def = deferenciaSTF(s.stf, s.ideo);
  for (const a of [...s.acoes]) {
    if (a.liminar === 'pendente' && s.mes >= a.mes + 1) {
      // com a PEC das decisões individuais, liminar contra o governo só pelo plenário: fica rara
      const p = clamp(a.risco * 1.3 * (1.15 - def) * (a.agu ? 0.6 : 1) * (emVigor(s, 'pecMonocratica') ? 0.25 : 1), 0.02, 0.8);
      if (r.next() < p) {
        if (r.next() < clamp(0.35 + (1 - def) * 0.6, 0.3, 0.9)) {
          a.liminar = 'deferida'; suspende(s, a);
          s.feed.unshift({ mes: s.mes - 1, k: 'm', txt: `Ministro ${a.relator} suspende "${a.titulo}" em liminar; o plenário virtual referenda a decisão` });
          avisos.push(`STF suspendeu "${a.titulo}" até o julgamento de mérito`);
        } else {
          a.liminar = 'negada';
          s.feed.unshift({ mes: s.mes - 1, k: 'm', txt: `Plenário do STF derruba liminar do ministro ${a.relator} contra "${a.titulo}"` });
        }
      } else a.liminar = 'negada';
    }
    if (s.mes >= a.julga) {
      s.acoes = s.acoes.filter((x) => x !== a);
      if (a.doGoverno) {
        const ganha = r.next() < clamp(0.25 + def * 0.55 + (a.risco - 0.5) * 0.4, 0.15, 0.85);
        if (ganha) {
          if (a.classe === 'ADC' && a.medida) { restaura(s, a); s.pdlTentado = s.pdlTentado.filter((x) => x !== a.medida); }
          else if (a.ef) aplicarEfeito(s, a.ef, undefined, -1);
          s.feed.unshift({ mes: s.mes - 1, k: 'm', txt: `STF dá razão ao governo: ${a.classe === 'ADC' ? `decreto "${M[a.medida!].n}" volta a valer` : `"${a.titulo}" é declarado inconstitucional`}` });
          avisos.push('O Supremo deu razão ao governo numa ação da AGU');
        } else s.feed.unshift({ mes: s.mes - 1, k: 'm', txt: `STF nega a ação do governo sobre "${a.titulo}"` });
        continue;
      }
      const proc = r.next() < clamp(a.risco * 1.6 * (1.15 - def) * (a.agu ? 0.65 : 1), 0.03, 0.85);
      if (proc) {
        suspende(s, a);
        if (a.medida) s.bloq[a.medida] = 999;
        s.feed.unshift({ mes: s.mes - 1, k: 'm', txt: `Plenário do STF declara inconstitucional "${a.titulo}" (${a.classe} ${a.n}, relator ${a.relator})` });
        avisos.push(`STF derrubou "${a.titulo}"`);
        aplicarEfeito(s, { g: { media: -1 } });
      } else {
        const estava = a.suspensa; restaura(s, a);
        s.feed.unshift({ mes: s.mes - 1, k: 'm', txt: `STF valida "${a.titulo}"${estava ? '; a norma volta a valer' : ''}` });
      }
    }
  }
  // novas ações: no máximo uma por mês
  const alvos = [
    ...s.vig.filter((v) => s.mes - v.mes <= 8).map((v) => ({ chave: v.id, titulo: M[v.id].n, medida: v.id as string | undefined, ef: undefined as Efeito | undefined, risco: juridico(v.id).risco, decreto: M[v.id].tipo === 'Decreto' })),
    ...s.leis.filter((l) => s.mes - l.mes <= 8).map((l) => { const pj = PROJETOS_CONGRESSO.find((x) => x.id === l.id); return { chave: `lei:${l.id}`, titulo: l.titulo, medida: undefined, ef: pj?.ef, risco: pj?.inconst ? 0.4 : 0.06, decreto: false }; }),
  ].filter((x) => !s.contestados.includes(x.chave));
  for (const x of alvos) {
    if (!(x.medida && juridico(x.medida).imediata) && r.next() >= x.risco * 0.22) continue;
    s.contestados.push(x.chave);
    const opos = [...PARTIDOS].filter((p) => p.id !== s.partido).sort((a, b) => s.rel[a.id] - s.rel[b.id])[0];
    const autor = s.pgr.perfil === 'lista' && r.next() < 0.3 ? 'Procuradoria-Geral da República' : r.next() < 0.5 ? `${opos.nome} (${opos.id})` : r.pick(LEGITIMADOS);
    const n = ++s.seq;
    const classe = x.decreto && x.risco < 0.2 ? 'ADPF' : 'ADI';
    s.acoes.push({ n, classe, alvo: x.chave, titulo: x.titulo, autor, relator: sorteiaRelator(s.stf, `${n}:${x.chave}`), mes: s.mes, liminar: 'pendente', julga: s.mes + 3 + Math.floor(r.next() * 6), risco: x.risco, agu: false, doGoverno: false, medida: x.medida, ef: x.ef, suspensa: false });
    s.feed.unshift({ mes: s.mes - 1, k: 'm', txt: `${autor} vai ao STF contra "${x.titulo}" (${classe})` });
    break;
  }
}

/* ---------- TCU, orçamento e PGR ---------- */
const metaDoAno = (s: EstadoJogo, y: number) => s.orc.metas[y] ?? 1.0;
function processaControle(s: EstadoJogo, r: Rng, avisos: string[], fechado: number) {
  const y = Math.floor(s.mes / 12);
  const e = s.econ;
  // virada do ano: meta nova, gatilho do arcabouço e Orçamento
  if (s.mes % 12 === 0) {
    const yAnt = y - 1;
    if (primarioMeta(e) < metaDoAno(s, yAnt) - 0.25) {
      s.orc.gatilho = 2027 + y;
      avisos.push(`Meta de ${2026 + y} descumprida: em ${2027 + y} o limite de despesa cresce só 50% da alta da receita, não 70% (LC 200/2023)`);
    }
    if (y >= 1 && y <= 3) {
      // receita real em 12 meses até junho do ano anterior; no primeiro ano, compara com o início do mandato
      const rec = s.hist.receita, iDepois = (y - 1) * 12 + 5, iAntes = Math.max(0, (y - 2) * 12 + 5);
      // no primeiro ano a janela tem só 5 meses (o jogo começa em janeiro de 2027): usa a variação da receita no
      // período, sem anualizar, com o crescimento do PIB em 12 meses
      const pibJunho = s.hist.pib[iDepois] ?? e.crescimento;
      const receitaReal = rec && rec[iDepois] != null && rec[iAntes] != null ? receitaRealEntre(rec[iDepois], rec[iAntes], pibJunho) : e.crescimento;
      const fator = s.orc.gatilho === 2027 + y ? FATOR_GATILHO : FATOR_NORMAL;
      const cresc = crescimentoPermitido(receitaReal, fator);
      const anterior = limiteFiscal(s).limite;
      s.orc.lim = { ano: 2027 + y, limite: novoLimite(anterior, cresc, e.crescimento), cresc, fator, receitaReal, anterior };
      s.feed.unshift({ mes: fechado, k: 's', txt: `Limite de despesa de ${2027 + y}: inflação mais ${f(cresc)}% reais (${Math.round(fator * 100)}% da alta de ${f(receitaReal)}% da receita, entre 0,6% e 2,5%)` });
    }
    const sobrestando = s.vetos.some((v) => v.mes <= fechado - 1);
    if (sobrestando && r.next() < 0.6) {
      s.orc.duodecimo = true; aplicarEfeito(s, { despesa: { investimento: -0.08 } });
      s.feed.unshift({ mes: fechado, k: 'm', txt: `Vetos trancam a pauta do Congresso e o Orçamento de ${2027 + y} não é votado; governo começa o ano gastando por duodécimos` });
    } else s.feed.unshift({ mes: fechado, k: 'm', txt: `Congresso aprova o Orçamento de ${2027 + y}, com as emendas impositivas: 2% da receita corrente líquida nas individuais e 1% nas de bancada` });
  }
  if (s.mes % 12 === 1 && s.orc.duodecimo) {
    s.orc.duodecimo = false; aplicarEfeito(s, { despesa: { investimento: 0.08 } });
    s.feed.unshift({ mes: fechado, k: 'm', txt: 'Com atraso, Congresso aprova o Orçamento do ano' });
  }
  if (fechado % 12 === 6) s.feed.unshift({ mes: fechado, k: 's', txt: `Congresso aprova a LDO de ${2028 + Math.floor(fechado / 12)} antes do recesso (art. 57, §2º)` });
  if (fechado % 12 === MES_PLOA) s.feed.unshift({ mes: fechado, k: 's', txt: `Governo envia ao Congresso o projeto de Orçamento de ${2028 + Math.floor(fechado / 12)}` });
  // relatório bimestral de receitas e despesas: com a despesa acima do limite, o governo é obrigado a bloquear
  // despesas discricionárias (LC 200/2023 e LRF, art. 9º)
  if ([1, 3, 5, 7, 9, 11].includes(s.mes % 12)) {
    let falta = -folgaFiscal(s);
    if (falta > 1e-6) {
      let cortado = 0;
      for (const k of ['outras', 'investimento'] as const) {
        const piso = LIMITE_DOTACAO[k][0];
        const cabe = e.despesaEstrutural[k] * (s.pol.dotacao[k] - piso);
        const corta = Math.min(cabe, falta);
        if (corta > 1e-6) { s.pol.dotacao[k] -= corta / e.despesaEstrutural[k]; falta -= corta; cortado += corta; }
      }
      if (cortado > 1e-6) s.feed.unshift({ mes: fechado, k: 'm', txt: `Relatório bimestral: governo bloqueia R$ ${f(emReais(e, cortado), 0)} bi em custeio e investimentos para caber no limite de despesas` });
      if (falta > 0.02 && s.orc.pressao !== ano(s.mes)) {
        s.orc.pressao = ano(s.mes);
        aplicarEfeito(s, { risco: 10, confianca: -2 });
        s.feed.unshift({ mes: fechado, k: 'm', txt: `Despesa obrigatória já não cabe no limite de ${ano(s.mes)} nem com bloqueios; mercado cobra revisão de gastos` });
        avisos.push(`A despesa obrigatória passou do limite de ${ano(s.mes)} em ${f(falta, 2)}% do PIB, mesmo com os bloqueios`);
      }
    }
  }
  // relatórios bimestrais e alertas do TCU (LRF, arts. 9º e 59, §1º)
  if ([3, 5, 7, 9, 11].includes(s.mes % 12) && primarioMeta(e) < metaDoAno(s, y) - 0.25) {
    s.tcu.alertas[y] = (s.tcu.alertas[y] ?? 0) + 1;
    const contingenciou = s.pol.dotacao.outras < 1 || s.pol.dotacao.investimento < 1;
    if (!contingenciou) s.tcu.ignorados[y] = (s.tcu.ignorados[y] ?? 0) + 1;
    s.feed.unshift({ mes: fechado, k: 'm', txt: `TCU alerta: a meta fiscal de ${2027 + y} está em risco${contingenciou ? '' : ' e o governo não contingenciou despesas'}` });
  }
  // parecer prévio sobre as contas do ano anterior (art. 71, I)
  if (s.mes % 12 === MES_PARECER_TCU && y >= 1) {
    const ya = y - 1;
    const final = s.hist.primario[12 * (ya + 1)] ?? e.primario;
    const av = avaliarContas({ ano: 2027 + ya, primarioFinal: final + AJUSTE_META, meta: metaDoAno(s, ya), furouTeto: s.tetoFurado.includes(2027 + ya), congelou: s.congelou.includes(2027 + ya), emendaPix: s.emendaPix.includes(2027 + ya), alertasIgnorados: s.tcu.ignorados[ya] ?? 0 });
    s.tcu.pareceres.push({ ano: 2027 + ya, resultado: av.resultado, motivos: av.motivos, mes: s.mes });
    if (av.resultado === 'irregular') {
      aplicarEfeito(s, { risco: 12, g: { media: -4 }, rel: { '*fis': -3 } });
      s.crimes.push(`Contas de ${2027 + ya} com parecer pela rejeição no TCU`);
      avisos.push(`TCU recomenda ao Congresso rejeitar as contas de ${2027 + ya}`);
    } else if (av.resultado === 'ressalvas') aplicarEfeito(s, { risco: 3 });
    s.feed.unshift({ mes: fechado, k: 'm', txt: av.resultado === 'regular' ? `TCU aprova sem ressalvas as contas de ${2027 + ya} do presidente` : av.resultado === 'ressalvas' ? `TCU aprova com ressalvas as contas de ${2027 + ya}: ${inicialMinuscula(av.motivos[0])}` : `TCU recomenda rejeitar as contas de ${2027 + ya}; oposição fala em crime de responsabilidade` });
  }
  // PGR: mandato de dois anos
  if (s.mes === s.pgr.ate) abreIndicacao(s, 'PGR', `Mandato de ${s.pgr.nome} termina em ${dataMes(s.mes)}`);
  // STF: aposentadoria compulsória aos 75 anos
  for (const m of s.stf) if (m.aposenta === s.mes && !m.vaga) {
    m.vaga = true; m.aposenta = null;
    s.feed.unshift({ mes: fechado, k: 'm', txt: `Ministr${m.fem ? 'a' : 'o'} ${m.nome} se aposenta compulsoriamente aos 75 anos e abre vaga no STF` });
    abreIndicacao(s, 'STF', `Vaga de ${m.nome}`);
  }
}

/** Projeto aprovado por iniciativa do próprio Congresso chega para sanção. */
function pautaDoCongresso(s: EstadoJogo, r: Rng) {
  if (emRecesso(s.mes - 1)) return;
  const usados = new Set([...s.leis.map((l) => l.id), ...s.autografos.map((a) => a.projeto), ...s.vetos.map((v) => v.projeto)]);
  const relFis = mediaRel(s, (p) => p.fis >= 0.7);
  if (r.next() >= 0.08 + Math.max(0, 50 - relFis) / 150) return;
  const cand = PROJETOS_CONGRESSO.filter((p) => !usados.has(p.id) && !s.contestados.includes(`pj:${p.id}`));
  if (!cand.length) return;
  const p = r.pick(cand);
  s.contestados.push(`pj:${p.id}`);
  const acr = r.next() < 0.25 ? [r.pick(ACRESCIMOS)] : [];
  s.autografos.push({ n: ++s.seq, titulo: p.t, d: p.d, tipo: p.tipo, ideo: p.ideo, mes: s.mes, origem: 'congresso', projeto: p.id, ef: p.ef, inconst: p.inconst, acrescimos: acr });
  s.feed.unshift({ mes: s.mes - 1, k: 'm', txt: `Congresso aprova projeto de iniciativa parlamentar e envia à sanção: ${p.t}` });
}

export interface FechamentoMes {
  fechado: number;
  antes: { econ: Economia; aprov: number; ag: Record<GrupoId, number>; fatores: Record<Fator, number> };
  copom: Economia['ultimoCopom'];
  avisos: string[];
  muni: { bom: boolean; cap: number } | null;
  explicacao: ReturnType<typeof explicarVariacao>;
  pedeImpeachment: boolean;
  pedeDenuncia: boolean;
}

export function avancarMes(s0: EstadoJogo): { s: EstadoJogo; fech: FechamentoMes } {
  let s = clone(s0);
  const fechado = s.mes;
  const antes = { econ: s0.econ, aprov: s.op.aprov, ag: { ...s.op.ag }, fatores: { ...s.op.fatores } };
  const avisos: string[] = [];
  // sanção tácita: autógrafo com mais de 15 dias úteis sem decisão (art. 66, §3º)
  for (const a of s.autografos.filter((x) => x.mes < fechado)) {
    s = sancionar(s, a.n, [], false, 'interesse');
    s.feed[0] = { mes: fechado, k: 'm', txt: `Sanção tácita: "${a.titulo}" vira lei sem a assinatura do presidente (art. 66, §3º)` };
    avisos.push(`Sanção tácita de "${a.titulo}"`);
  }
  s.mes += 1;
  // efeitos que chegam agora
  const vencem = s.pend.filter((p) => p.mes <= s.mes);
  s.pend = s.pend.filter((p) => p.mes > s.mes);
  for (const p of vencem) { aplicarPendencia(s,p); avisos.push(p.rotulo); }
  // economia
  const res = comRng(s, (r) => passoEconomia(s.econ, s.pol, r));
  s.econ = res.economia;
  if (s.mes % 12 === 0) s.econ.metaPrimario = metaDoAno(s, Math.floor(s.mes / 12));
  avisos.push(...res.eventos);
  s.pol.vendaReservas = 0;
  if (res.copom) s.pol.pedidoSelic = null;
  // política
  GRUPOS.forEach((g) => { s.mood[g.id] *= 0.93; s.moodNeg[g.id] *= 0.975; s.saturacao[g.id] *= 0.92; });
  PARTIDOS.forEach((p) => { s.magoa[p.id] = (s.magoa[p.id] ?? 0) * 0.97; s.fatura[p.id] = (s.fatura[p.id] ?? 0) * 0.9; });
  if (s.mes % 12 === 0) s.despesaNovaAno = 0;
  s.pautaLiberada = null; s.urgente = null;
  s.lua *= 0.88;
  recalcula(s);
  PARTIDOS.forEach((p) => (s.rel[p.id] = clamp(s.rel[p.id] + (relAlvo(s, p.id) - s.rel[p.id]) * 0.1, 0, 100)));
  s.cp = clamp(s.cp + 2 + Math.max(0, (s.op.aprov - 30) / 8), 0, 99);
  // 8 de janeiro: manchete quando a situação dos casos muda (anistia em vigor, derrubada pelo STF, indulto etc.)
  {
    const j = (s.justica ??= { ...JUSTICA_INICIAL, pedidos: [] });
    const agora = situacaoJustica(s), antes = j.ultima;
    if (antes) {
      if (antes.bolsonaro !== agora.bolsonaro) s.feed.unshift({ mes: s.mes, k: 'm', txt: agora.bolsonaro === 'anistiado' ? 'Com a anistia em vigor, Jair Bolsonaro deixa a prisão; segue inelegível pela decisão do TSE' : antes.bolsonaro === 'anistiado' ? 'Com a anistia derrubada, Jair Bolsonaro volta a cumprir pena' : agora.bolsonaro === 'domiciliar' ? 'Jair Bolsonaro passa à prisão domiciliar' : 'Jair Bolsonaro volta à prisão' });
      if (antes.oitoJan !== agora.oitoJan) s.feed.unshift({ mes: s.mes, k: 'm', txt: agora.oitoJan === 'cumprindo pena' ? 'Condenados do 8 de janeiro voltam a cumprir as penas originais' : `Condenados do 8 de janeiro: ${agora.oitoJan === 'anistiados' ? 'anistia em vigor, presos começam a ser soltos' : agora.oitoJan === 'indultados' ? 'indulto presidencial em vigor' : 'penas revistas pela nova lei, com progressão mais rápida'}` });
    }
    j.ultima = agora;
  }
  // pesquisas de 2º turno a partir de julho de 2029; a oscilação vem do mês e da semente, sem mexer no sorteio do jogo
  if (s.mes >= 30 && s.mes < ELEICAO_MES && !s.urna) {
    const osc = ((((s.seedParlamento % 997) * 31 + s.mes * 17) % 100) / 100 - 0.5) * 3;
    const gov = clamp(forcaEleitoral(s, 3) + osc, 15, 85);
    (s.pesquisas ??= []).push({ mes: s.mes, gov });
    if (s.mes >= 36) {
      const c = candidatos2030(s);
      const lider = gov >= 50 ? c.candidato.nome : c.oponente.nome;
      s.feed.unshift({ mes: s.mes, k: 's', txt: `Pesquisa de 2º turno: ${c.candidato.nome} ${Math.round(gov)}% × ${Math.round(100 - gov)}% ${c.oponente.nome} (${c.oponente.partido}) nos votos válidos; ${Math.abs(gov - 50) < 2.5 ? 'empate técnico' : `${lider} na frente`}` });
    }
  }
  let muni: FechamentoMes['muni'] = null;
  if (s.mes === MUNICIPAL + 1) {
    const bom = s.op.aprov >= 42; muni = { bom, cap: Math.round(clamp(6 + (s.op.aprov - 40) * 0.5, 1, 20)) }; s.st.municipal = muni;
    PARTIDOS.forEach((p) => { if (p.id !== s.partido && s.rel[p.id] >= 45) s.rel[p.id] = clamp(s.rel[p.id] + (bom ? 6 : -6), 0, 100); });
    s.cp = clamp(s.cp + (bom ? 10 : -5), 0, 99);
    s.feed.unshift({ mes: fechado, k: 'm', txt: bom ? `Eleições municipais: aliados do governo vencem em ${muni.cap} capitais` : `Eleições municipais: derrota do governo, aliados levam só ${muni.cap} capitais` });
  }
  // instituições
  comRng(s, (r) => { processaSTF(s, r, avisos); processaControle(s, r, avisos, fechado); pautaDoCongresso(s, r); });
  recalcula(s);
  registra(s);
  const e = s.econ;
  s.st.piorIpca = Math.max(s.st.piorIpca, e.ipca); s.st.minAprov = Math.min(s.st.minAprov, s.op.aprov); s.st.maxAprov = Math.max(s.st.maxAprov, s.op.aprov); s.st.pibs.push(e.crescimento);
  imprensa(s, antes.econ, res.copom, fechado);
  if (fechado === ELEICAO_MES) processaEleicao(s, avisos);
  // impeachment: pedido aceito pelo presidente da Câmara, com base em crime de responsabilidade (art. 85; Lei 1.079/1950)
  s.baixa = s.op.aprov < 22 ? s.baixa + 1 : 0;
  if (s.impeach != null && s.mes - s.impeach > 12) s.impeach = null;
  let pedeImpeachment = false;
  if (s.baixa >= 3 && s.impeach == null) {
    const temCrime = s.crimes.length > 0;
    const aceita = comRng(s, (r) => r.next() < clamp((temCrime ? 0.55 : s.op.aprov < 15 ? 0.25 : 0.05) + (50 - s.rel[s.presCamara.p]) / 120, 0, 0.9));
    if (aceita) pedeImpeachment = true;
    else if (s.baixa === 3) s.feed.unshift({ mes: fechado, k: 'm', txt: `Presidente da Câmara, ${s.presCamara.nome}, arquiva pedido de impeachment${temCrime ? ' por ora' : ': "não há crime de responsabilidade"'}` });
  }
  // denúncia por crime comum (art. 86)
  let pedeDenuncia = false;
  if (!pedeImpeachment && s.denuncia == null && s.escandalos >= 2) {
    pedeDenuncia = comRng(s, (r) => r.next() < 0.05 * PERFIS_PGR[s.pgr.perfil].investiga * (s.op.aprov < 35 ? 2 : 1) * (s.escandalos >= 4 ? 1.5 : 1));
    if (pedeDenuncia) s.denuncia = s.mes;
  }
  s.alavancasMes = [];
  s.medida = null;
  if (s.convocado != null && s.convocado < s.mes) s.convocado = null;
  s.ultimoBalanco=explicarRodada(s0,s);
  return { s, fech: { fechado, antes, copom: res.copom, avisos, muni, explicacao: explicarVariacao(antes.fatores, s.op.fatores), pedeImpeachment, pedeDenuncia } };
}

function relAlvo(s: EstadoJogo, pid: string) {
  if (pid === s.partido) return 88;
  const p = P[pid];
  let pastas = 0; PASTAS.forEach((pa) => { if (s.min[pa.id] === pid) pastas += pa.peso; });
  return clamp(38 + pastas * 8 - Math.abs(p.ideo - s.ideo) * 7 * (1 - p.fis * 0.6) + (s.op.aprov - 40) * 0.35 * (p.fis + 0.2) + DIFS[s.dif].rel * 0.6 - 0.8 * (s.magoa[pid] ?? 0), 3, 95);
}

export function aplicarImpeachment(s0: EstadoJogo, t: Tramitacao): EstadoJogo {
  const s = clone(s0);
  s.impeach = s.mes;
  if (t.aprovada) { s.fim = { tipo: 'impeachment', motivo: 'Condenado pelo Senado por crime de responsabilidade.' }; registraDecisao(s, 'fim', 'Impeachment aprovado'); return s; }
  s.st.sobreviveu = true; s.cp = clamp(s.cp + 10, 0, 99); GRUPOS.forEach((g) => (s.mood[g.id] += 4)); recalcula(s);
  s.feed.unshift({ mes: s.mes, k: 'm', txt: `Impeachment barrado (${t.parouEm ?? 'Congresso'}): ${placarDe(t)}` });
  return s;
}
export function aplicarDenuncia(s0: EstadoJogo, t: Tramitacao): EstadoJogo {
  const s = clone(s0);
  if (t.aprovada) { s.fim = { tipo: 'impeachment', motivo: 'Afastado após o STF receber denúncia por crime comum.' }; registraDecisao(s, 'fim', 'Afastado por denúncia da PGR'); return s; }
  s.st.sobreviveu = true; s.escandalos = 0; s.cp = clamp(s.cp + 4, 0, 99);
  s.feed.unshift({ mes: s.mes, k: 'm', txt: `Denúncia da PGR contra o presidente não prospera (${t.parouEm ?? 'STF'})` });
  registraDecisao(s, 'denuncia', 'Denúncia barrada');
  return s;
}

export const deveTerminar = (s: EstadoJogo) => s.mes > ULTIMO_MES;
/**
 * Eleição de outubro de 2030: 1º turno no dia 6 e, se ninguém passar de 50% dos votos válidos, 2º turno no dia 27.
 * Presidente no segundo mandato seguido não concorre (art. 14, §5º): quem disputa é o candidato do seu campo.
 */
/** Força eleitoral do governo no 2º turno, em % dos votos válidos, sem o ruído da urna. */
export function forcaEleitoral(s: EstadoJogo, meses = 6) {
  const e = s.econ;
  const ok = s.comp.filter((id) => compromissoOk(s, id)).length;
  const nok = s.comp.length - ok;
  const ult = s.hist.aprov.slice(-meses);
  const aprovMedia = ult.reduce((a, b) => a + b, 0) / ult.length;
  return 50 + (aprovMedia - 40) * 0.9 + (e.crescimento - 2) * 1.5 - (e.ipca - 4) + ok * 2 - nok * 1.5 - (!s.podeReeleger ? 2.5 : 0);
}
/** Candidatos de 2030 com o partido do governo e a ideologia do mandato. */
export const candidatos2030 = (s: EstadoJogo) => candidatos({ nome: s.nome, partido: s.partido, ideo: s.ideo, podeReeleger: s.podeReeleger, vice: s.vice });
/** Mapa por UF para um resultado nacional do governo. */
export const mapaEleitoral = (s: EstadoJogo, nacional: number) => votoPorUF(nacional, ladoDoGoverno(s.ideo), desvioRegional(s.op.ag, s.op.aprov));

function apurar(s: EstadoJogo) {
  const sucessor = !s.podeReeleger;
  const c = candidatos2030(s);
  const base = forcaEleitoral(s);
  const u = comRng(s, (r) => {
    const forca = base + (r.next() - 0.5) * 5;
    const turno2 = clamp(forca, 18, 78);
    const turno1 = clamp(turno2 * 0.92 - 1.5 + (r.next() - 0.5) * 4, 8, 70);
    if (turno1 > 50) return { turno1, turno2: null, venceu: true, foiAo2: false, sucessor };
    if (turno1 < 22) return { turno1, turno2: null, venceu: false, foiAo2: false, sucessor };
    return { turno1, turno2, venceu: turno2 > 50, foiAo2: true, sucessor };
  });
  // no 1º turno, o adversário principal fica com cerca de 4/5 dos votos que não vão para o governo; o resto se divide
  // entre os demais candidatos
  const opo1 = clamp((100 - u.turno1) * 0.78, 0, 100 - u.turno1);
  return { ...u, candidato: c.candidato.nome, oponente: c.oponente.nome, oponentePartido: c.oponente.partido, opo1, uf: mapaEleitoral(s, u.turno2 ?? u.turno1) };
}
/** Fecha outubro de 2030: apura a eleição e abre a transição de novembro e dezembro. */
function processaEleicao(s: EstadoJogo, avisos: string[]) {
  const u = apurar(s);
  s.urna = u;
  const quem = u.sucessor ? (u.candidato && u.candidato !== 'o candidato do governo' ? `${u.candidato}, candidato do governo,` : 'O candidato do governo') : `${s.avatar.fem ? 'A presidenta' : 'O presidente'} ${s.nome}`;
  const txt = u.venceu
    ? `${quem} vence ${u.foiAo2 ? `o 2º turno com ${f(u.turno2!)}%` : `no 1º turno, com ${f(u.turno1)}%`} dos votos válidos`
    : u.foiAo2 ? `${quem} perde o 2º turno: ${f(u.turno2!)}% dos votos válidos` : `${quem} fica fora do 2º turno, com ${f(u.turno1)}%`;
  s.feed.unshift({ mes: ELEICAO_MES, k: 'm', txt });
  avisos.push(txt);
  if (u.venceu) { s.cp = clamp(s.cp + 10, 0, 99); GRUPOS.forEach((g) => (s.mood[g.id] += 3)); }
  else {
    // fim de governo: a base migra para quem venceu
    PARTIDOS.forEach((p) => { if (p.id !== s.partido) s.rel[p.id] = clamp(s.rel[p.id] - 12 * p.fis, 0, 100); });
    s.cp = clamp(s.cp - 10, 0, 99); s.lua = 0;
  }
  registraDecisao(s, 'eleicao', txt, { ...u });
  recalcula(s);
}
/** Fim do mandato: o resultado das urnas de outubro define o desfecho. */
export function eleicao(s0: EstadoJogo): EstadoJogo {
  const s = clone(s0);
  if (!s.urna) s.urna = apurar(s);
  const u = s.urna;
  s.fim = { tipo: u.venceu ? 'eleito' : 'derrotado', pct: u.turno2 ?? u.turno1, motivo: u.sucessor ? 'No segundo mandato seguido, você não podia concorrer (art. 14, §5º): quem disputou foi o candidato do seu campo.' : undefined };
  registraDecisao(s, 'fim', `Fim do mandato: ${u.venceu ? 'vitória' : 'derrota'} nas urnas`);
  return s;
}

export function prepararMes(s0: EstadoJogo): EstadoJogo { const s = clone(s0); sorteiaEvento(s); prepararDebateLegado(s); prepararContinuidade(s); return s; }

export function compromissoOk(s: EstadoJogo, id: CompromissoId): boolean {
  const e = s.econ;
  switch (id) {
    case 'fome': return s.op.ag.pobres >= 60;
    case 'inflacao': return e.ipca < 4;
    case 'emprego': return e.desemprego < 5.5;
    case 'divida': return e.dbgg < 90;
    case 'pib': return e.crescimento > 2.5;
    case 'juros': return e.selic < 10;
    case 'pecseg': return emVigor(s, 'pecseg');
    case 'desmat': return emVigor(s, 'desmat');
  }
}

/* ---------- imprensa ---------- */
function imprensa(s: EstadoJogo, a: Economia, copom: Economia['ultimoCopom'], m: number) {
  const e = s.econ;
  const F: string[] = [];
  if (copom) F.push(copom.para < copom.de ? `Copom corta a Selic para ${f(e.selic, 2)}%` : copom.para > copom.de ? `Copom sobe a Selic para ${f(e.selic, 2)}% e cita inflação` : `Copom mantém a Selic em ${f(e.selic, 2)}%`);
  if (e.ipca - a.ipca > 0.2) F.push(`Inflação acelera e chega a ${f(e.ipca)}% em 12 meses`); else if (a.ipca - e.ipca > 0.2) F.push(`Inflação desacelera para ${f(e.ipca)}%`);
  if (a.desemprego - e.desemprego > 0.12) F.push(`Desemprego cai para ${f(e.desemprego)}%`); else if (e.desemprego - a.desemprego > 0.12) F.push(`Desemprego sobe para ${f(e.desemprego)}%`);
  if (Math.abs(e.cambio - a.cambio) > 0.12) F.push(`Dólar fecha o mês a R$ ${f(e.cambio, 2)}`);
  if (e.dbgg - a.dbgg > 0.4) F.push(`Dívida bruta chega a ${f(e.dbgg)}% do PIB`);
  if (m % 3 === 2) F.push(`Pesquisa Instituto Opinar: governo tem ${Math.round(s.op.aprov)}% de aprovação (margem de ${f(s.op.margem)} pontos)`);
  if (!F.length) F.push(`PIB roda a ${f(e.crescimento)}% em 12 meses; arrecadação federal soma ${f(e.receita.ir + e.receita.contrib + e.receita.previd, 1)}% do PIB nos tributos principais`);
  F.slice(0, 2).forEach((t) => s.feed.unshift({ mes: m, k: 'm', txt: t }));
  comRng(s, (r) => {
    const vs = [...VOZES].sort(() => r.next() - 0.5).slice(0, 2);
    vs.forEach((v) => {
      const arr = s.op.ag[v.g as GrupoId] >= 50 ? v.bom : v.ruim;
      s.feed.unshift({ mes: m, k: 'p', autor: v.n, h: v.h, txt: r.pick(arr).replace('{selic}', f(e.selic, 2)).replace('{dolar}', f(e.cambio, 2)).replace('{ipca}', f(e.ipca)).replace('{desemp}', f(e.desemprego)) });
    });
  });
  s.feed = s.feed.slice(0, 90);
}

/* ---------- assessoria ---------- */
export function dicas(s: EstadoJogo): [('alerta' | 'bom' | ''), string][] {
  const D: [('alerta' | 'bom' | ''), string][] = [];
  const e = s.econ;
  if (s.ev && s.evRes == null) D.push(['alerta', 'Há uma decisão esperando resposta. Ela trava o fim do mês.']);
  if (s.autografos.length) D.push(['alerta', `${s.autografos.length === 1 ? 'Um projeto aguarda' : `${s.autografos.length} projetos aguardam`} sua sanção. Sem decisão até o fim do próximo mês, vale a sanção tácita.`]);
  if (s.indicacoes.length) D.push(['alerta', `Há indicação pendente para ${s.indicacoes.map((i) => (i.cargo === 'STF' ? 'o Supremo' : 'a PGR')).join(' e ')}. O Senado precisa aprovar o nome por maioria absoluta.`]);
  const tr = mpTrancando(s);
  if (tr) D.push(['alerta', `A MP "${M[tr.id].n}" passou de 45 dias e tranca a pauta da Câmara: projetos de lei ordinária só depois dela.`]);
  if (emRecesso(s.mes)) D.push(['', s.mes === 0 ? 'Janeiro é recesso e a nova legislatura só toma posse em 1º de fevereiro. Por ora, só decretos e medidas provisórias.' : 'Congresso em recesso. Para votar projetos, convoque uma sessão extraordinária (8 de capital político).']);
  const sobrestando = s.vetos.filter((v) => v.mes < s.mes).length;
  if (sobrestando) D.push(['', `${sobrestando} veto${sobrestando > 1 ? 's' : ''} com prazo vencido trancam a pauta das sessões do Congresso. Se não forem votados até dezembro, o Orçamento atrasa.`]);
  const pl = previsao(s, s.ideo, 'PL').camara;
  const pec = previsao(s, s.ideo, 'PEC').camara;
  if (pl.chance < 0.5) { const ind = bancadasDivididas(s, s.ideo, 'PL')[0]; D.push(['alerta', `Sem maioria segura nem para projeto de lei (~${Math.round(pl.mean)} votos sim previstos).${ind ? ` O ${ind.p.id} (${ind.p.cad} deputados) está dividido: emendas ali rendem mais.` : ''}`]); }
  else if (pec.chance < 0.5) D.push(['', `A base aprova projeto de lei, mas uma PEC (308 votos, dois turnos) ainda exige negociação: ~${Math.round(pec.mean)} votos hoje.`]);
  else D.push(['bom', `Base sólida, com ~${Math.round(pec.mean)} votos numa PEC. Boa hora para reformas.`]);
  if (e.ipca > s.pol.meta + 1.5) D.push(['alerta', `Inflação em ${f(e.ipca)}%, acima do teto da meta. Gastar mais agora vira preço; o Copom vai subir juros.`]);
  if (e.dbgg - e.dbgg12[0] > 3) D.push(['alerta', `A dívida bruta subiu ${f(e.dbgg - e.dbgg12[0])} pontos em 12 meses. O risco-país reage a essa trajetória.`]);
  if (primarioMeta(e) < e.metaPrimario - 0.25) D.push(['', `Primário de ${f(primarioMeta(e), 2)}% do PIB para fins de meta, contra ${f(e.metaPrimario, 2)}% da LDO. O TCU emite alertas bimestrais; contingenciar custeio ou investimento evita que pesem no parecer das contas.`]);
  const pior = [...GRUPOS].sort((a, b) => s.op.ag[a.id] - s.op.ag[b.id])[0];
  if (s.op.ag[pior.id] < 35) {
    const sug = Object.values(M).filter((m) => !s.usadas[m.id] && (m.ef.g?.[pior.id] ?? 0) >= 6).slice(0, 2).map((m) => m.n);
    D.push(['', `${pior.nome} em ${Math.round(s.op.ag[pior.id])}%.${sug.length ? ` Medidas que agradam esse grupo: ${sug.join('; ')}.` : ''}`]);
  }
  if (s.mes < 12) D.push(['bom', 'Primeiro ano: o Congresso ainda dá apoio extra a reformas (PEC e lei complementar). Depois de dezembro, fica mais difícil.']);
  { const fg = folgaFiscal(s); if (fg < 0.1) D.push(['alerta', fg < 0 ? `A despesa prevista já passou do limite de ${ano(s.mes)} em ${f(-fg, 2)}% do PIB: qualquer gasto novo estoura o arcabouço, e o próximo relatório bimestral vai bloquear custeio e obras.` : `Sobra só ${f(fg, 2)}% do PIB no limite de despesas de ${ano(s.mes)}. Gasto novo precisa vir com corte ou com mais receita no ano que vem.`]); }
  const ress = PARTIDOS.filter((p) => (s.magoa[p.id] ?? 0) > 10).map((p) => p.id);
  if (ress.length) D.push(['alerta', `Ressentidos com o governo: ${ress.join(', ')}. Mágoa reduz o apoio por meses.`]);
  if (s.rel[s.presCamara.p] < 45) D.push(['alerta', `O presidente da Câmara (${s.presCamara.p}) está distante: projetos podem ir para a gaveta. Emendas ao ${s.presCamara.p} ajudam.`]);
  if (s.mes >= ANO_ELEITORAL) D.push(['', 'Ano eleitoral: a lei proíbe criar ou ampliar programas que distribuem benefícios, e pronunciamentos ficam vedados a partir de julho.']);
  if (s.cp >= 45) D.push(['', `Você tem ${Math.round(s.cp)} de capital político parado. Use em emendas ou ministérios antes de uma votação difícil.`]);
  const falta = ELEICAO_MES - s.mes;
  if (falta <= 8 && falta > 0) D.push(['', `Eleição em ${falta} ${falta === 1 ? 'mês' : 'meses'}. O que pesa na urna é a economia dos últimos meses.${s.podeReeleger ? '' : ' Você não pode concorrer: o voto é no candidato do seu campo.'}`]);
  if (s.urna) D.push([s.urna.venceu ? 'bom' : 'alerta', s.urna.venceu ? 'Transição: seu campo venceu. Até dezembro, ainda dá para aprovar medidas com a força das urnas.' : 'Transição: a eleição foi perdida e a base começa a olhar para o próximo governo.']);
  s.comp.forEach((id) => { if (!compromissoOk(s, id) && falta <= 12 && falta > 0) { const c = COMPROMISSOS.find((x) => x.id === id)!; D.push(['alerta', `Compromisso em risco: ${inicialMinuscula(c.n)} (${inicialMinuscula(c.d)}).`]); } });
  return D.slice(0, 6);
}

/* ---------- nota final ---------- */
export function notaFinal(s: EstadoJogo) {
  const e = s.econ, st = s.st;
  const pibM = st.pibs.length ? st.pibs.reduce((a, b) => a + b, 0) / st.pibs.length : e.crescimento;
  const cumpridos = s.comp.filter((id) => compromissoOk(s, id));
  let nota = s.op.aprov * 6 + (pibM - 1) * 60 + (8 - e.desemprego) * 25 - Math.max(0, e.ipca - 4.5) * 40 - Math.max(0, e.dbgg - 88) * 6 + st.aprovadas * 10 + (s.mundo - 50) * 2 + cumpridos.length * 60 - (s.comp.length - cumpridos.length) * 30;
  if (s.fim?.tipo === 'eleito') nota += 150;
  if (s.fim?.tipo === 'impeachment') nota *= 0.4;
  nota = Math.max(0, Math.round(nota));
  const letra = nota >= 1000 ? 'S' : nota >= 780 ? 'A' : nota >= 560 ? 'B' : nota >= 340 ? 'C' : 'D';
  const C: [string, '' | 'ouro' | 'mau'][] = [];
  if (s.op.ag.pobres >= 65) C.push(['Fora do mapa da fome', '']);
  if (pibM >= 3) C.push(['Espetáculo do crescimento', '']);
  if (e.dbgg < e.dbgg12[0]) C.push(['Choque de gestão', '']);
  if (st.sobreviveu) C.push(['Não vai ter golpe', 'ouro']);
  if (cumpridos.length === 3) C.push(['Palavra cumprida', 'ouro']);
  if (st.aprovadas >= 20) C.push(['Não durmo desde a posse', '']);
  if (s.mundo >= 75) C.push(['O cara', 'ouro']);
  if (st.emendas >= 10) C.push(['Amigo do Centrão', 'mau']);
  if (st.piorIpca >= 8) C.push(['O fiscal do Sarney voltou', 'mau']);
  if (st.ministros >= 6) C.push(['Porteira fechada', 'mau']);
  if (e.desemprego >= 10) C.push(['Fila do INSS', 'mau']);
  if (!s.pol.bcAutonomo) C.push(['Copom é aqui', 'mau']);
  if (!C.length) C.push(['Passou em branco', 'mau']);
  return { nota, letra, carimbos: C, pibM, cumpridos: cumpridos.length };
}

/* ---------- migração de mandatos salvos ---------- */
export function migrar(s: EstadoJogo): EstadoJogo | null {
  registrarPropostas(s);
  if (s.v === VERSAO_ESTADO) return s;
  // a versão 6 trocou os partidos fictícios pelo Congresso eleito em 2026: mandatos antigos não são compatíveis
  if (s.v < 6) return null;
  if (s.v === 4) return migrar4(s);
  if (s.v !== 3) return null;
  const n = clone(s) as EstadoJogo;
  const zeros = () => Object.fromEntries(GRUPOS.map((g) => [g.id, 0])) as Record<GrupoId, number>;
  n.moodNeg = zeros(); n.saturacao = zeros(); n.despesaNovaAno = 0; n.furouTeto = null; n.pautaLiberada = null;
  n.magoa = Object.fromEntries(PARTIDOS.map((p) => [p.id, 0])); n.fatura = Object.fromEntries(PARTIDOS.map((p) => [p.id, 0]));
  const pc = PARTIDOS.filter((p) => p.fis >= 0.85 && p.id !== n.partido).sort((a, b) => b.cad - a.cad)[0];
  const d = parlamento(n).dep.filter((x) => x.p === pc.id)[0];
  n.presCamara = { nome: d.nome, p: pc.id, uf: d.uf };
  n.avatar = { variacao: 0, fem: false };
  n.v = 4;
  return migrar4(n);
}
/** Versão 5: processo legislativo completo e órgãos de controle. */
function migrar4(s: EstadoJogo): EstadoJogo {
  const n = clone(s);
  const seed = n.seedParlamento ^ 0x1234;
  Object.assign(n, {
    urgente: null, convocado: null, bloq: {}, autografos: [], vetos: [], leis: [], pdlTentado: [], contestaveis: [], seq: 0,
    stf: geraSTF(seed), acoes: [], contestados: [], pgr: pgrInicial(seed), indicacoes: [],
    tcu: { pareceres: [], alertas: {}, ignorados: {} }, orc: { metas: { 0: 0.5, 1: 1.0, 2: 1.0, 3: 1.0 }, duodecimo: false, gatilho: null },
    tetoFurado: n.furouTeto != null ? [n.furouTeto] : [], congelou: [], emendaPix: [], crimes: [], escandalos: 0, denuncia: null,
  });
  n.presSenado = presidenteSenado(n, null);
  n.mps = (n.mps as unknown as { id: string; vota: number }[]).map((x) => ({ id: x.id, ed: x.vota - 4, vota: x.vota, tranca: x.vota - 2 }));
  n.stf.forEach((m) => { if (m.aposenta != null && m.aposenta <= n.mes) { m.aposenta = null; } });
  if (n.pgr.ate < n.mes) n.pgr.ate = n.mes + 24 - ((n.mes - 11) % 24);
  n.v = VERSAO_ESTADO;
  return n;
}

/* ---------- projeções (sem ruído) ---------- */
/** Projeta a economia N meses à frente, aplicando os efeitos já agendados. */
export function projetarEstado(s0: EstadoJogo, meses = 12): Economia[] {
  const s = clone(s0);
  const rng = new RngNeutro();
  const out: Economia[] = [];
  for (let i = 0; i < meses; i++) {
    s.mes += 1;
    const vencem = s.pend.filter((p) => p.mes <= s.mes);
    s.pend = s.pend.filter((p) => p.mes > s.mes);
    for (const p of vencem) aplicarPendencia(s,p);
    const res = passoEconomia(s.econ, s.pol, rng);
    s.econ = res.economia;
    s.pol.vendaReservas = 0;
    if (res.copom) s.pol.pedidoSelic = null;
    out.push(s.econ);
  }
  return out;
}

export interface Previa { meses: number; ipca: number; pib: number; desemprego: number; dbgg: number; primario: number; selic: number }
/** Diferença entre o futuro com e sem a mudança, em 6 e 12 meses. */
export function comparar(s: EstadoJogo, mudar: (c: EstadoJogo) => void): Previa[] {
  const base = projetarEstado(s, 12);
  const c = clone(s);
  mudar(c);
  const alt = projetarEstado(c, 12);
  return [5, 11].map((i) => ({
    meses: i + 1,
    ipca: alt[i].ipca - base[i].ipca,
    pib: alt[i].crescimento - base[i].crescimento,
    desemprego: alt[i].desemprego - base[i].desemprego,
    dbgg: alt[i].dbgg - base[i].dbgg,
    primario: alt[i].primario - base[i].primario,
    selic: alt[i].selic - base[i].selic,
  }));
}
export const previaMedida = (s: EstadoJogo, id: string) => comparar(s, (c) => aplicarEfeito(c, M[id].ef, id));

export { RECEITAS, DESPESAS, ano };
