'use client';
import {useEffect,useRef} from 'react';
export type AreaGabinete='agora'|'ia'|'indicadores';
const AREAS:[AreaGabinete,string][]=[['agora','Agora'],['ia','Gabinete IA'],['indicadores','Indicadores']];

/** Áreas de leitura: trocar a aba preserva formulários e nunca muda o mandato. */
export function AbasGabinete({area,onMudar}:{area:AreaGabinete;onMudar:(area:AreaGabinete)=>void}) {
 const ref=useRef<HTMLElement>(null),anterior=useRef(area);
 useEffect(()=>{if(anterior.current!==area){anterior.current=area;ref.current?.scrollIntoView({block:'start',behavior:'instant' as ScrollBehavior});}},[area]);
 return <nav ref={ref} className="abas-gabinete" role="tablist" aria-label="Áreas do gabinete">{AREAS.map(([id,nome],i)=><button key={id} role="tab" id={`gabinete-aba-${id}`} aria-selected={area===id} aria-controls={`gabinete-area-${id}`} tabIndex={area===id?0:-1} onClick={()=>onMudar(id)} onKeyDown={e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();
  const n=e.key==='Home'?0:e.key==='End'?AREAS.length-1:(i+(e.key==='ArrowRight'?1:-1)+AREAS.length)%AREAS.length;
  onMudar(AREAS[n][0]);document.getElementById(`gabinete-aba-${AREAS[n][0]}`)?.focus();
 }}>{nome}</button>)}</nav>;
}
