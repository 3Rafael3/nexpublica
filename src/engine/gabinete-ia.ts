/** Contrato da assessoria generativa. A IA propõe; somente o motor altera a partida. */
import { DESPESAS, RECEITAS, type DespesaId, type ReceitaId } from './economia';
import { M, PASTAS, type Instrumento } from './dados';
import { SIGLAS_UF } from './eleicao';
import { criarPropria, type EstadoJogo } from './jogo';
import { despachar, type AcaoGestao } from './gestao';
import type { ConfigPropria } from './propria';

export const MODELO_GABINETE = 'gpt-6-astra';
export type PastaIA = typeof PASTAS[number]['id'] | 'agu';
export interface ComponenteIA {
  titulo: string; instrumento: Instrumento; justificativaRito: string;
  natureza: 'administrativa' | 'politica_publica' | 'tributaria' | 'constitucional';
  exigeComplementar: boolean; urgente: boolean;
  gastos: { rubrica: DespesaId; delta: number }[];
  tributos: { rubrica: ReceitaId; delta: number }[];
  uf: string | null; revoga: string | null;
  etapas: string[]; efeitosNaoModelados: string[];
}
export interface AnaliseGabinete {
  titulo: string; resumo: string;
  viabilidade: 'viavel' | 'parcial' | 'inviavel' | 'esclarecer';
  justificativa: string; premissas: string[]; riscos: string[]; perguntas: string[];
  componentes: ComponenteIA[];
  pareceres: { pasta: PastaIA; posicao: 'favoravel' | 'ressalvas' | 'contrario'; analise: string; condicao: string }[];
}
export interface ConsultaGabinete {
  anteriorId?: string;
  id: string; mes: number; pedido: string; modelo: string; analise: AnaliseGabinete;
  /** Identidade do contexto analisado; qualquer decisão posterior exige nova leitura. */
  contexto: string;
  titulares?: {pasta: string; nome: string; partido: string; fem?: boolean}[];
  encaminhados: { indice: number; medida: string }[];
  arquivada?: boolean;
}

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown, max = 1600): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;
const listaTexto = (v: unknown, max = 10): v is string[] => Array.isArray(v) && v.length <= max && v.every(x => texto(x, 1200));
const instrumentos = ['Decreto', 'MP', 'PL', 'PLP', 'PEC'];

/** Também valida respostas recuperadas do banco. Nunca executa código ou aceita efeitos livres do modelo. */
export function validarAnalise(v: unknown): AnaliseGabinete {
  if (!obj(v) || !texto(v.titulo, 90) || !texto(v.resumo) || !texto(v.justificativa)
    || !['viavel', 'parcial', 'inviavel', 'esclarecer'].includes(String(v.viabilidade))
    || !listaTexto(v.premissas) || !listaTexto(v.riscos) || !listaTexto(v.perguntas, 5)
    || !Array.isArray(v.componentes) || v.componentes.length > 4
    || !Array.isArray(v.pareceres) || v.pareceres.length !== PASTAS.length + 1) throw Error('O gabinete devolveu uma análise incompleta. Peça uma nova análise.');
  const pastas = new Set<string>();
  for (const p of v.pareceres) {
    if (!obj(p) || ![...PASTAS.map(x => x.id), 'agu'].includes(String(p.pasta)) || pastas.has(String(p.pasta))
      || !['favoravel', 'ressalvas', 'contrario'].includes(String(p.posicao)) || !texto(p.analise, 900) || !texto(p.condicao, 600)) throw Error('Parecer ministerial inválido.');
    pastas.add(String(p.pasta));
  }
  for (const c of v.componentes) {
    if (!obj(c) || !texto(c.titulo, 90) || !instrumentos.includes(String(c.instrumento)) || !texto(c.justificativaRito)
      || !['administrativa', 'politica_publica', 'tributaria', 'constitucional'].includes(String(c.natureza))
      || typeof c.exigeComplementar !== 'boolean' || typeof c.urgente !== 'boolean'
      || !listaTexto(c.etapas, 9) || !listaTexto(c.efeitosNaoModelados)
      || !(c.uf === null || SIGLAS_UF.includes(c.uf as typeof SIGLAS_UF[number]))
      || !(c.revoga === null || texto(c.revoga, 120))) throw Error('Minuta inválida.');
    for (const [chave, rubricas, minimo, maximo] of [['gastos', DESPESAS, -1, 2], ['tributos', RECEITAS, -30, 30]] as const) {
      const itens = c[chave];
      if (!Array.isArray(itens) || itens.length > rubricas.length) throw Error('Rubricas inválidas.');
      const vistas = new Set<string>();
      for (const item of itens) {
        if (!obj(item) || !(rubricas as readonly unknown[]).includes(item.rubrica) || vistas.has(String(item.rubrica))
          || typeof item.delta !== 'number' || !Number.isFinite(item.delta) || item.delta < minimo || item.delta > maximo) throw Error('Valor fora dos limites da simulação.');
        vistas.add(String(item.rubrica));
      }
    }
    if ((c.gastos as {delta: number}[]).reduce((a, g) => a + Math.max(0, g.delta), 0) > 3) throw Error('Divida o programa em etapas menores.');
    if (c.revoga && ((c.gastos as unknown[]).length || (c.tributos as unknown[]).length)) throw Error('Revogação deve ser uma minuta separada.');
  }
  return structuredClone(v) as unknown as AnaliseGabinete;
}

/** Sem relógio ou sorteio: resiste a alterações de gabinete, orçamento e legislação durante a consulta. */
export function contextoGabinete(s: EstadoJogo): string {
  const { gabineteIA: _historico, capituloIA:_capitulo, memoriaNarrativa:_memoria, log: _log, feed: _feed, lido: _lido, ...contexto } = s;
  const str = JSON.stringify(contexto);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

/** A classificação da IA é revisada por restrições determinísticas do motor. */
export function configDaMinuta(c: ComponenteIA, s: EstadoJogo): ConfigPropria {
  let tipo = c.instrumento;
  const gastoNovo = c.gastos.some(g => g.delta > 0);
  const tributoDeLei = c.tributos.some(t => !['ipi', 'iof', 'importacao'].includes(t.rubrica) && t.delta !== 0);
  if (c.natureza === 'constitucional') tipo = 'PEC';
  else if (c.exigeComplementar || c.tributos.some(t => t.rubrica === 'outras' && t.delta > 0)) tipo = 'PLP';
  else if (tipo === 'MP' && !c.urgente) tipo = 'PL';
  if (tipo === 'Decreto' && (gastoNovo || tributoDeLei)) tipo = 'PL';
  if (c.revoga) {
    const m = M[c.revoga];
    if (!m || !s.vig.some(v => v.id === c.revoga)) throw Error('A norma a revogar não está vigente.');
    if (!['Decreto', 'PL', 'PLP'].includes(m.tipo)) throw Error('Esta norma exige procedimento específico de revisão.');
    tipo = m.tipo === 'PLP' ? 'PLP' : m.tipo === 'Decreto' ? 'Decreto' : 'PL';
  }
  return {
    titulo: c.titulo, tipo, revoga: c.revoga ?? undefined, ufAlvo: c.uf ?? undefined,
    gastos: Object.fromEntries(c.gastos.map(g => [g.rubrica, g.delta])),
    tributos: Object.fromEntries(c.tributos.map(t => [t.rubrica, t.delta])),
  };
}

/** Registrar um parecer ou arquivá-lo não consome agenda nem altera aprovação/economia. */
export function guardarConsulta(s0: EstadoJogo, consulta: ConsultaGabinete): EstadoJogo {
  validarAnalise(consulta.analise);
  if(s0.gabineteIA?.some(c=>c.id===consulta.id))return s0;
  const s = structuredClone(s0);
  s.gabineteIA = [structuredClone(consulta), ...(s.gabineteIA ?? []).filter(c => c.id !== consulta.id)].slice(0, 8);
  // O restante do histórico continua recuperável no banco sem inflar o limite de tamanho dos saves.
  while(s.gabineteIA.length>1 && JSON.stringify(s.gabineteIA).length>260000)s.gabineteIA.pop();
  return s;
}
export function arquivarConsulta(s0: EstadoJogo, id: string): EstadoJogo {
  const s = structuredClone(s0), c = s.gabineteIA?.find(x => x.id === id);
  if (c) c.arquivada = true;
  return s;
}

/** Uma minuta por confirmação; o pacote nunca passa por cima da agenda ou do Congresso. */
export function encaminharMinuta(s0: EstadoJogo, consultaId: string, indice: number): AcaoGestao {
  const consulta = s0.gabineteIA?.find(c => c.id === consultaId);
  if (!consulta || consulta.arquivada) return {s: s0, erro: 'Consulta indisponível.'};
  if (s0.fim) return {s: s0, erro: 'O mandato está encerrado.'};
  if (consulta.encaminhados.some(e => e.indice === indice)) return {s: s0, erro: 'Esta minuta já foi encaminhada.'};
  if (!['viavel', 'parcial'].includes(consulta.analise.viabilidade)) return {s: s0, erro: 'Esclareça ou reformule a proposta antes de encaminhar.'};
  if (consulta.contexto !== contextoGabinete(s0)) return {s: s0, erro: 'O mandato mudou desde a análise. Atualize os pareceres antes de decidir.'};
  const c = consulta.analise.componentes[indice];
  if (!c) return {s: s0, erro: 'Minuta não encontrada.'};
  try {
    const cfg = configDaMinuta(c, s0);
    if (!c.revoga && !c.gastos.some(g => g.delta !== 0) && !c.tributos.some(t => t.delta !== 0)) return {s: s0, erro: 'Esta ideia ainda não tem efeitos implementados no motor. Use a discussão para definir uma medida executável.'};
    const criada = criarPropria(s0, cfg);
    // Revogações usam o mesmo cálculo de reversão e de pendências do laboratório econômico.
    const r = despachar(criada.s, criada.id);
    if (r.erro) return {s: s0, erro: r.erro};
    const salva = r.s.gabineteIA!.find(x => x.id === consultaId)!;
    salva.encaminhados.push({indice, medida: criada.id});
    salva.contexto = contextoGabinete(r.s);
    r.s.log.push({mes: r.s.mes, tipo: 'gabinete_ia', descricao: `Decisão presidencial após pareceres: ${c.titulo} (${cfg.tipo}).`});
    return r;
  } catch (e) { return {s: s0, erro: e instanceof Error ? e.message : 'Não foi possível encaminhar.'}; }
}

/** Encadeamento observado, limitado aos registros ainda presentes no save. */
export function fioDaConversa(consultas:ConsultaGabinete[],atual:ConsultaGabinete){
 const fio:ConsultaGabinete[]=[],vistos=new Set<string>();let c:ConsultaGabinete|undefined=atual;
 while(c&&!vistos.has(c.id)&&fio.length<8){vistos.add(c.id);fio.unshift(c);c=c.anteriorId?consultas.find(x=>x.id===c!.anteriorId):undefined;}
 return fio;
}
