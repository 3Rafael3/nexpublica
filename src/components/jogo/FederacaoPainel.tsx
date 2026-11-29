'use client';
import {menosMovimento} from '@/components/ui/anima';
import {MapaRelevo} from './MapaRelevo';
import { useMemo, useState } from 'react';
import { Caricatura } from '@/components/ui/Caricatura';
import { realPorNome } from '@/engine/reais';
import { RETRATOS_GOVERNADORES } from '@/engine/governadores-retratos';
import { aprovacaoEstadual, estadoFederativo, identidadePolitica, TEMAS_FEDERATIVOS } from '@/engine/federacao';
import { perfilTerritorial, dadosTerritoriais, FONTES_TERRITORIAIS } from '@/engine/territorio';
import { UF_DADOS } from '@/engine/eleicao';
import { vagasAgenda } from '@/engine/gestao';
import { dataMes, f, type EstadoJogo } from '@/engine/jogo';
import type { TemaFederativo } from '@/engine/gestao-tipos';
import { MapaUF } from './Eleicao';

export type AcaoGovernador=(uf:string,acao:'ouvir'|'pactuar'|'concluir',tema:TemaFederativo,acordo?:number)=>string|undefined;
export default function FederacaoPainel({s,onAcao,ufInicial}:{s:EstadoJogo;onAcao:AcaoGovernador;ufInicial?:string}) {
  const [uf,setUf]=useState(ufInicial&&UF_DADOS[ufInicial]?ufInicial:'SP'),[tema,setTema]=useState<TemaFederativo>('saude'),[aviso,setAviso]=useState('');
  const perfil=perfilTerritorial(uf),observado=dadosTerritoriais(uf);const dados=useMemo(()=>aprovacaoEstadual(s),[s]);const d=dados[uf],gov=d.governador,e=estadoFederativo(s,uf),cor=identidadePolitica(s);
  const mapa=Object.fromEntries(Object.entries(dados).map(([k,v])=>[k,v.valor]));
  const programas=(s.propostas??[]).filter(p=>p.medida.ufAlvo===uf&&(s.vig.some(v=>v.id===p.medida.id)||s.gestao?.projetos.some(x=>x.medida===p.medida.id&&x.fase!=='encerrado')));
  const agir=(acao:'ouvir'|'pactuar'|'concluir',id?:number)=>setAviso(onAcao(uf,acao,tema,id)??'Decisão registrada. Os efeitos e compromissos foram atualizados.');
  const semAgenda=vagasAgenda(s)<=0||!!s.fim;
  return <section className="card federacao-painel" aria-label="Aprovação e governadores por estado" style={{['--cor-governo' as string]:cor.governo}}>
    <div className="head"><h2>Aprovação em cada estado</h2><span className="pill sim">Simulação · {dataMes(s.mes)}</span></div>
    <p className="muted">{s.nome} · {s.partido}. Selecione uma UF para entender a avaliação e conversar com seu governo.</p>
    <div className="rotina-acoes"><button className="btn ghost" onClick={()=>document.getElementById('motivos-aprovacao-uf')?.scrollIntoView({behavior:menosMovimento()?'auto':'smooth',block:'start'})}>Entender a aprovação</button><button className="btn ghost" onClick={()=>document.getElementById('conversa-governador-uf')?.scrollIntoView({behavior:menosMovimento()?'auto':'smooth',block:'start'})}>Conversar com {gov.nome}</button></div>
    <MapaRelevo valores={mapa} uf={uf} onSelecionar={k=>{setUf(k);setAviso('');}} />
    <MapaUF uf={mapa} rotulo="Aprovação estadual da sua partida" natureza="aprovacao" {...cor} governo="var(--ouro)" estadoSelecionado={uf} onSelecionar={k=>{setUf(k);setAviso('');}} />
    <section className="uf-resumo" key={`resumo:${uf}`} aria-label={`Agenda territorial de ${UF_DADOS[uf].nome}`}><header><span className="lbl">Em foco / {uf}</span><h3>O que está na agenda do estado.</h3></header><div className="uf-resumo-indices"><div><span>Prioridade educacional</span><b>{f(perfil.necessidades.educacao,0)}<small> / 100</small></b></div><div><span>Prioridade de infraestrutura</span><b>{f(perfil.necessidades.infraestrutura,0)}<small> / 100</small></b></div><div><span>Acordos técnicos em andamento</span><b>{e.acordos.filter(a=>a.concluido==null).length}</b></div></div><p className="dim">Prioridades são índices do modelo derivados do Censo 2022, não indicadores oficiais de desempenho.</p><h4>Programas federais direcionados</h4>{programas.length?<ul>{programas.map(p=><li key={p.medida.id}><b>{p.medida.n}</b><span>{s.vig.some(v=>v.id===p.medida.id)?'Em vigor · efeitos conforme a maturação do programa':'Em tramitação · ainda sem efeitos'}</span></li>)}</ul>:<p className="muted">Nenhum programa próprio direcionado a esta UF em vigor ou em tramitação. Medidas nacionais também podem afetar o estado.</p>}<p className="dim">O registro de um programa não representa obra ou serviço entregue.</p></section>
    <div className="estado-explicacao" id="motivos-aprovacao-uf" key={`motivos:${uf}`}>
      <h3>Por que {UF_DADOS[uf].nome} aprova {f(d.valor)}%?</h3>
      <p className="muted">Base de 40 pontos, mais as contribuições abaixo. A média das 27 UFs, ponderada pelo eleitorado, coincide com a aprovação nacional.</p>
      <dl className="fatores-uf">{d.fatores.filter(x=>Math.abs(x.valor)>=.005).map(x=><div key={x.id}><dt>{x.nome}</dt><dd>{x.valor>=0?'+':'−'}{f(Math.abs(x.valor),2)} p.p.</dd></div>)}</dl>
      <p className="dim">Contribuições exibidas com arredondamento de duas casas decimais.</p>
      <h3>Base estadual observada · Censo 2022</h3><dl className="fatores-uf"><div><dt>Pessoas de 15 anos ou mais alfabetizadas</dt><dd>{f(observado.alfabetizacao,2)}%</dd></div><div><dt>Domicílios com rede geral, pluvial ou fossa ligada à rede</dt><dd>{f(observado.esgotoRede,2)}%</dd></div></dl><p><a href={FONTES_TERRITORIAIS.alfabetizacao.url} target="_blank" rel="noreferrer">IBGE / SIDRA 9543 ↗</a> · <a href={FONTES_TERRITORIAIS.esgotoRede.url} target="_blank" rel="noreferrer">IBGE / SIDRA 6805 ↗</a></p><p className="muted">Referência 2022, consulta em 3/11/2026. São bases históricas, não retratos atualizados do estado durante o mandato. Ausência de ligação à rede não prova inadequação de fossas individuais nem informa tratamento de esgoto.</p><h3>Como os dados entram no cenário</h3><p>Prioridade educacional: {f(perfil.necessidades.educacao)}/100 = 35 + 3 × taxa de não alfabetização. Infraestrutura: {f(perfil.necessidades.infraestrutura)}/100 = 30 + 0,65 × proporção sem ligação à rede. Índices limitados a 20–90 são escolhas do modelo, não indicadores oficiais.</p><p className="dim">Saúde mantém prioridade neutra 60/100 e capacidade de execução mantém parâmetro neutro 65/100. Estas bases não mensuram saúde clínica ou capacidade administrativa; retiramos a variação arbitrária por UF. Resposta local a programas é limitada a três pontos e não significa obra entregue.</p><h3>Como buscar uma melhora</h3><ul className="dicas-uf">{(d.dicas.length?d.dicas:['Mantenha os compromissos em dia e acompanhe emprego, preços e resultados das medidas.']).map(x=><li key={x}>{x}</li>)}</ul>
      <p className="dim">Recomendações do modelo. Nenhuma ação garante aumento de aprovação ou vitória eleitoral.</p>
    </div>
    <div className="governador-ficha" id="conversa-governador-uf" key={`governador:${uf}`}>
      {RETRATOS_GOVERNADORES[uf] ? <span className="rosto-real" style={{width:76,height:76}}><img src={RETRATOS_GOVERNADORES[uf]} width={76} height={76} alt={`Caricatura 3D de ${gov.nome}`} loading="lazy" decoding="async" /></span> : <Caricatura semente={`gov:${gov.nome}`} fem={gov.fem} tamanho={76} />}
      <div><span className="lbl">{gov.cargo} · {uf}</span><h3>{gov.nome}</h3><b>{gov.partido}</b><p className="dim">Eleito em 2026 · mandato a partir de 6/1/2027. {!RETRATOS_GOVERNADORES[uf]&&!realPorNome(gov.nome)&&'Avatar provisório; caricatura individual ainda em preparação.'}</p></div>
    </div>
    <div className="dialogo-governador"><span className="lbl">Diálogo simulado · não é declaração real</span><p>“{e.acordos.some(a=>a.concluido==null&&s.mes>a.prazo)?'Precisamos concluir o compromisso que ficou pendente. Um novo anúncio não resolve o atraso.':e.relacao>=60?'Podemos construir uma agenda comum, com responsabilidades e acompanhamento.':'Precisamos discutir prioridades do estado e estabelecer compromissos concretos.'}”</p></div>
    <p>Relação institucional simulada: <b>{f(e.relacao,0)}/100</b>. Influência sobre a bancada é limitada; parlamentares mantêm decisão própria.</p>
    <div className="acoes-governador">
      <label>Tema da cooperação<select value={tema} onChange={ev=>setTema(ev.target.value as TemaFederativo)}>{Object.entries(TEMAS_FEDERATIVOS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <button className="btn ghost" disabled={semAgenda||s.cp<2||e.ultimaConversa===s.mes} onClick={()=>agir('ouvir')}>Ouvir demandas · 2 CP</button>
      <button className="btn gold" disabled={semAgenda||s.cp<5||e.ultimaConversa===s.mes||e.acordos.some(a=>a.concluido==null)} onClick={()=>agir('pactuar')}>Firmar acordo técnico · 5 CP</button>
    </div>
    <p className="dim">Cada ação ocupa um compromisso da agenda estratégica. O acordo organiza cooperação técnica e não autoriza repasses nem executa obras. A entrega exige outra ação em uma rodada posterior.</p>
    {e.acordos.map(a=><div className="acordo-uf" key={a.id}><div><b>{TEMAS_FEDERATIVOS[a.tema]}</b><small>{a.concluido!=null?`Concluído em ${dataMes(a.concluido)}`:`Prazo: ${dataMes(a.prazo)}${s.mes>a.prazo?' · atrasado':''}`}</small></div>{a.concluido==null&&<button className="btn ghost sm" disabled={semAgenda||s.cp<4||s.mes<=a.mes} onClick={()=>agir('concluir',a.id)}>Concluir plano técnico · 4 CP</button>}</div>)}
    {aviso&&<p role="status" className="decidido">{aviso}</p>}
    <details className="help"><summary>Dados e limites desta simulação</summary><p>Nomes, partidos e eleição: TSE, corte de 2/11/2026. Aprovação, pesos regionais, relação institucional e diálogos são parâmetros e acontecimentos simulados. O resultado de 2026 informa apenas uma afinidade histórica; não é usado como aprovação atual.</p><a href={gov.fonte} target="_blank" rel="noreferrer">Consultar base oficial do TSE ↗</a></details>
  </section>;
}
