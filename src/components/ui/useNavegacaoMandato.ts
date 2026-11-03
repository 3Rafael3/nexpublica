'use client';
import {menosMovimento} from '@/components/ui/anima';
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {moverNavegacao,navegacaoInicial,type SecaoGoverno} from '@/lib/navegacao';
const rolagemAtual=()=>document.body.style.position==='fixed'?Math.max(0,-parseFloat(document.body.style.top||'0')):window.scrollY;

export function useNavegacaoMandato(mandato:string|null) {
  const [historico,setHistorico]=useState(navegacaoInicial);
  const [alvo,setAlvo]=useState<string|null>(null);
  const anterior=useRef(mandato);
  // Os detalhes nativos são transitórios: voltam abertos ao retomar a leitura, sem entrar no save.
  const detalhes=useRef(new Map<string,Set<string>>());
  const secaoAtual=historico.itens[historico.indice].secao;
  const guardarDetalhes=useCallback(()=>{
    const abertos=new Set<string>();
    document.querySelectorAll<HTMLDetailsElement>('main.pagina-mandato details').forEach((el,i)=>{const nome=el.querySelector('summary')?.textContent;if(el.open&&nome)abertos.add(`${i}:${nome}`);});
    detalhes.current.set(secaoAtual,abertos);
  },[secaoAtual]);
  const ir=useCallback((secao:string,ancora?:string)=>{
    guardarDetalhes();
    const pos=rolagemAtual();
    setHistorico(h=>moverNavegacao(h,secao as SecaoGoverno,pos));setAlvo(ancora??null);
  },[guardarDetalhes]);
  const mover=useCallback((acao:'voltar'|'avancar')=>{guardarDetalhes();const pos=rolagemAtual();setAlvo(null);setHistorico(h=>moverNavegacao(h,acao,pos));},[guardarDetalhes]);
  useEffect(()=>{if(anterior.current!==mandato){anterior.current=mandato;detalhes.current.clear();setHistorico(navegacaoInicial());setAlvo(null);}},[mandato]);
  useLayoutEffect(()=>{
      const abertos=detalhes.current.get(secaoAtual);
      if(abertos)document.querySelectorAll<HTMLDetailsElement>('main.pagina-mandato details').forEach((el,i)=>{el.open=abertos.has(`${i}:${el.querySelector('summary')?.textContent??''}`);});
      // Aguarda a liberação da trava do menu antes de posicionar a nova seção.
      const frame=requestAnimationFrame(()=>{
      const destino=alvo?document.getElementById(alvo):null;
      if(destino){destino.scrollIntoView({block:'start',behavior:menosMovimento()?'auto':'smooth'});}
      else window.scrollTo({top:historico.itens[historico.indice].rolagem,behavior:'instant' as ScrollBehavior});
      document.getElementById('conteudo-mandato')?.focus({preventScroll:true});
      });
      return()=>cancelAnimationFrame(frame);
  },[historico,alvo,secaoAtual]);
  return {tab:historico.itens[historico.indice].secao,ir,direcao:historico.direcao,
    voltar:()=>mover('voltar'),avancar:()=>mover('avancar'),
    anterior:historico.itens[historico.indice-1]?.secao,proxima:historico.itens[historico.indice+1]?.secao};
}
