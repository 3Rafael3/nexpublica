'use client';
import { useEffect, useRef, useState } from 'react';
import { Modal } from '@/components/ui/basicos';
import { dataMes, type EstadoJogo } from '@/engine/jogo';
import { RITOS } from '@/engine/processo';
import { cenaPresidencial, MOMENTOS, type MomentoPresidencial } from '@/lib/cenas-presidenciais';

export function AcessoCinema({ onAbrir }: { s: EstadoJogo; onAbrir: () => void }) {
  return <details className="acesso-memoria"><summary>Memória e ritos do mandato</summary><p>Consulte as etapas das instituições e reveja as cenas disponíveis.</p><button className="btn ghost sm" onClick={onAbrir}>Abrir memória do mandato ↗</button></details>;
}

export function CinemaPresidencial({ s, inicial, automatico=false, onFechar }: { s: EstadoJogo; inicial: MomentoPresidencial; automatico?:boolean; onFechar: () => void }) {
  const [momento, setMomento] = useState(inicial);
  const disponiveis = MOMENTOS.filter(m=>m.id!=='despacho'&&(m.id!=='pronunciamento'||s.pronun>=0));
  const titulo=automatico?(momento==='posse'?'Seu mandato começa agora.':'Pronunciamento realizado.'):'Memória do mandato';
  return <Modal onFechar={onFechar} rotulo={automatico?'Ato presidencial registrado':'Memória e ritos do mandato'}>
    <div className="cinema-cabecalho"><span className="lbl">{dataMes(s.mes)} · Presidência</span><h2>{titulo}</h2><p className="muted">{s.nome} · {automatico?(momento==='posse'?'A agenda do governo já está disponível.':'A ação foi registrada. Acompanhe as reações no mandato.'):'Cenas ilustrativas da sua partida.'}</p></div>
    {!automatico&&<div className="cinema-escolhas" role="group" aria-label="Escolher cena">{disponiveis.map(m=><button key={m.id} className={`btn ${momento===m.id?'gold':'ghost'}`} aria-pressed={momento===m.id} onClick={()=>setMomento(m.id)}>{m.titulo}</button>)}</div>}
    <ReprodutorPresidencial key={`${s.nome}:${momento}`} s={s} momento={momento}/>
    <button className="btn gold wide" onClick={onFechar}>{automatico?'Continuar o mandato':'Voltar ao mandato'} →</button>
    {!automatico&&<RitosDoMandato/>}
  </Modal>;
}

/** Cenas tocam uma vez, depois do ato; jamais executam ou repetem uma ação do motor. */
export function ReprodutorPresidencial({s,momento}:{s:EstadoJogo;momento:MomentoPresidencial}) {
  const cena=cenaPresidencial(s.nome,momento);
  const [automatico,setAutomatico]=useState(false);
  const [pedido,setPedido]=useState(false);
  const [tocando,setTocando]=useState(false);
  const [concluido,setConcluido]=useState(false);
  const [erro,setErro]=useState(false);
  const [bloqueado,setBloqueado]=useState(false);
  const ref=useRef<HTMLVideoElement>(null);
  const intencao=useRef(true);
  const permitido=automatico||pedido;
  useEffect(()=>{
    const conexao=(navigator as Navigator&{connection?:EventTarget&{saveData?:boolean}}).connection;
    const movimento=window.matchMedia('(prefers-reduced-motion: reduce)');
    const atualizar=()=>{setAutomatico(!movimento.matches&&!conexao?.saveData&&document.documentElement.dataset.efeitos!=='reduzidos');setPedido(false);};
    atualizar();movimento.addEventListener('change',atualizar);conexao?.addEventListener('change',atualizar);window.addEventListener('republica-efeitos',atualizar);
    return()=>{movimento.removeEventListener('change',atualizar);conexao?.removeEventListener('change',atualizar);window.removeEventListener('republica-efeitos',atualizar);};
  },[]);
  useEffect(()=>{
    const video=ref.current;if(!video||!permitido||erro)return;
    let visivel=false,ativo=true;
    const atualizar=()=>{
      if(!document.hidden&&visivel&&intencao.current&&!video.ended){void video.play().catch(()=>{if(ativo)setBloqueado(true);});}else video.pause();
    };
    const observer=new IntersectionObserver(([entrada])=>{visivel=entrada.isIntersecting;atualizar();});observer.observe(video);document.addEventListener('visibilitychange',atualizar);
    return()=>{ativo=false;observer.disconnect();document.removeEventListener('visibilitychange',atualizar);video.pause();};
  },[permitido,erro,cena.video]);
  const reproduzir=()=>{intencao.current=true;setBloqueado(false);setPedido(true);setConcluido(false);const video=ref.current;if(video){if(video.ended)video.currentTime=0;void video.play().catch(()=>setBloqueado(true));}};
  // Uma identidade sem clipe publicado recebe o registro do ato, nunca outro ator ou um avatar flutuante.
  if(!cena.video)return <div className="ato-sem-cena"><span aria-hidden="true">✓</span><p>{momento==='posse'?'Mandato iniciado':momento==='pronunciamento'?'Pronunciamento registrado':'Despacho registrado'}<small>Acompanhe os próximos passos no governo.</small></p></div>;
  return <figure className="cena-do-ato"><div className="cena-do-ato-tela" style={{backgroundImage:`url(${cena.poster})`}}>
    {permitido&&!erro&&<video ref={ref} src={cena.video} poster={cena.poster} autoPlay muted playsInline preload="metadata" aria-label="Cena ilustrativa do ato presidencial" onPlay={()=>{setTocando(true);setBloqueado(false);}} onPause={()=>setTocando(false)} onEnded={()=>{setConcluido(true);setTocando(false);intencao.current=false;}} onError={()=>{setErro(true);setTocando(false);}}/>}
    <span className="cena-selo">Cena ilustrativa · simulação</span>
    {erro&&<div className="cena-falha" role="status"><b>A cena não carregou.</b><span>O ato já está registrado. Você pode continuar.</span><button className="btn ghost sm" onClick={()=>{setErro(false);intencao.current=true;setPedido(true);}}>Tentar novamente</button></div>}
  </div><figcaption><span>{momento==='despacho'?'Despacho presidencial':MOMENTOS.find(m=>m.id===momento)?.titulo}<small>{erro?'Registro preservado':concluido?'Cena concluída':bloqueado?'Toque para reproduzir':'Sem áudio'}</small></span>{!erro&&<button className="btn ghost sm" onClick={tocando?()=>{intencao.current=false;ref.current?.pause();}:reproduzir} aria-label={tocando?'Pausar cena':concluido?'Rever cena':'Reproduzir cena'}><span aria-hidden="true">{tocando?'Ⅱ':'▷'}</span> {tocando?'Pausar':concluido?'Rever':'Reproduzir'}</button>}</figcaption></figure>;
}

function RitosDoMandato() {
  return <details className="ritos-mandato"><summary>Como as instituições funcionam nesta partida</summary>
    <p>O presidente propõe e executa políticas, mas depende do Congresso e está sujeito ao controle judicial. Aprovação popular e votos futuros são projeções do jogo.</p>
    {Object.entries(RITOS).map(([id, rito]) => <details key={id} className="rito-item"><summary>{id} · {rito.nome}</summary>
      <p><b>Fundamento:</b> {rito.base}.</p><ol>{rito.caminho.map((etapa) => <li key={etapa}>{etapa}</li>)}</ol>
      <p><b>Votação:</b> {rito.quorum}</p><p><b>Após aprovação:</b> {rito.sancao}</p>
      {rito.prazos && <p><b>Prazos legais:</b> {rito.prazos}</p>}{rito.limites && <p><b>Limites:</b> {rito.limites}</p>}
    </details>)}
    <p><b>Escala do jogo:</b> cada rodada equivale a um mês. A capacidade mensal da agenda, os custos de capital político, o intervalo de quatro meses entre pronunciamentos e os efeitos sobre a opinião pública são regras de jogabilidade. Prazos em dias são aproximados por rodadas; debates, comissões e negociações são condensados. Uma votação animada pode reunir vários turnos do mesmo processo.</p>
    <p><b>Comunicação no período eleitoral:</b> a lei restringe pronunciamentos em cadeia nos três meses anteriores ao pleito, com exceção de matéria urgente e relevante reconhecida pela Justiça Eleitoral. A partida aplica a vedação sem simular esse pedido excepcional.</p>
    <p><b>Base histórica:</b> dados eleitorais e nomes de 2026. Desde janeiro de 2027, decisões, votações, falas e vídeos são ficcionais.</p>
    <div className="ritos-fontes"><a href="https://www4.planalto.gov.br/legislacao/legis-federal/constituicao" target="_blank" rel="noreferrer">Constituição Federal ↗</a><a href="https://www.planalto.gov.br/ccivil_03/leis/l9504.htm" target="_blank" rel="noreferrer">Lei das Eleições, art. 73 ↗</a></div>
  </details>;
}
