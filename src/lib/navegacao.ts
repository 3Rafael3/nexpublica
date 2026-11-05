/** Histórico de interface; não modifica estado, sorteio ou regras do mandato. */
export const SECOES_GOVERNO = ['gabinete', 'governo', 'economia', 'congresso', 'poderes', 'pais', 'imprensa', 'central'] as const;
export type SecaoGoverno = typeof SECOES_GOVERNO[number];
export interface HistoricoNavegacao { itens: {secao: SecaoGoverno; rolagem: number}[]; indice: number; direcao: 'inicio'|'ida'|'volta' }
export const navegacaoInicial = (): HistoricoNavegacao => ({itens: [{secao:'gabinete',rolagem:0}],indice:0,direcao:'inicio'});
export function moverNavegacao(h: HistoricoNavegacao, acao: SecaoGoverno|'voltar'|'avancar', rolagem: number): HistoricoNavegacao {
  const copia:HistoricoNavegacao = {...h,itens:h.itens.map(i=>({...i}))};
  copia.itens[h.indice].rolagem=Math.max(0,Number.isFinite(rolagem)?rolagem:0);
  if(acao==='voltar'||acao==='avancar') {
    const indice=h.indice+(acao==='voltar'?-1:1);
    if(indice<0||indice>=h.itens.length)return h;
    return {...copia,indice,direcao:acao==='voltar'?'volta':'ida'};
  }
  if(!SECOES_GOVERNO.includes(acao))return h;
  if(h.itens[h.indice].secao===acao){copia.itens[h.indice].rolagem=0;return copia;}
  const itens=[...copia.itens.slice(0,h.indice+1),{secao:acao,rolagem:0}].slice(-30);
  return {itens,indice:itens.length-1,direcao:'ida'};
}

/** Três entradas principais; destinos especializados continuam disponíveis. */
export function secaoPrincipal(secao:string){return secao==='gabinete'?'gabinete':secao==='pais'?'pais':'governo';}
