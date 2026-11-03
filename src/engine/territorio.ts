import { BASE_TERRITORIAL as base } from './fontes';
import { SIGLAS_UF, UF_DADOS } from './eleicao';
import type { EstadoJogo } from './jogo';
import { P, type Medida } from './dados';
import { clamp } from './rng';
export type TemaProjeto='saude'|'educacao'|'infraestrutura';
export const FONTES_TERRITORIAIS=base.fontes;
export function dadosTerritoriais(uf:string){return base.estados[uf as keyof typeof base.estados];}
/** Dado observado e índice de decisão são distintos; capacidade e saúde não foram mensuradas por estas bases. */
export function perfilTerritorial(uf:string) {
 const d=dadosTerritoriais(uf);if(!d)throw new Error('UF inválida');
 return {capacidade:65,necessidades:{saude:60,educacao:clamp(35+(100-d.alfabetizacao)*3,20,90),infraestrutura:clamp(30+(100-d.esgotoRede)*.65,20,90)}};
}
export function temaDaMedida(m:Medida):TemaProjeto|null {
 const d=m.ef.despesa??{};const temas=[['saude',d.saude??0],['educacao',d.educacao??0],['infraestrutura',d.investimento??0]] as const;
 return [...temas].sort((a,b)=>b[1]-a[1])[0][1]>0?[...temas].sort((a,b)=>b[1]-a[1])[0][0]:null;
}
export function respostaTerritorial(s:EstadoJogo,uf:string) {
 const p=perfilTerritorial(uf);const efeitos=s.vig.map(v=>s.propostas?.find(x=>x.medida.id===v.id)?.medida).filter((m):m is NonNullable<typeof m>=>!!m);
 return clamp(efeitos.reduce((a,m)=>{const alvo=(m as Medida&{ufAlvo?:string}).ufAlvo;if(alvo&&alvo!==uf)return a;const tema=temaDaMedida(m);if(!tema)return a;const verba=tema==='infraestrutura'?m.ef.despesa?.investimento:m.ef.despesa?.[tema];const v=s.vig.find(v=>v.id===m.id)!;const maturacao=clamp((s.mes-v.mes)/12,0,1);return a+Math.min(2,(verba??0)*4)*p.capacidade/100*p.necessidades[tema]/100*maturacao;},0),0,3);
}
export function contextoProjeto(s:EstadoJogo,id:string,m:Medida) {
 const tema=temaDaMedida(m),p=s.gestao?.projetos.find(x=>x.id===id);
 const deficit=Object.values(m.ef.despesa??{}).reduce((a,v)=>a+(v??0),0)+Object.values(m.ef.depois?.despesa??{}).reduce((a,v)=>a+(v??0),0);
 const carga=Object.values(m.ef.aliquota??{}).reduce((a,v)=>a+(v??1)-1,0);
 return {interessePartido:Object.fromEntries(Object.values(P).map(partido=>[partido.id,-clamp(deficit,0,2)*partido.fis*.12-clamp(carga,0,2)*(1-partido.fis)*.15])),interesseUF:Object.fromEntries(SIGLAS_UF.map(uf=>[uf,tema?(perfilTerritorial(uf).necessidades[tema]-60)/200+(p?.consultasUF?.includes(uf)?.16:0):0]))};
}
export const nomeUF=(uf:string)=>UF_DADOS[uf]?.nome??uf;
