import { RECEITAS, DESPESAS, type ReceitaId, type DespesaId } from './economia';
export interface Financiamento {
 modo:'divida'|'corte'|'receita'|'misto'; baseReceita?:number;
 bases?:Partial<Record<ReceitaId,number>>;
 tributos?:Partial<Record<ReceitaId,number>>;
 beneficios?:Partial<Record<ReceitaId,number>>;
 cortes?:Partial<Record<DespesaId,number>>;
 /** Fração da expansão autorizada executada no primeiro estágio. */
 inicio?:1|.5|.25;
}
const numero=(n:number|undefined,max:number)=>Number.isFinite(n)?Math.max(0,Math.min(max,n!)):0;
export function resumoFinanciamento(custo:number,f:Financiamento) {
 const tributos=Object.fromEntries(RECEITAS.map(k=>[k,numero(f.tributos?.[k],30)])) as Record<ReceitaId,number>;
 const beneficios=Object.fromEntries(RECEITAS.map(k=>[k,k==='outras'?0:numero(f.beneficios?.[k],10)])) as Record<ReceitaId,number>;
 const cortes=Object.fromEntries(DESPESAS.map(k=>[k,numero(f.cortes?.[k],2)])) as Record<DespesaId,number>;
 const coberturas=RECEITAS.map(k=>({k,tributo:numero(f.bases?.[k],100)*tributos[k]/100,beneficio:numero(f.bases?.[k],100)*beneficios[k]/100}));
 const arrecadacao=coberturas.reduce((a,c)=>a+c.tributo+c.beneficio,0),economia=Object.values(cortes).reduce((a,v)=>a+v,0);
 const inicio=f.inicio===.25?.25:f.inicio===.5?.5:1;
 return {tributos,beneficios,cortes,coberturas,arrecadacao,economia,cobertura:arrecadacao+economia,saldo:custo-arrecadacao-economia,inicio,meses:inicio===.25?24:inicio===.5?12:0};
}
