import { SIGLAS_UF, UF_DADOS } from './eleicao';
import type { EstadoJogo } from './jogo';
import { P, type Medida } from './dados';
import { clamp } from './rng';
export type TemaProjeto='saude'|'educacao'|'infraestrutura';
/** Calibração de cenário, não estatística oficial nem preferência declarada de políticos reais. */
export function perfilTerritorial(uf:string) {
 const indice=SIGLAS_UF.indexOf(uf);if(indice<0)throw new Error('UF inválida');
 const variacao=(indice%5-2)*3;
 return {capacidade:clamp(65+variacao,40,85),necessidades:{saude:clamp(60+variacao,20,90),educacao:clamp(65-variacao,20,90),infraestrutura:clamp(55+(indice%7)*4,20,90)}};
}
export function temaDaMedida(m:Medida):TemaProjeto|null {
 const d=m.ef.despesa??{};const temas=[['saude',d.saude??0],['educacao',d.educacao??0],['infraestrutura',d.investimento??0]] as const;
 return [...temas].sort((a,b)=>b[1]-a[1])[0][1]>0?[...temas].sort((a,b)=>b[1]-a[1])[0][0]:null;
}
export function respostaTerritorial(s:EstadoJogo,uf:string) {
 const p=perfilTerritorial(uf);const efeitos=s.vig.map(v=>s.propostas?.find(x=>x.medida.id===v.id)?.medida).filter((m):m is NonNullable<typeof m>=>!!m);
 return efeitos.reduce((a,m)=>{const alvo=(m as Medida&{ufAlvo?:string}).ufAlvo;if(alvo&&alvo!==uf)return a;const tema=temaDaMedida(m);if(!tema)return a;const verba=tema==='infraestrutura'?m.ef.despesa?.investimento:m.ef.despesa?.[tema];const v=s.vig.find(v=>v.id===m.id)!;const maturacao=clamp((s.mes-v.mes)/12,0,1);return a+Math.min(2,(verba??0)*4)*p.capacidade/100*p.necessidades[tema]/100*maturacao;},0);
}
export function contextoProjeto(s:EstadoJogo,id:string,m:Medida) {
 const tema=temaDaMedida(m),p=s.gestao?.projetos.find(x=>x.id===id);
 const deficit=Object.values(m.ef.despesa??{}).reduce((a,v)=>a+(v??0),0);
 return {interessePartido:Object.fromEntries(Object.values(P).map(partido=>[partido.id,-clamp(deficit,0,2)*partido.fis*.12])),interesseUF:Object.fromEntries(SIGLAS_UF.map(uf=>[uf,tema?(perfilTerritorial(uf).necessidades[tema]-60)/200+(p?.consultasUF?.includes(uf)?.16:0):0]))};
}
export const nomeUF=(uf:string)=>UF_DADOS[uf]?.nome??uf;
