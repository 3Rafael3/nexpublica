'use client';
import {useEffect,useRef,useState} from 'react';
import {Caricatura} from '@/components/ui/Caricatura';
import FundoVideo from '@/components/ui/FundoVideo';
import {Modal} from '@/components/ui/basicos';
import {dataMes,f,type EstadoJogo} from '@/engine/jogo';
import {identidadePolitica} from '@/engine/federacao';
import {M,P,PASTAS} from '@/engine/dados';
import {ministroReal} from '@/engine/reais';
import {RITOS} from '@/engine/processo';

export function CenaPresidencial({s,onCena,onEscrever,onEncerrar}:{s:EstadoJogo;onCena:()=>void;onEscrever:()=>void;onEncerrar:()=>void}) {
 const cor=identidadePolitica(s).governo;
 return <header className="gabinete-vivo" style={{['--cor-governo' as string]:cor}}>
  <div className="gabinete-vivo-ambiente" aria-hidden="true"><FundoVideo src="/arte/video/gabinete.mp4" poster="/arte/gabinete.webp"/><i className="luz-planalto"/></div>
  <div className="gabinete-vivo-topo"><span className="etiqueta-ao-vivo"><i/>Gabinete presidencial</span><span>{dataMes(s.mes)} · simulação</span></div>
  <div className="gabinete-vivo-conteudo"><div className="gabinete-vivo-retrato"><Caricatura semente={`pres:${s.nome}`} fem={s.avatar.fem} variacao={s.avatar.variacao} tamanho={112} cor={cor}/><span>{s.partido}</span></div><div><span className="lbl">O próximo capítulo é seu.</span><h1>Presidente,<br/>o país espera.</h1><p>{s.nome} · mês {s.mes+1} de 48</p></div></div>
  <div className="gabinete-vivo-rodape"><button className="btn gold" onClick={onEscrever}>Escrever ao gabinete <span aria-hidden="true">↗</span></button><button className="btn ghost" onClick={onCena}>Entrar em cena <span aria-hidden="true">▷</span></button><button className="btn ghost encerrar-desktop" onClick={onEncerrar}>Revisar o mês</button></div>
 </header>;
}

/** Titulares da partida; a seleção apenas abre a ficha, sem simular uma reunião. */
export function MesaMinistros({s,onEscrever}:{s:EstadoJogo;onEscrever:()=>void}) {
 const [pasta,setPasta]=useState<string|null>(null);
 const [todos,setTodos]=useState(false);
 const lista=PASTAS.map(p=>({p,titular:ministroReal(s.min,PASTAS.map(x=>x.id),p.id,[s.nome,s.vice.nome])}));
 const atual=lista.find(x=>x.p.id===pasta);
 return <section className="mesa-ministros" aria-label="Ministros do seu governo"><div className="head"><div><span className="lbl">A Esplanada está na mesa</span><h2>Seu conselho de governo.</h2></div><button className="btn ghost sm" onClick={onEscrever}>Reunir gabinete ↗</button></div><p className="muted">Toque em um titular para conhecer sua pasta. Nomeações e pareceres do mandato são simulados.</p>
  <div className="mesa-ministros-grade">{(todos?lista:lista.filter(x=>['faz','saude','educ'].includes(x.p.id))).map(({p,titular},i)=><button key={p.id} className={pasta===p.id?'selecionado':''} aria-pressed={pasta===p.id} onClick={()=>setPasta(pasta===p.id?null:p.id)} style={{['--ordem' as string]:i}}><Caricatura semente={`min:${titular?.nome??p.id}`} fem={titular?.fem} cor={P[s.min[p.id]]?.cor} tamanho={52}/><b>{p.nome}</b><span>{titular?.nome??'Pasta sem titular reconhecido'}</span></button>)}</div><button className="btn ghost sm" aria-expanded={todos} onClick={()=>setTodos(v=>!v)}>{todos?'Recolher conselho':`Ver as ${lista.length} pastas`}</button>
  {atual&&<article className="ministro-em-foco" key={pasta} aria-live="polite"><Caricatura semente={`min:${atual.titular?.nome??atual.p.id}`} fem={atual.titular?.fem} tamanho={72}/><div><span className="lbl">{atual.p.nome}</span><h3>{atual.titular?.nome??'Titular da pasta'}</h3><p>{s.min[atual.p.id]} · titular no cenário deste mandato.</p><button className="btn ghost sm" onClick={onEscrever}>Pedir análise ao conselho</button></div><button className="xbtn" aria-label="Fechar ficha do ministro" onClick={()=>setPasta(null)}>×</button></article>}
 </section>;
}

/** Recibo visual de uma ação já concluída pelo motor, nunca uma nova ação. */
export function RegistroDecisao({s,id,onFechar,onAcompanhar}:{s:EstadoJogo;id:string;onFechar:()=>void;onAcompanhar:()=>void}) {
 const m=M[id];if(!m)return null;
 const projeto=['PL','PLP','PEC'].includes(m.tipo);
 const selo=projeto?'PROTOCOLADO':m.tipo==='MP'?'MP EDITADA':'DECRETO ASSINADO';
 return <Modal onFechar={onFechar} rotulo="Decisão presidencial registrada"><article className="documento-presidencial"><header><span>República / Presidência</span><span>{dataMes(s.mes)}</span></header><span className="lbl">{m.tipo} · registro da sua partida</span><h2>{m.n}</h2><p>{projeto?'O texto foi apresentado à Câmara. Seus efeitos dependem da conclusão do rito.':m.tipo==='MP'?'A medida foi editada. Vigência, Congresso e eventuais controles seguem as regras do jogo.':'O decreto foi despachado. Efeitos e prazos seguem o que está previsto nesta medida.'}</p><div className="assinatura-ilustrativa" aria-label="Assinatura ilustrativa"><svg viewBox="0 0 300 55" fill="none" aria-hidden="true"><path d="M9 41C39 12 21 6 18 37S49 17 59 14s-17 34-1 23S78 6 86 21s-5 21 8 12 8-14 20-10 6 19 15 10 8-20 14-12 4 19 16 8 15-10 20-4 5 13 17 6 17-7 25-2 14 4 21 0m-207 20 237-13"/></svg><b>{s.nome}</b><small>Assinatura ilustrativa · simulação</small></div><div className="selo-decisao">{selo}</div></article><ol className="percurso-decisao" aria-label="Próximas etapas">{RITOS[m.tipo].caminho.map((etapa,i)=><li key={etapa}><b>{String(i+1).padStart(2,'0')}</b><span>{etapa}</span></li>)}</ol><p className="dim">{RITOS[m.tipo].quorum} A animação não repete a decisão nem garante aprovação.</p><button className="btn gold wide" onClick={onAcompanhar}>{projeto?'Acompanhar no Congresso':'Voltar ao mandato'} →</button></Modal>;
}

/** Notificação de rodada: compara apenas estados observados, sem inferir causalidade. */
export function NotificacaoMandato({s}:{s:EstadoJogo}) {
 const antes=useRef({mes:s.mes,aprov:s.op.aprov});const [aviso,setAviso]=useState<{mes:number;delta:number}|null>(null);
 useEffect(()=>{if(antes.current.mes!==s.mes){setAviso({mes:s.mes,delta:s.op.aprov-antes.current.aprov});}antes.current={mes:s.mes,aprov:s.op.aprov};},[s.mes,s.op.aprov]);
 useEffect(()=>{if(!aviso)return;let id:ReturnType<typeof setTimeout>|undefined;const agendar=()=>{clearTimeout(id);if(document.documentElement.dataset.dialogo!=='aberto')id=setTimeout(()=>setAviso(null),8500);};const observer=new MutationObserver(agendar);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-dialogo']});agendar();return()=>{clearTimeout(id);observer.disconnect();};},[aviso]);
 return aviso?<aside className="notificacao-mandato" role="status"><span className="lbl">Nova rodada · {dataMes(aviso.mes)}</span><b>O país reagiu.</b><p>Aprovação: {aviso.delta>=0?'+':'−'}{f(Math.abs(aviso.delta))} p.p. no fechamento.</p><small>Veja as causas no resumo mensal.</small><button aria-label="Dispensar notificação" className="xbtn" onClick={()=>setAviso(null)}>×</button></aside>:null;
}

export function PreferenciasEfeitos() {
 const [reduzidos,setReduzidos]=useState(false);
 useEffect(()=>{setReduzidos(document.documentElement.dataset.efeitos==='reduzidos');},[]);
 const trocar=()=>{const novo=!reduzidos;setReduzidos(novo);document.documentElement.dataset.efeitos=novo?'reduzidos':'completos';try{localStorage.setItem('rep-efeitos',novo?'reduzidos':'completos');}catch{}window.dispatchEvent(new Event('republica-efeitos'));};
 return <div className="preferencia-efeitos"><div><b>Efeitos visuais</b><small>{reduzidos?'Movimento reduzido':'Animações e cenas ambiente'} · preferência do sistema respeitada</small></div><button className="btn ghost sm" aria-pressed={reduzidos} onClick={trocar}>{reduzidos?'Ativar efeitos':'Reduzir movimento'}</button></div>;
}
