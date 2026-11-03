import { forcaEleitoral, type EstadoJogo } from './jogo';
import { clamp } from './rng';
/** Calendário de divulgação e margens fictícios de jogabilidade, não cronograma de um instituto real. */
export function boletim(s:EstadoJogo) {
 const serie=(k:'ipca'|'pib'|'desemprego',_atual:number,atraso:number)=>{
  const h=s.hist[k],i=h.length-1-atraso;
  const ajuste=k==='pib'?((s.seedParlamento+(s.mes-atraso)*17)%7-3)*.04:0;
  return i>=0?{valor:h[i]+ajuste,referencia:s.mes-atraso,preliminar:k==='pib'}:{valor:null,referencia:null,preliminar:k==='pib'};
 };
 const ipca=serie('ipca',s.econ.ipca,1),pib=serie('pib',s.econ.crescimento,2),emprego=serie('desemprego',s.econ.desemprego,2);
 // Confiança no governo: retrospectiva, separada da confiança empresarial do motor.
 const h=s.hist.aprov.slice(-6),media=h.length?h.reduce((a,b)=>a+b,0)/h.length:40;
 const pendentes=Object.values(s.gestao?.estados??{}).flatMap(e=>e.acordos).filter(a=>a.concluido==null&&s.mes>a.prazo).length;
 const volatilidade=h.length>1?Math.abs(h[h.length-1]-h[0]):0;
 const confianca=clamp(50+(media-50)*.45-volatilidade*.3-pendentes*1.5,0,100);
 const i=s.hist.pib.length-4,ref=s.mes-3;
 const revisao=i>=0?{referencia:ref,anterior:s.hist.pib[i]+((s.seedParlamento+ref*17)%7-3)*.04,atual:s.hist.pib[i]}:null;
 const ultima=s.pesquisas?.at(-1);
 return {revisao,ipca,pib,emprego,confianca,aprovacao:s.op.aprov,intencao:ultima??null,projecao:clamp(forcaEleitoral(s.hist.aprov.length?s:{...s,hist:{...s.hist,aprov:[s.op.aprov]}},3),4,96),margem:3};
}
