import { M,type Efeito,type Medida } from './dados';
import {montarPropria,type Proposta} from './propria';
import type { ReceitaId } from './economia';
export type MudancaTexto='escopo'|'prazo'|`setor:${ReceitaId}`;
const escala=(e:Efeito,f:number):Efeito=>Object.fromEntries(Object.entries(e).map(([k,v])=>[k,k==='depois'?{...v,potencial:(v.potencial??0)*f,despesa:v.despesa?Object.fromEntries(Object.entries(v.despesa).map(([x,n])=>[x,(n as number)*f])):undefined,demanda:v.demanda==null?undefined:v.demanda*f}:k==='aliquota'?Object.fromEntries(Object.entries(v).map(([x,n])=>[x,1+((n as number)-1)*f])):typeof v==='number'?v*f:typeof v==='object'&&v?Object.fromEntries(Object.entries(v).map(([x,n])=>[x,(n as number)*f])):v]));
/** Texto alternativo independente: não muda catálogo nem produz efeito econômico. */
export function previaTexto(m:Medida,acao:MudancaTexto):Proposta['medida']|null {
 const novo=structuredClone(m) as Proposta['medida'];
 if(!['PL','PLP'].includes(m.tipo))return null;
 if(acao==='escopo') {
  if(!Object.values(m.ef.despesa??{}).some(v=>(v??0)>0))return null;
  novo.ef=escala(m.ef,.75);novo.n=m.n+' · alcance reduzido';
  if(novo.financiamento){for(const k of ['cortes','tributos','beneficios'] as const)if(novo.financiamento[k])novo.financiamento[k]=Object.fromEntries(Object.entries(novo.financiamento[k]!).map(([x,n])=>[x,(n??0)*.75]));}
  novo.d='Texto negociado: despesas, financiamento e efeitos estimados reduzidos em 25%. Menor alcance e menor custo.';
 } else if(acao==='prazo') {
  if(!Object.values(m.ef.despesa??{}).some(v=>(v??0)>0))return null;
  const d=m.ef.despesa??{},depois=m.ef.depois;
  novo.ef.despesa=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,(v??0)*.5]));novo.ef.demanda=(m.ef.demanda??0)*.5;
  novo.ef.depois={...depois,meses:(depois?.meses??0)+12,rotulo:'Implantação do texto negociado',despesa:{...depois?.despesa},demanda:(depois?.demanda??0)+(m.ef.demanda??0)*.5};
  for(const [k,v]of Object.entries(d))novo.ef.depois.despesa![k as keyof typeof d]=(novo.ef.depois.despesa![k as keyof typeof d]??0)+(v??0)*.5;
  novo.n=m.n+' · implantação alongada';novo.d='Texto negociado: metade do gasto inicial é adiada; segundo estágio ocorre 12 meses mais tarde. Custo anual final preservado, entregas postergadas. Tributos mantêm prazos próprios.';
 } else if(acao.startsWith('setor:')) {
  const k=acao.slice(6) as ReceitaId;if((m.ef.aliquota?.[k]??1)<=1)return null;
  const delta=((m.ef.aliquota?.[k]??1)-1)*100;
  const impacto=montarPropria({titulo:'Comparação',tipo:m.tipo,tributo:{k,delta}},'comparacao').medida.ef;
  novo.ef.aliquota![k]=1;novo.ef.risco=(novo.ef.risco??0)-(impacto.risco??0);
  novo.ef.oferta=(novo.ef.oferta??0)-(impacto.oferta??0);
  novo.ef.g={...novo.ef.g};for(const [g,v]of Object.entries(impacto.g??{}))novo.ef.g[g as keyof typeof novo.ef.g]=(novo.ef.g[g as keyof typeof novo.ef.g]??0)-Math.max(-12,Math.min(0,v??0));
  if(novo.financiamento){delete novo.financiamento.tributos?.[k];delete novo.financiamento.beneficios?.[k];}
  novo.n=m.n+' · fonte protegida';novo.d=`Texto negociado: retira a alta de carga em ${k}, preservando a despesa. Perde cobertura e amplia exposição fiscal. Não cria isenção legal específica de setor.`;
 } else return null;
 return novo;
}
export const custoTexto=(m:Medida)=>Object.values(m.ef.despesa??{}).reduce((a,v)=>a+(v??0),0)+Object.values(m.ef.depois?.despesa??{}).reduce((a,v)=>a+(v??0),0);
