'use client';
import NegociacaoTexto from './NegociacaoTexto';
import { useEffect,useState } from 'react';
import { SIGLAS_UF } from '@/engine/eleicao';
import { perfilTerritorial, temaDaMedida } from '@/engine/territorio';
import { M } from '@/engine/dados';
import { dataMes, f, type EstadoJogo } from '@/engine/jogo';
import { CAPACIDADE_AGENDA, gestaoDoMandato, vagasAgenda } from '@/engine/gestao';

export function RotinaPresidencial({s,onMedidas,onEstados,onCongresso}:{s:EstadoJogo;onMedidas:()=>void;onEstados:()=>void;onCongresso:()=>void}) {
  const g=gestaoDoMandato(s),vagas=vagasAgenda(s),atividades=g.agenda.mes===s.mes?g.agenda.atividades:[];
  return <section className="card rotina-presidencial" aria-label="Agenda estratégica do presidente"><div className="head"><h2>Sua capacidade de governo</h2><span className="pill">{vagas}/{CAPACIDADE_AGENDA} compromissos livres</span></div>
    <p>Distribua sua agenda entre despachos, articulação legislativa e diálogo federativo. Compromissos não usados não se acumulam.</p>
    <div className="agenda-capacidade" aria-label={`${vagas} compromissos disponíveis`}>{Array.from({length:CAPACIDADE_AGENDA},(_,i)=><span key={i} className={i<CAPACIDADE_AGENDA-vagas?'ocupado':''}/>)}</div>
    <div className="rotina-acoes"><button className="btn gold" onClick={onMedidas} disabled={!vagas}>Preparar despacho</button><button className="btn ghost" onClick={onEstados}>Conversar com governadores</button><button className="btn ghost" onClick={onCongresso}>Acompanhar projetos</button></div>
    {atividades.length>0&&<ol>{atividades.map((a,i)=><li key={i}>{a.descricao}</li>)}</ol>}
    <details className="help"><summary>O que ocupa a agenda?</summary><p>Despachar uma medida, protocolar projeto, solicitar parecer, articular pauta, votar uma etapa e agir com governadores ocupam um compromisso. A capacidade é uma regra de jogabilidade, não um limite legal de assinaturas. Crises, sanções e controles mantêm seus próprios ritos e custos.</p></details>
  </section>;
}

export function ProjetosEmCurso({s,onAcao,onSancao,foco}:{foco?:string;s:EstadoJogo;onAcao:(id:string,acao:'parecer'|'pauta'|'substitutivo'|'votar'|`consulta:${string}`|`texto:${string}`)=>Promise<string|undefined>;onSancao?:(n:number)=>void}) {
  const [uf,setUf]=useState('SP');const [aviso,setAviso]=useState(''),[ocupado,setOcupado]=useState(false);const projetos=gestaoDoMandato(s).projetos;
  useEffect(()=>{if(foco)document.getElementById(`projeto-${foco}`)?.scrollIntoView({block:'start'});},[foco]);
  const agir=async(id:string,acao:'parecer'|'pauta'|'substitutivo'|'votar'|`consulta:${string}`|`texto:${string}`)=>{setOcupado(true);try{setAviso(await onAcao(id,acao)??'Etapa registrada.');}finally{setOcupado(false);}};
  return <section className="card projetos-curso" aria-label="Projetos persistentes do governo"><div className="head"><h2>Projetos em tramitação</h2><span className="pill">{projetos.filter(p=>p.fase!=='encerrado').length} em andamento</span></div>
    <p className="muted">Cada Casa decide em seu próprio momento. Os votos só são calculados ao realizar a etapa, com o apoio político daquele mês.</p>
    {!projetos.length&&<p>Protocole um PL, PLP ou PEC pelo Gabinete. A proposta continuará aqui entre as rodadas, sem produzir efeitos antes da conclusão do rito.</p>}
    {[...projetos].reverse().map(p=>{const m=M[p.medida],bloqueado=ocupado||!!s.fim||vagasAgenda(s)<=0||s.mes<p.prontoEm;const autografo=s.autografos.find(a=>a.medida===p.medida);return <article key={p.id} id={`projeto-${p.id}`} data-foco={p.id===foco} className="projeto-persistente"><div className="head"><h3>{m.n}</h3><span className="pill">{m.tipo}</span></div><p>{p.fase==='encerrado'?p.desfecho==='aprovado'?m.tipo==='PEC'?'Promulgada pelas Mesas':'Aprovado nas duas Casas':'Rejeitado':`${p.casa==='camara'?'Câmara dos Deputados':'Senado Federal'} · ${p.fase==='comissao'?'exame em comissão':`plenário${m.tipo==='PEC'?` · ${p.turno}º turno`:''}`}${p.retorno?' · retorno do texto alterado':''}`}</p>
      {p.fase!=='encerrado'&&<details className="help"><summary>Interesses e consulta programática</summary><p>A ideologia partidária continua pesando, e a sensibilidade fiscal de cada partido reduz a disposição diante de despesa sem compensação. Necessidades territoriais do cenário alteram a disposição de cada bancada; a consulta exige compatibilidade com o tema principal e nunca garante votos. Não autoriza emendas nem repasses.</p><p>Tema principal: {temaDaMedida(m)??'sem despesa temática'}. Consultas: {(p.consultasUF??[]).join(', ')||'nenhuma'}.</p><label>Bancada estadual<select value={uf} onChange={e=>setUf(e.target.value)}>{SIGLAS_UF.map(k=><option key={k} value={k}>{k} · prioridade {temaDaMedida(m)?perfilTerritorial(k).necessidades[temaDaMedida(m)!]:0}/100</option>)}</select></label><button className="btn ghost" disabled={bloqueado||s.cp<3} onClick={()=>void agir(p.id,`consulta:${uf}`)}>Consultar bancada · 3 CP e 1 agenda</button></details>}{p.fase!=='encerrado'&&<NegociacaoTexto key={p.medida} m={m} disabled={bloqueado||s.cp<4||!!p.retorno||!!p.textos?.some(t=>t.casa===p.casa)} onAceitar={a=>void agir(p.id,`texto:${a}`)}/>}<details className="help"><summary>Versões negociadas · {p.textos?.length??0}</summary>{p.textos?.map((t,i)=><p key={i}>{dataMes(t.mes)} · {t.casa}: {t.depois}</p>)}</details>{autografo&&onSancao&&<button className="btn gold" onClick={()=>onSancao(autografo.n)}>Decidir sanção ou veto</button>}
      {p.fase!=='encerrado'&&<><p className="dim">{s.mes<p.prontoEm?`Próxima etapa a partir de ${dataMes(p.prontoEm)}.`:'Etapa disponível; calendário, capital político e pauta ainda precisam permitir a ação.'}</p><div className="projeto-acoes">
        {p.fase==='comissao'?<button className="btn ghost" disabled={bloqueado||s.cp<2} onClick={()=>void agir(p.id,'parecer')}>Solicitar parecer · 2 CP</button>:<>
          {!p.pautado&&<button className="btn ghost" disabled={bloqueado||s.cp<4} onClick={()=>void agir(p.id,'pauta')}>Articular pauta · 4 CP</button>}
          {p.casa==='senado'&&!p.revisado&&<button className="btn ghost" disabled={bloqueado} onClick={()=>void agir(p.id,'substitutivo')}>Negociar alteração de texto</button>}
          <button className="btn gold" disabled={bloqueado||!p.pautado} onClick={()=>void agir(p.id,'votar')}>Acompanhar votação desta etapa</button>
        </>}
      </div></>}
      <details className="help"><summary>Histórico · {p.historico.length} registros</summary><ol>{p.historico.map((e,i)=><li key={i}><b>{dataMes(e.mes)} · {e.nome}</b><p>{e.r?`${e.r.sim} sim · ${e.r.nao} não · ${e.r.abst} abstenções · ${e.r.ausentes} ausentes`:e.txt}</p></li>)}</ol></details>
    </article>;})}
    {aviso&&<p className="decidido" role="status">{aviso}</p>}
    <details className="help"><summary>Como o rito é representado</summary><p>Comissões e interstícios são condensados em rodadas mensais. O parecer representa o exame técnico; não é uma votação nominal de comissão. A articulação libera a etapa na simulação, sem garantir aprovação. Alterações negociadas no Senado retornam à Câmara; PEC exige dois turnos em cada Casa e não vai à sanção.</p></details>
  </section>;
}
