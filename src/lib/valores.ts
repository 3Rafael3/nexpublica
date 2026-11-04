/** Recebe reais, nunca percentuais nem valores já abreviados. */
export function moeda(valor:number,simbolo='R$') {
  if(!Number.isFinite(valor))return '—';
  const escalas=[1,1e3,1e6,1e9,1e12];
  let i=0;
  while(i<escalas.length-1&&Math.abs(valor)/escalas[i]>=999.995)i++;
  const n=Number((valor/escalas[i]).toFixed(2)),plural=Math.abs(n)!==1;
  const unidade=i===4?(plural?'trilhões':'trilhão'):i===3?(plural?'bilhões':'bilhão'):i===2?(plural?'milhões':'milhão'):i===1?'mil':'';
  return `${simbolo} ${n.toLocaleString('pt-BR',{maximumFractionDigits:2})}${unidade?' '+unidade:''}`;
}
/** O motor macroeconômico armazena os montantes em bilhões. */
export const moedaBilhoes=(valor:number,simbolo='R$')=>moeda(valor*1e9,simbolo);
