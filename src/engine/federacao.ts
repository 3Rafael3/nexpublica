import { respostaTerritorial } from './territorio';
import base from '../../docs/dados/governadores-2026.json';
import { GRUPOS, P } from './dados';
import { ESQ2026_NACIONAL, SIGLAS_UF, UF_DADOS, ladoDoGoverno, type Regiao } from './eleicao';
import type { EstadoJogo } from './jogo';
import { clamp } from './rng';
import { NOME_FATOR, FATORES } from './opiniao';
import type { EstadoFederativo } from './gestao-tipos';

export const GOVERNADORES = base.governadores;
export const GOVERNADOR_UF = Object.fromEntries(GOVERNADORES.map(g => [g.uf, g]));
export const TEMAS_FEDERATIVOS = { saude: 'Saúde', emprego: 'Emprego e qualificação', infraestrutura: 'Infraestrutura' } as const;
// Parâmetros de simulação, não estatísticas demográficas ou pesquisas estaduais.
const PERFIL: Record<Regiao, Partial<Record<(typeof GRUPOS)[number]['id'], number>>> = {
  Norte: { pobres:.3,trab:.2,evang:.2,agro:.15,jovens:.15 },
  Nordeste: { pobres:.35,trab:.25,media:.1,evang:.15,jovens:.15 },
  'Centro-Oeste': { agro:.3,empres:.2,media:.2,trab:.15,evang:.15 },
  Sudeste: { media:.3,trab:.25,empres:.15,jovens:.15,evang:.15 },
  Sul: { media:.25,trab:.2,agro:.2,evang:.2,empres:.15 },
};
const total = SIGLAS_UF.reduce((a, uf) => a + UF_DADOS[uf].eleitores, 0);
export const pesoUF = (uf: string) => (UF_DADOS[uf]?.eleitores ?? 0) / total;
export const partidoCongresso = (p: string) => p === 'PP' || p === 'União' ? 'União-PP' : p;
export function estadoFederativo(s: EstadoJogo, uf: string): EstadoFederativo {
  const g = GOVERNADOR_UF[uf];
  return s.gestao?.estados[uf] ?? { relacao: clamp(60 - Math.abs((P[partidoCongresso(g?.partido)]?.ideo ?? 0) - s.ideo) * 12, 25, 75), acordos: [] };
}
export function efeitoLocal(s: EstadoJogo, uf: string) {
  const e = estadoFederativo(s, uf);
  const dialogo = e.ultimaConversa == null ? 0 : Math.max(0, .6 - (s.mes - e.ultimaConversa) * .2);
  const entregas = e.acordos.reduce((a, c) => a + (c.concluido != null ? Math.max(0, 1.8 - (s.mes - c.concluido) * .15) : s.mes > c.prazo ? -2 : 0), 0);
  return { dialogo, entregas, total: clamp(dialogo + entregas + respostaTerritorial(s,uf), -6, 6) };
}
export const impactoFederativo = (s: EstadoJogo) => SIGLAS_UF.reduce((a, uf) => a + efeitoLocal(s, uf).total * pesoUF(uf), 0);
export function identidadePolitica(s: Pick<EstadoJogo,'nome'|'partido'>) {
  const lula = /lula/i.test(s.nome) || s.partido === 'PT';
  const flavio = /fl[áa]vio.*bolsonaro/i.test(s.nome) || s.partido === 'PL';
  return { governo: lula ? '#E34B51' : flavio ? '#397CEB' : P[s.partido]?.cor ?? '#D6AD48', oposicao: lula ? '#397CEB' : '#E34B51', nome: `${s.nome} · ${s.partido}` };
}

/** Explica o nível atual. A calibração garante a média nacional ponderada sem confundir aprovação e voto. */
export function aprovacaoEstadual(s: EstadoJogo) {
  const bruto = Object.fromEntries(SIGLAS_UF.map(uf => {
    const perfil = PERFIL[UF_DADOS[uf].regiao];
    const social = Object.entries(perfil).reduce((a,[g,p]) => a + (s.op.ag[g as keyof typeof s.op.ag] - (s.op.aprov - impactoFederativo(s))) * (p ?? 0), 0) * .35;
    const historico = (UF_DADOS[uf].esq2026 - ESQ2026_NACIONAL) * ladoDoGoverno(s.ideo) * .25;
    const local = efeitoLocal(s, uf);
    return [uf, { social, historico, local, valor: s.op.aprov - impactoFederativo(s) + social + historico + local.total }];
  }));
  let lo=-200, hi=200;
  for(let i=0;i<60;i++) { const meio=(lo+hi)/2; const media=SIGLAS_UF.reduce((a,uf)=>a+clamp(bruto[uf].valor+meio,3,96)*pesoUF(uf),0); if(media<s.op.aprov)lo=meio;else hi=meio; }
  const ajuste=(lo+hi)/2;
  return Object.fromEntries(SIGLAS_UF.map(uf=>{
    const b=bruto[uf]; const valor=clamp(b.valor+ajuste,3,96);
    const fatores = [
      ...FATORES.map(k=>({id:k,nome:NOME_FATOR[k],valor:s.op.fatores[k]})),
      {id:'perfil',nome:'Perfil regional estimado',valor:b.social},
      {id:'historico',nome:'Afinidade eleitoral histórica de 2026',valor:b.historico},
      {id:'dialogo',nome:'Diálogo federativo recente',valor:b.local.dialogo},
      {id:'territorio',nome:'Resposta territorial aos programas vigentes',valor:respostaTerritorial(s,uf)},
      {id:'entregas',nome:'Cooperação concluída ou compromisso atrasado',valor:b.local.entregas},
      {id:'ajuste',nome:'Calibração para a média nacional',valor:ajuste},
    ];
    const soma=40+fatores.reduce((a,f)=>a+f.valor,0);
    fatores.push({id:'limite',nome:'Limites e arredondamento do modelo',valor:valor-soma});
    const negativos=fatores.filter(f=>f.valor<-.15 && !['ajuste','limite','historico','ideologia','luaDeMel'].includes(f.id)).sort((a,b)=>a.valor-b.valor);
    const dicas: Record<string,string>={inflacao:'Na Economia, compare medidas que aliviem preços sem ampliar gastos sem cobertura.',emprego:'Compare medidas de emprego e qualificação; seus efeitos levam tempo.',crescimento:'Avalie investimentos e crédito junto da folga fiscal, sem prometer resultado imediato.',juros:'O Banco Central decide a Selic: melhore as condições fiscais e as expectativas.',cambio:'Revise risco fiscal e medidas que afetem importações e exportações.',medidas:'Confira quais respostas às crises afetaram os grupos sociais.',entregas:'Conclua os acordos técnicos pendentes com este governo estadual.',perfil:'Compare o impacto das medidas nos grupos que mais pesam neste modelo regional.'};
    return [uf,{valor,fatores,dicas:negativos.slice(0,3).map(f=>dicas[f.id]??'Converse com o governo estadual e acompanhe os efeitos das decisões.'),governador:GOVERNADOR_UF[uf]}];
  }));
}

/** Influência política limitada, nunca uma ordem de voto ao parlamentar. */
export function apoioGovernadores(s: EstadoJogo) {
  return Object.fromEntries(SIGLAS_UF.map(uf=>[uf,clamp((estadoFederativo(s,uf).relacao-50)/200,-.15,.15)]));
}
