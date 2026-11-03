/**
 * Propostas do próprio jogador: qualquer medida, desde que passe pelo rito certo.
 *
 * O jogador escolhe o instrumento, uma mudança de gasto, uma mudança de tributo e o público que quer atingir. O motor
 * traduz isso em efeitos (economia, grupos, risco fiscal), estima a posição ideológica e aplica as regras de cada
 * instrumento para calcular o risco no STF:
 * - Decreto não cria despesa nem tributo; só mexe em IPI, IOF e imposto de importação (art. 153, §1º) e organiza a
 *   administração (art. 84, VI).
 * - Imposto novo, fora dos previstos na Constituição, exige lei complementar (art. 154, I).
 * - Medida provisória precisa de relevância e urgência (art. 62).
 * - Em ano de eleição, a lei veda ampliar programas que distribuem benefícios (Lei 9.504/1997, art. 73, §10).
 */
import { perfilTerritorial } from './territorio';
import type { Efeito, GrupoId, Instrumento, Medida } from './dados';
import type { DespesaId, ReceitaId } from './economia';
import { resumoFinanciamento, type Financiamento } from './financiamento';
import type { Juridico } from './processo';

export interface ConfigPropria {
  /** Variações percentuais relativas à base atual, não alíquotas nominais. */
  tributos?: Partial<Record<ReceitaId, number>>;
  ufAlvo?: string;
  financiamento?: Financiamento;
  gastos?: Partial<Record<DespesaId,number>>;
  desenvolvimento?: boolean;
  revoga?: string;
  titulo: string;
  tipo: Instrumento;
  /** mudança de gasto em uma rubrica, em % do PIB por ano (negativa corta) */
  gasto?: { k: DespesaId; delta: number } | null;
  /** mudança de alíquota de um tributo, em % (negativa reduz) */
  tributo?: { k: ReceitaId; delta: number } | null;
  /** grupo social que a proposta quer beneficiar */
  publico?: GrupoId | null;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Quem sente cada rubrica de gasto e de que lado do espectro ela costuma estar (negativo é esquerda). */
const GASTO: Record<DespesaId, { g: Partial<Record<GrupoId, number>>; ideo: number }> = {
  previdencia: { g: { pobres: 2, trab: 2, media: 1 }, ideo: -0.6 },
  pessoal: { g: { serv: 6 }, ideo: -0.5 },
  saude: { g: { pobres: 3, media: 2 }, ideo: -0.6 },
  educacao: { g: { jovens: 4, media: 2 }, ideo: -0.6 },
  bolsa: { g: { pobres: 6 }, ideo: -1.0 },
  assistencia: { g: { pobres: 5 }, ideo: -0.8 },
  investimento: { g: { trab: 3, empres: 3, agro: 1 }, ideo: -0.2 },
  outras: { g: { serv: 3 }, ideo: -0.3 },
};
/** Quem paga cada tributo. */
const TRIBUTO: Record<ReceitaId, { g: Partial<Record<GrupoId, number>>; indireto: boolean }> = {
  ir: { g: { media: 4, empres: 3, serv: 2 }, indireto: false },
  contrib: { g: { empres: 4, media: 2, pobres: 1 }, indireto: true },
  previd: { g: { empres: 4, trab: 2 }, indireto: false },
  ipi: { g: { empres: 4, media: 1 }, indireto: true },
  iof: { g: { media: 3, empres: 3 }, indireto: false },
  importacao: { g: { empres: 3, agro: 2, media: 1 }, indireto: true },
  outras: { g: { empres: 4, agro: 2 }, indireto: false },
};
const DECRETO_PODE: ReceitaId[] = ['ipi', 'iof', 'importacao'];
const DISTRIBUI: DespesaId[] = ['bolsa', 'assistencia'];

export interface Proposta { medida: Medida & { distribui?: boolean; revoga?:string; ufAlvo?:string; financiamento?:Financiamento; desenvolvimento?:boolean }; juridico: Juridico; avisos: string[] }

/** Traduz a proposta em medida do catálogo, com efeitos, ideologia e risco jurídico. */
export function montarPropria(cfg: ConfigPropria, id: string): Proposta {
  const ef: Efeito = { g: {} };
  const g = ef.g as Partial<Record<GrupoId | 'todos', number>>;
  const soma = (k: GrupoId, v: number) => { g[k] = Math.round(((g[k] ?? 0) + v) * 10) / 10; };
  const avisos: string[] = [];
  let ideo = 0;
  let risco = 0.08;
  let motivo = 'Sem controvérsia constitucional relevante.';
  let pdl = false;

  if (cfg.gasto && Math.abs(cfg.gasto.delta) > 1e-9) {
    const { k, delta } = cfg.gasto;
    const info = GASTO[k];
    ef.despesa = { [k]: Math.round(delta * 100) / 100 };
    for (const [gr, w] of Object.entries(info.g)) soma(gr as GrupoId, (w ?? 0) * (delta / 0.1) * 0.6);
    ideo += info.ideo * Math.sign(delta) * Math.min(1.5, Math.abs(delta) / 0.15);
    ef.demanda = Math.round(delta * 0.6 * 100) / 100;
    if (delta > 0) ef.risco = Math.round(delta * 30);
    if (delta < 0) { ef.risco = Math.round(delta * 20); avisos.push('Corte de gasto alivia o limite do arcabouço e o risco-país, mas quem perde reage.'); }
  }
  if (cfg.tributo && Math.abs(cfg.tributo.delta) > 1e-9) {
    const { k, delta } = cfg.tributo;
    const info = TRIBUTO[k];
    ef.aliquota = { [k]: Math.round((1 + delta / 100) * 1000) / 1000 };
    // quem paga perde quando o tributo sobe e ganha quando cai
    for (const [gr, w] of Object.entries(info.g)) soma(gr as GrupoId, -(w ?? 0) * (delta / 10) * 0.8);
    ideo += -Math.sign(delta) * Math.min(1.2, Math.abs(delta) / 12);
    if (info.indireto) ef.oferta = Math.round((delta / 100) * 0.8 * 100) / 100;
    ef.risco = Math.round((ef.risco ?? 0) - delta * 0.6);
  }
  if(cfg.tributos) for(const [chave,delta] of Object.entries(cfg.tributos)) {
    if(!(chave in TRIBUTO)||!Number.isFinite(delta)||!delta)continue;
    const k=chave as ReceitaId;
    const parte=montarPropria({titulo:cfg.titulo,tipo:cfg.tipo,tributo:{k,delta}},id+'-tributo');
    ef.aliquota={...ef.aliquota,[k]:(ef.aliquota?.[k]??1)*(parte.medida.ef.aliquota?.[k]??1)};
    ef.oferta=(ef.oferta??0)+(parte.medida.ef.oferta??0);
    ef.risco=(ef.risco??0)+(parte.medida.ef.risco??0);
    ideo+=parte.medida.ideo;
    for(const [gr,v]of Object.entries(parte.medida.ef.g??{}))soma(gr as GrupoId,v??0);
  }
  if (cfg.publico) soma(cfg.publico, 3);

  if(cfg.gastos) for(const [k,valor] of Object.entries(cfg.gastos)) {
    if(!(k in GASTO)||!Number.isFinite(valor))continue;
    const delta=clamp(valor!,-1,2);
    const parte=montarPropria({titulo:cfg.titulo,tipo:cfg.tipo,gasto:{k:k as DespesaId,delta}},id+'-parte');
    ef.despesa={...ef.despesa,[k]:((ef.despesa?.[k as DespesaId])??0)+delta};
    ef.demanda=(ef.demanda??0)+(parte.medida.ef.demanda??0);
    ef.risco=(ef.risco??0)+(parte.medida.ef.risco??0);
    for(const [gr,v]of Object.entries(parte.medida.ef.g??{}))soma(gr as GrupoId,clamp(v??0,-6,6));
  }
  if(cfg.financiamento && cfg.desenvolvimento) {
    const custo=Object.values(ef.despesa??{}).reduce((a,v)=>a+Math.max(0,v??0),0);
    if(cfg.financiamento.modo==='misto') {
      const plano=resumoFinanciamento(custo,cfg.financiamento);
      for(const [chave,valor] of Object.entries(plano.cortes))if(valor>0){
        const k=chave as DespesaId;
        const parte=montarPropria({titulo:cfg.titulo,tipo:cfg.tipo,gasto:{k,delta:-valor}},id+'-corte');
        ef.despesa={...ef.despesa,[k]:(ef.despesa?.[k]??0)-valor};
        ef.demanda=(ef.demanda??0)+(parte.medida.ef.demanda??0);ef.risco=(ef.risco??0)+(parte.medida.ef.risco??0);
        for(const [gr,v] of Object.entries(parte.medida.ef.g??{}))soma(gr as GrupoId,clamp(v??0,-12,0));
      }
      for(const [chave,valor] of Object.entries(plano.tributos)) {
        const k=chave as ReceitaId,alta=valor+plano.beneficios[k];if(alta<=0)continue;
        const parte=montarPropria({titulo:cfg.titulo,tipo:cfg.tipo,tributo:{k,delta:alta}},id+'-receita');
        ef.aliquota={...ef.aliquota,[k]:(ef.aliquota?.[k]??1)*(1+alta/100)};
        ef.oferta=(ef.oferta??0)+(parte.medida.ef.oferta??0);ef.risco=(ef.risco??0)+(parte.medida.ef.risco??0);
        for(const [gr,v] of Object.entries(parte.medida.ef.g??{}))soma(gr as GrupoId,clamp(v??0,-12,0));
      }
      avisos.push('Cobertura mista estimada: tributos e recuperação de base não garantem arrecadação. Rever benefícios desagrada os setores atingidos; “outras” agrega receitas não tributárias e não admite recuperação genérica de benefícios.');
      if(plano.saldo>0)avisos.push('A parcela sem cobertura amplia déficit e dívida conforme a economia da partida; não há receita automática.');
    }
    if(cfg.financiamento.modo==='corte') {
      ef.despesa={...ef.despesa,outras:(ef.despesa?.outras??0)-custo};
      ef.demanda=(ef.demanda??0)-custo*.6;ef.risco=(ef.risco??0)-custo*20;soma('serv',-Math.min(12,custo*18));
      avisos.push('Financiamento por redução de custeio: desagrada serviços e servidores; não garante eficiência sem perdas.');
    }
    if(cfg.financiamento.modo==='receita') {
      const base=cfg.financiamento.baseReceita;
      if(base&&Number.isFinite(base)&&base>0){ef.aliquota={...ef.aliquota,ir:1+custo/base};ef.risco=(ef.risco??0)-custo*10;soma('media',-Math.min(12,custo*10));soma('empres',-Math.min(12,custo*8));}
      avisos.push('Cobertura estática por IR: depende da arrecadação e da anterioridade. O gasto pode começar antes da receita; dívida e inflação continuam reagindo.');
    }
    if(cfg.financiamento.modo==='divida')avisos.push('Sem compensação: o déficit e os juros são absorvidos pela dinâmica da dívida, sem criar receita fictícia.');
  }
  if(cfg.desenvolvimento) {
    const investimento=Math.max(0,ef.despesa?.investimento??0),educacao=Math.max(0,ef.despesa?.educacao??0);
    const absorcao=cfg.ufAlvo?perfilTerritorial(cfg.ufAlvo).capacidade/100:1;
    ef.depois={meses:12,rotulo:'Maturação estimada do programa de desenvolvimento',potencial:Math.min(.25,investimento*.12+educacao*.08)*absorcao};
    avisos.push('Programa fictício: metas de desenvolvimento não garantem convergência à renda de países ricos. Despesas exigem autorização orçamentária, capacidade de execução e espaço fiscal; ganhos de produtividade são estimados e defasados.');
  }
  // regras de cada instrumento
  const criaGasto = Object.values(ef.despesa??{}).some(v=>(v??0)>0);
  const tributoFora = Object.entries(ef.aliquota??{}).some(([k,v])=>Math.abs((v??1)-1)>1e-9&&!DECRETO_PODE.includes(k as ReceitaId));
  if (cfg.tipo === 'Decreto' && (criaGasto || tributoFora)) {
    risco = 0.75; pdl = true;
    motivo = 'Decreto não cria despesa nem mexe nesse tributo: é matéria de lei (arts. 84, VI, e 150, I). O STF suspende e o Congresso pode sustar.';
    avisos.push('Por decreto, essa proposta quase certamente cai no STF ou no Congresso. Use projeto de lei.');
  } else if ((ef.aliquota?.outras??1)>1 && cfg.tipo !== 'PLP' && cfg.tipo !== 'PEC') {
    risco = 0.45;
    motivo = 'Imposto novo, fora dos previstos na Constituição, exige lei complementar (art. 154, I).';
    avisos.push('Para criar imposto novo, o instrumento certo é o projeto de lei complementar.');
  } else if (cfg.tipo === 'MP') {
    risco = 0.15;
    motivo = 'Medida provisória precisa de relevância e urgência (art. 62); a oposição costuma questionar.';
  } else if (cfg.tipo === 'PEC') {
    risco = 0.05;
    motivo = 'Emenda constitucional só cai no STF se ferir cláusula pétrea (art. 60, §4º).';
  }
  const distribui = DISTRIBUI.some(k=>(ef.despesa?.[k]??0)>0);
  if (distribui) avisos.push('Em 2030, ano de eleição, ampliar programa que distribui benefício é vedado (Lei 9.504/1997, art. 73, §10).');

  const titulo = cfg.titulo.trim().slice(0, 90) || 'Proposta do governo';
  const partes: string[] = [];
  if (ef.despesa) for(const [k,v] of Object.entries(ef.despesa)) if(v) partes.push(`${v > 0 ? 'mais' : 'menos'} ${Math.abs(v).toLocaleString('pt-BR')}% do PIB por ano em ${k}`);
  if (ef.aliquota) for(const [k,v] of Object.entries(ef.aliquota))if(Math.abs((v??1)-1)>1e-9)partes.push(`${(v ?? 1) > 1 ? 'alta' : 'corte'} de ${Math.round(Math.abs((v ?? 1) - 1) * 100)}% em ${k}`);
  if(cfg.desenvolvimento && cfg.financiamento?.modo==='misto') {
    const plano=resumoFinanciamento(0,cfg.financiamento);
    if(plano.inicio<1){
      const restante=Object.fromEntries(Object.entries(ef.despesa??{}).map(([k,v])=>[k,(v??0)*(1-plano.inicio)]));
      ef.despesa=Object.fromEntries(Object.entries(ef.despesa??{}).map(([k,v])=>[k,(v??0)*plano.inicio]));
      const demanda=ef.demanda??0;ef.demanda=demanda*plano.inicio;
      ef.depois={...ef.depois,meses:plano.meses,rotulo:'Segundo estágio do programa e maturação de oferta',despesa:restante,demanda:demanda*(1-plano.inicio)};
      avisos.push(`Implantação em dois estágios: ${plano.inicio*100}% da despesa líquida agora e restante após ${plano.meses} meses de vigência. Tributos seguem os próprios prazos, e custos de manutenção são anuais.`);
    }
  }
  const medida: Medida & { distribui?: boolean; revoga?:string; ufAlvo?:string; financiamento?:Financiamento; desenvolvimento?:boolean } = {
    id, a: 'Propostas próprias', n: titulo, tipo: cfg.tipo, ideo: Math.round(clamp(ideo, -1.8, 1.8) * 10) / 10,
    d: partes.length ? `Proposta do governo: ${partes.join(' e ')}.` : 'Proposta do governo, sem efeito fiscal direto.',
    base: motivo, ef, distribui, ...(cfg.revoga?{revoga:cfg.revoga}:{}), ...(cfg.ufAlvo?{ufAlvo:cfg.ufAlvo}:{}),...(cfg.financiamento?{financiamento:structuredClone(cfg.financiamento)}:{}),...(cfg.desenvolvimento?{desenvolvimento:true}:{}),
  };
  return { medida, juridico: { risco, motivo, pdl }, avisos };
}
