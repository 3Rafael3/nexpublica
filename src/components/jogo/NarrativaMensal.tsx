'use client';
import {useState} from 'react';
import {Caricatura} from '@/components/ui/Caricatura';
import {PASTAS,P} from '@/engine/dados';
import {dataMes,type EstadoJogo} from '@/engine/jogo';
import {ministroReal} from '@/engine/reais';
import {capituloAtual} from '@/engine/narrativa';

export interface EstadoNarracao {ocupado:boolean;erro?:string;local?:boolean;onRecuperar:()=>void;onRepetir:()=>void}
/** Narrativa separada da simulação: toda decisão continua ligada ao índice real do acontecimento. */
export function NarrativaMensal({s,narracao}:{s:EstadoJogo;narracao?:EstadoNarracao}) {
 const c=capituloAtual(s),[voz,setVoz]=useState<string|null>(null);
 const falas=c?.texto.vozes??[];
 const paragrafos=(c?.texto.abertura??s.ev?.x??'Defina uma prioridade, converse com o gabinete e acompanhe a execução. Ao encerrar o mês, o cenário muda.').split(/\n\s*\n/);
 const titular=(pasta:string)=>c?.titulares?.find(p=>p.pasta===pasta)??(()=>{const t=ministroReal(s.min,PASTAS.map(p=>p.id),pasta,[s.nome]);return {nome:t?.nome??'Titular da pasta',partido:s.min[pasta],fem:t?.fem};})();
 return <div className="relato-mensal">
  <span className="lbl">{dataMes(s.mes)} · {s.ev?'A decisão do mês':'O próximo movimento'}</span>
  <h2 className="crise-t">{c?.texto.titulo??s.ev?.t??'O país espera seu próximo movimento.'}</h2>
  <p className="relato-abertura">{paragrafos[0]}</p>
  {narracao?.ocupado&&<p className="narrativa-status" role="status"><i/>O gabinete prepara o relato deste mês… Você pode continuar jogando.</p>}
  {narracao?.erro&&!c&&<details className="narrativa-falha"><summary>Narração de IA indisponível · continuar na simulação</summary><p>{narracao.erro}</p><div className="row"><button className="btn ghost sm" onClick={narracao.onRecuperar}>Recuperar capítulo</button><button className="btn ghost sm" onClick={narracao.onRepetir}>Solicitar geração</button></div><small>Recuperar não gera chamada de IA. Uma segunda geração só é aceita após falha ou expiração da primeira tentativa.</small></details>}
  {c&&<>
   <details className="continuidade-mandato"><summary>Contexto do acontecimento</summary>{paragrafos.slice(1).map((p,i)=><p key={i}>{p}</p>)}<p>{c.texto.continuidade}</p></details>
   {falas.length>0&&<div className="vozes-do-mes" role="group" aria-label="Ouvir os ministros">{falas.map(f=>{const t=titular(f.pasta);return <button key={f.pasta} aria-expanded={voz===f.pasta} onClick={()=>setVoz(voz===f.pasta?null:f.pasta)}><Caricatura semente={`min:${t.nome}`} fem={t.fem} cor={P[t.partido]?.cor} tamanho={34}/><span>{PASTAS.find(p=>p.id===f.pasta)?.nome}</span></button>;})}</div>}
   {voz&&falas.some(f=>f.pasta===voz)&&<blockquote className="fala-do-mes"><b>{titular(voz).nome}</b><p>{falas.find(f=>f.pasta===voz)?.fala}</p><small>Opinião ficcional do gabinete</small></blockquote>}
   <small className="narrativa-origem">Narrativa por IA · ficção da partida · efeitos calculados pelo jogo</small>
  </>}
 </div>;
}
