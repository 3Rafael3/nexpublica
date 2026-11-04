'use client';
import { useEffect,useRef,useId, useState } from 'react';
import {menosMovimento,Num} from '@/components/ui/anima';
import { MALHA_UF } from './malha-uf';
import { Caricatura } from '@/components/ui/Caricatura';
import GraficoPro from '@/components/ui/GraficoPro';
import { REGIOES, SIGLAS_UF, UF_DADOS, porRegiao } from '@/engine/eleicao';
import { ELEICAO_MES, P } from '@/engine/dados';
import { candidatos2030, f, mapaEleitoral, type EstadoJogo } from '@/engine/jogo';
import { identidadePolitica } from '@/engine/federacao';

/** Cor de um estado: verde quando o governo vence, vermelho quando perde; mais forte com margem maior. */
const corUF = (v: number, governo: string, oposicao: string, aprovacao: boolean) => {
  const m = Math.min(1, Math.abs(v - 50) / 25);
  return `color-mix(in srgb, ${aprovacao || v >= 50 ? governo : oposicao} ${Math.round(aprovacao ? 15 + v*.8 : 28 + m * 62)}%, var(--panel2))`;
};

/** Contornos geográficos do IBGE; os valores continuam sendo calculados pelo motor. */
export function MapaUF({ uf, rotulo, historico = false, natureza = 'votos', governo = '#E34B51', oposicao = '#397CEB', estadoSelecionado, onSelecionar }: { uf: Record<string, number>; rotulo: string; historico?: boolean; natureza?: 'votos'|'aprovacao'; governo?:string; oposicao?:string; estadoSelecionado?:string; onSelecionar?:(uf:string)=>void }) {
  const id = useId();
  const [interna, setInterna] = useState('SP');
  const [ampliado,setAmpliado]=useState(false);
  const mapaRef=useRef<SVGSVGElement>(null);
  const selecionada=estadoSelecionado??interna;
  const setSelecionada=(uf:string)=>{setInterna(uf);onSelecionar?.(uf);};
  const aprovacao=natureza==='aprovacao';
  const u = UF_DADOS[selecionada];
  const valor = uf[selecionada];
  const ganha = SIGLAS_UF.filter((k) => uf[k] >= 50).length;
  const externas: Record<string, [number, number]> = { RN: [20,-7], PB: [28,0], PE: [35,7], AL: [26,5], SE: [24,13], ES: [20,0], RJ: [22,8], DF: [18,-8] };
  useEffect(()=>{
    const svg=mapaRef.current;if(!svg)return;
    const vb=svg.viewBox.baseVal,origem=[vb.x,vb.y,vb.width,vb.height];let destino=[0,0,540,510];
    if(ampliado){const path=svg.querySelector<SVGGraphicsElement>(`[data-uf="${selecionada}"]`),b=path?.getBBox();if(b){const w=Math.min(540,Math.max(150,b.width+55,(b.height+55)*540/510)),h=w*510/540;destino=[Math.max(0,Math.min(540-w,b.x+b.width/2-w/2)),Math.max(0,Math.min(510-h,b.y+b.height/2-h/2)),w,h];}}
    if(menosMovimento()){svg.setAttribute('viewBox',destino.join(' '));return;}
    let frame=0;const inicio=performance.now();const animar=(agora:number)=>{const p=Math.min(1,(agora-inicio)/480),k=1-(1-p)**3;svg.setAttribute('viewBox',origem.map((v,i)=>v+(destino[i]-v)*k).join(' '));if(p<1)frame=requestAnimationFrame(animar);};frame=requestAnimationFrame(animar);return()=>cancelAnimationFrame(frame);
  },[selecionada,ampliado]);
  return <figure className="mapa-geografico" aria-labelledby={`${id}-titulo`}>
    <figcaption id={`${id}-titulo`}>{rotulo}</figcaption>
    <div className="mapa-comandos"><span>Toque no mapa ou escolha uma UF</span><button className="btn ghost sm" aria-pressed={ampliado} onClick={()=>setAmpliado(v=>!v)}>{ampliado?'Ver Brasil inteiro':`Ampliar ${selecionada}`} <span aria-hidden="true">⌕</span></button></div>
    <div className="mapa-interativo">
      <svg ref={mapaRef} viewBox="0 0 540 510" className={`mapa-brasil${ampliado?' mapa-ampliado':''}`} role="group" aria-label="Mapa interativo dos 26 estados e do Distrito Federal">
        {SIGLAS_UF.map((k) => {
          const m = MALHA_UF[k], estado = UF_DADOS[k];
          return <path key={k} data-uf={k} d={m.d} fill={corUF(uf[k],governo,oposicao,aprovacao)} fillRule="evenodd" role="button" tabIndex={0} aria-pressed={selecionada === k}
            aria-label={`${estado.nome}: ${f(uf[k])}% ${aprovacao?'de aprovação simulada':historico ? 'para Lula em 2026' : 'para o governo, simulado'}`}
            className={selecionada === k ? 'selecionado' : ''} onClick={() => setSelecionada(k)} onFocus={() => setSelecionada(k)}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !onSelecionar) setSelecionada(k); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelecionada(k); } }}>
            <title>{estado.nome} · {f(uf[k])}%</title>
          </path>;
        })}
        {SIGLAS_UF.map((k) => {
          const m = MALHA_UF[k], off = externas[k] ?? [0,0];
          return <g key={k} className="mapa-rotulo" aria-hidden="true">{externas[k] && <line x1={m.x} y1={m.y} x2={m.x+off[0]} y2={m.y+off[1]} />}<text x={m.x+off[0]} y={m.y+off[1]}>{k}</text></g>;
        })}
      </svg>
      <div className="mapa-detalhe">
        <label htmlFor={`${id}-estado`} className="lbl">Explore um estado</label>
        <select id={`${id}-estado`} value={selecionada} onChange={(e) => setSelecionada(e.target.value)}>{SIGLAS_UF.map((k) => <option key={k} value={k}>{UF_DADOS[k].nome} · {k}</option>)}</select>
        <div className="mapa-leitura" aria-live="polite" key={selecionada}><span>{u.regiao}</span><h3>{u.nome}</h3><b className="num" style={{color:governo}}><Num v={valor} fmt={n=>f(n)}/><small>%</small></b><p>{aprovacao?'Aprovação do governo nesta UF, calculada pela partida.':historico ? 'Votos válidos de Lula no 2º turno de 2026.' : 'Votos válidos projetados para o candidato do governo.'}</p>
          <div className="mapa-barra"><i style={{ width: `${valor}%`,background:governo }} /></div>
          {!historico && <small>{aprovacao?'Aprovação não equivale a intenção de voto.':`${valor >= 50 ? 'Governo à frente' : 'Oposição à frente'} nesta simulação`}</small>}
        </div>
        <div className="mapa-escala"><span>{aprovacao?'Menor aprovação':'Menos de 50%'}</span><i style={{background:`linear-gradient(90deg,${aprovacao?'var(--panel2)':oposicao},${governo})`}}/><span>{aprovacao?'Maior aprovação':'Mais de 50%'}</span></div>
        <p className="dim">{aprovacao?`${ganha} UFs com aprovação de pelo menos 50%.`:historico ? `Lula liderou em ${ganha} das 27 UFs em 2026.` : `Governo à frente em ${ganha} das 27 UFs. Resultado simulado.`}</p>
      </div>
    </div>
    <details className="help"><summary>Ver valores de todos os estados</summary><div className="mapa-tabela">{SIGLAS_UF.map((k) => <button key={k} onClick={() => setSelecionada(k)}><span>{UF_DADOS[k].nome}</span><b className="num">{f(uf[k])}%</b></button>)}</div></details>
    <p className="mapa-fonte">Contornos: IBGE, malha 2025 simplificada. Base eleitoral: TSE, 2026. {aprovacao?'Aprovação estadual é uma estimativa do modelo, não pesquisa real.':historico ? 'Dados históricos; não representam aprovação atual.' : 'As cores e os números acompanham a sua partida.'}</p>
  </figure>;
}

function Regioes({ uf, governo = "#E34B51" }: { uf: Record<string, number>; governo?:string }) {
  const r = porRegiao(uf);
  return (
    <div className="regioes">
      {REGIOES.map((g) => (
        <div key={g} className="regiao">
          <span>{g}</span>
          <div className="regiao-b"><i style={{ width: `${r[g]}%`, background:governo }} /><span className="meio" /></div>
          <b className={`num ${r[g] >= 50 ? 'up' : 'down'}`}>{f(r[g])}%</b>
        </div>
      ))}
    </div>
  );
}

function Duelo({ s, gov, nomeGov, nomeOpo, partidoOpo }: { s: EstadoJogo; gov: number; nomeGov: string; nomeOpo: string; partidoOpo: string }) {
  return (
    <div className="duelo">
      <div className="duelo-l">
        <Caricatura semente={`cand:${nomeGov}`} cor={P[s.partido]?.cor} humor={(gov - 50) / 10} tamanho={64} />
        <b>{nomeGov}</b><small>{s.partido}</small>
        <span className="num duelo-v" style={{color:identidadePolitica(s).governo}}>{f(gov)}%</span>
      </div>
      <span className="duelo-x">×</span>
      <div className="duelo-l">
        <Caricatura semente={`cand:${nomeOpo}`} cor={P[partidoOpo]?.cor} humor={(50 - gov) / 10} tamanho={64} />
        <b>{nomeOpo}</b><small>{partidoOpo}</small>
        <span className="num duelo-v" style={{color:identidadePolitica(s).oposicao}}>{f(100 - gov)}%</span>
      </div>
    </div>
  );
}

/** Aba País: a corrida de 2030, com pesquisas mensais e o mapa projetado pela última pesquisa. */
export function CorridaEleitoral({ s }: { s: EstadoJogo }) {
  const ps = s.pesquisas ?? [];
  if (s.urna) return null;
  if (!ps.length) return <section className="card">
    <div className="head"><h2>O Brasil, estado por estado</h2><span className="pill real">Base histórica · 2026</span></div>
    <p className="muted" style={{ fontSize: 14, marginBottom: 18 }}>Conheça o ponto de partida regional do modelo. A corrida eleitoral da sua partida aparece aqui a partir de julho de 2029.</p>
    <MapaUF uf={Object.fromEntries(SIGLAS_UF.map((k) => [k, UF_DADOS[k].esq2026]))} rotulo="Segundo turno presidencial de 2026" historico />
  </section>;
  const c = candidatos2030(s);
  const ult = ps[ps.length - 1];
  const uf = mapaEleitoral(s, ult.gov);
  return (
    <section className="card">
      <div className="head"><h2>Corrida de 2030</h2><span className="pill sim">pesquisa simulada · margem de 2 pontos</span></div>
      <p className="muted" style={{ fontSize: 13.5, marginBottom: 10 }}>2º turno, votos válidos. Eleição em {ELEICAO_MES - s.mes} {ELEICAO_MES - s.mes === 1 ? 'mês' : 'meses'}. {s.podeReeleger ? 'Você disputa a reeleição.' : `Você não pode concorrer ao terceiro mandato seguido (art. 14, §5º): o candidato do governo é ${c.candidato.nome}.`}</p>
      <Duelo s={s} gov={ult.gov} nomeGov={c.candidato.nome} nomeOpo={c.oponente.nome} partidoOpo={c.oponente.partido} />
      <GraficoPro serie={{ hist: ps.map((x) => x.gov), rotulo: `${c.candidato.nome} no 2º turno · faixa: empate técnico`, casas: 0, faixa: [48, 52], cor: identidadePolitica(s).governo, inicio: ps[0].mes }} altura={170} />
      <MapaUF uf={uf} rotulo="Projeção pela última pesquisa" {...identidadePolitica(s)} />
      <Regioes uf={uf} governo={identidadePolitica(s).governo} />
      <details className="help"><summary>Como funciona</summary><p>O mapa parte do resultado real do 2º turno de 2026 em cada estado (TSE) e soma a força do governo: aprovação dos últimos meses, crescimento, inflação e promessas cumpridas. Regiões onde os grupos que mais pesam ali (os mais pobres no Nordeste, o agro no Centro-Oeste, a classe média no Sudeste) aprovam você acima da média se inclinam a seu favor.</p></details>
    </section>
  );
}

/** Tela final: os dois turnos e o mapa do turno decisivo. */
export function ResultadoEleicao({ s }: { s: EstadoJogo }) {
  const u = s.urna;
  if (!u || !u.uf || !u.oponente) return null;
  const gov = u.turno2 ?? u.turno1;
  return (
    <div className="resultado-el">
      <div className="lbl">1º turno · 6 de outubro de 2030</div>
      <div className="turno1">
        <div><span>{u.candidato}</span><i style={{ width: `${u.turno1}%`, background: identidadePolitica(s).governo }} /><b className="num">{f(u.turno1)}%</b></div>
        <div><span>{u.oponente}</span><i style={{ width: `${u.opo1 ?? 0}%`, background: identidadePolitica(s).oposicao }} /><b className="num">{f(u.opo1 ?? 0)}%</b></div>
        <div><span>Outros candidatos</span><i style={{ width: `${100 - u.turno1 - (u.opo1 ?? 0)}%`, background: 'var(--dim)' }} /><b className="num">{f(100 - u.turno1 - (u.opo1 ?? 0))}%</b></div>
      </div>
      {u.turno2 != null && <><div className="lbl" style={{ marginTop: 10 }}>2º turno · 27 de outubro de 2030</div><Duelo s={s} gov={u.turno2} nomeGov={u.candidato!} nomeOpo={u.oponente} partidoOpo={u.oponentePartido ?? ''} /></>}
      <MapaUF uf={u.uf} rotulo={u.turno2 != null ? 'Resultado do 2º turno por estado' : 'Resultado do 1º turno por estado'} {...identidadePolitica(s)} />
      <Regioes uf={u.uf} governo={identidadePolitica(s).governo} />
      <p className="dim" style={{ fontSize: 12 }}>{gov >= 50 ? 'Vitória' : 'Derrota'} simulada pelo jogo, a partir do mapa real de 2026.</p>
    </div>
  );
}
