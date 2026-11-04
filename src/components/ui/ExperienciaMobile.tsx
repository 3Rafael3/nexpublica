'use client';
import {menosMovimento} from '@/components/ui/anima';
import {useEffect,useState} from 'react';

/** Altura útil para teclado e barras móveis; não interfere no zoom da pessoa. */
export default function ExperienciaMobile() {
  const [longe,setLonge]=useState(false);
  useEffect(()=>{
    const root=document.documentElement,v=window.visualViewport;
    try{root.dataset.efeitos=localStorage.getItem('rep-efeitos')==='reduzidos'?'reduzidos':'completos';}catch{}
    let frame=0;
    const medir=()=>{
      cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
        const ativo=document.activeElement;
        const edita=ativo instanceof HTMLTextAreaElement||ativo instanceof HTMLInputElement&&!['button','checkbox','radio','range','submit'].includes(ativo.type);
        const teclado=!!v&&v.scale===1&&edita&&window.innerHeight-v.height>140;
        root.dataset.teclado=teclado?'aberto':'fechado';
        root.style.setProperty('--altura-visivel',`${v&&v.scale===1?v.height:window.innerHeight}px`);
        root.style.setProperty('--topo-visivel',`${teclado?v?.offsetTop??0:0}px`);
        setLonge(window.scrollY>700);
      });
    };
    medir();window.addEventListener('resize',medir,{passive:true});window.addEventListener('scroll',medir,{passive:true});
    document.addEventListener('focusin',medir);document.addEventListener('focusout',medir);
    v?.addEventListener('resize',medir,{passive:true});v?.addEventListener('scroll',medir,{passive:true});
    return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',medir);window.removeEventListener('scroll',medir);document.removeEventListener('focusin',medir);document.removeEventListener('focusout',medir);v?.removeEventListener('resize',medir);v?.removeEventListener('scroll',medir);delete root.dataset.teclado;root.style.removeProperty('--altura-visivel');root.style.removeProperty('--topo-visivel');};
  },[]);
  return longe?<button className="atalho-topo" aria-label="Voltar ao topo da página" onClick={()=>window.scrollTo({top:0,behavior:menosMovimento()?'auto':'smooth'})}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 14 6-6 6 6M12 8v12M5 4h14"/></svg><span>Topo</span></button>:null;
}
