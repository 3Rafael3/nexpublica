'use client';
import {menosMovimento} from '@/components/ui/anima';
import { boletim } from '@/engine/informacao';
import { identidadePolitica } from '@/engine/federacao';
import { vagasAgenda } from '@/engine/gestao';
import { Spark } from '@/components/ui/basicos';
import { f, type EstadoJogo } from '@/engine/jogo';

/** Atalhos de leitura: os valores e as séries vêm do estado real desta partida. */
export function PulsoMandato({ s, irPara }: { s: EstadoJogo; irPara: (aba: string) => void }) {
  const info=boletim(s);
  const indicadores = [
    { nome:'Aprovação',valor:s.op.aprov,hist:s.hist.aprov,bom:1,aba:'pais',unidade:'%' },
    { nome:'Intenção de voto',valor:info.intencao?.gov??null,hist:[],bom:0,aba:'pais',unidade:'% válidos' },
    { nome:'Confiança no governo',valor:info.confianca,hist:[],bom:0,aba:'pais',unidade:'/100' },
  ];
  return <section className="pulso-mandato" aria-label="Indicadores da sua partida">
    {indicadores.map((k) => {
      const anterior = k.hist.length > 1 ? k.hist[k.hist.length - 2] : null;
      const delta = anterior === null || k.valor===null ? null : k.valor - anterior;
      const classe = delta === null || Math.abs(delta) < 0.05 ? 'muted' : delta * k.bom > 0 ? 'up' : 'down';
      return <button className="pulso-card" key={k.nome} onClick={() => irPara(k.aba)}>
        <span className="lbl">{k.nome}</span>
        <span className="pulso-valor" style={k.nome==='Aprovação'?{color:identidadePolitica(s).governo}:undefined}><b className="num">{k.valor===null?'Sem pesquisa':f(k.valor)}</b><small>{k.unidade}</small></span>
        <span className={`pulso-delta ${classe}`}>{delta === null ? k.nome==='Intenção de voto'?(info.intencao?'Pesquisa datada no observatório':'Ainda não divulgada'):k.nome==='Confiança no governo'?'Índice retrospectivo':'Avaliação corrente' : Math.abs(delta) < 0.05 ? 'Sem variação no mês' : `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${f(Math.abs(delta))} p.p. no mês`}</span>
        <Spark dados={k.hist} />
        <span className="pulso-link">Entender o indicador <span aria-hidden="true">↗</span></span>
      </button>;
    })}
  </section>;
}

export function AgendaMandato({ s, onCatalogo, irPara }: { s: EstadoJogo; onCatalogo: () => void; irPara: (aba: string) => void }) {
  const crise = !!s.ev && s.evRes == null;
  const pendencias = s.autografos.length + s.indicacoes.length;
  const assinou = (s.gestao?.despachos.some(d=>d.mes===s.mes)??false) || !!s.medida;
  const focar = (id: string) => {
    const el = document.getElementById(id);
    if (el) { el.scrollIntoView({ behavior: menosMovimento() ? 'auto' : 'smooth', block: 'center' }); el.focus({ preventScroll: true }); }
  };
  const passos = [
    { n: '01', t: 'Acontecimentos', d: crise ? 'Sua resposta é necessária' : s.ev ? 'Resposta registrada' : 'Nenhuma resposta pendente', feito: !crise, acao: () => focar('decisao-crise') },
    { n: '02', t: 'Despachos', d: assinou ? 'Acompanhe a tramitação' : 'Escolha sua prioridade', feito: assinou, acao: vagasAgenda(s)>0?onCatalogo:()=>irPara('congresso') },
    { n: '03', t: 'Na sua mesa', d: pendencias ? `${pendencias} ${pendencias === 1 ? 'decisão pendente' : 'decisões pendentes'}` : 'Nenhuma decisão pendente', feito: !pendencias, acao: () => focar('mesa-presidente') },
    { n: '04', t: 'Resultados', d: 'Veja como o país reage', feito: false, acao: () => irPara('pais') },
  ];
  const titulo = crise ? 'O país espera sua resposta.' : pendencias ? 'Há decisões na sua mesa.' : !assinou ? 'Qual será a prioridade deste mês?' : 'Sua agenda está em andamento.';
  const descricao = crise ? s.ev!.t : pendencias ? 'Confira os projetos e as indicações antes de avançar.' : !assinou ? 'Compare os efeitos, articule o apoio e escolha o que assinar.' : 'Acompanhe a tramitação e revise os indicadores antes de encerrar o mês.';
  const acao = crise ? () => focar('decisao-crise') : pendencias ? () => focar('mesa-presidente') : !assinou ? onCatalogo : () => irPara('pais');
  return <section className="agenda-mandato" aria-labelledby="agenda-titulo">
    <div className="agenda-cab">
      <div><span className="lbl">Sua agenda no Planalto</span><h2 id="agenda-titulo">{titulo}</h2><p>{descricao}</p></div>
      <button className="btn gold" onClick={acao}>{crise ? 'Responder agora' : pendencias ? 'Ver decisões' : !assinou ? 'Escolher medida' : 'Revisar o país'}<span aria-hidden="true">→</span></button>
    </div>
    <div className="agenda-passos">{passos.map((p) => <button key={p.n} onClick={p.acao} className={p.feito ? 'feito' : ''} disabled={(p.n === '01' && !s.ev) || (p.n === '03' && !pendencias)}>
      <span className="agenda-n" aria-hidden="true">{p.feito ? '✓' : p.n}</span><span><b>{p.t}</b><small>{p.d}</small></span>
    </button>)}</div>
  </section>;
}
