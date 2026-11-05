'use client';
import { useEffect, useState } from 'react';
import { Caricatura } from '@/components/ui/Caricatura';
import { PASTAS } from '@/engine/dados';
import { configDaMinuta, contextoGabinete, fioDaConversa, type ConsultaGabinete } from '@/engine/gabinete-ia';
import { dataMes, type EstadoJogo } from '@/engine/jogo';
import { NOME_DESPESA, NOME_RECEITA } from '@/engine/economia';
import { montarPropria } from '@/engine/propria';
import { moedaBilhoes } from '@/lib/valores';

interface Props {
  compacto?:boolean;
  s: EstadoJogo; mandato: string; local?: boolean; contextoMensal?:string;
  onConsultar: (pedido: string, anterior?: string) => Promise<string | undefined>;
  onRecuperar: () => Promise<string | undefined>;
  onEncaminhar: (id: string, indice: number) => string | undefined;
  onArquivar: (id: string) => void;
}
const POSICAO = {favoravel: 'Favorável', ressalvas: 'Com ressalvas', contrario: 'Contrário'};
const VIABILIDADE = {viavel: 'Minutas preparadas', parcial: 'Representação parcial', inviavel: 'Não recomendada', esclarecer: 'Precisa de esclarecimentos'};
const EXEMPLOS = ['Quero ampliar o SUS com R$ 20 bilhões por ano, sem elevar o IR. Compare alternativas de financiamento.',
  'Crie um plano de educação e infraestrutura para o Nordeste, com implantação gradual e custos claros.',
  'Quero reduzir o IOF. O que perco em arrecadação e qual instrumento devo usar?'];

export default function GabineteGenerativo({s, mandato, local, contextoMensal, onConsultar, onRecuperar, onEncaminhar, onArquivar,compacto}: Props) {
  const [pedido, setPedido] = useState(''), [selecionada, setSelecionada] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false), [aviso, setAviso] = useState('');
  const [anterior, setAnterior] = useState<string | undefined>(), [confirmar, setConfirmar] = useState<number | null>(null);
  const [filtro, setFiltro] = useState('todos');
  const [mostrarParecer,setMostrarParecer]=useState(false);
  const consultas = s.gabineteIA ?? [], consulta = consultas.find(c => c.id === selecionada) ?? consultas[0];
  const obsoleta = !!consulta && consulta.contexto !== contextoGabinete(s);
  useEffect(() => { try { setPedido(localStorage.getItem(`republica-gabinete-v1:${mandato}`) ?? ''); } catch {} }, [mandato]);
  const escrever = (texto: string) => {setPedido(texto);try {localStorage.setItem(`republica-gabinete-v1:${mandato}`, texto);}catch {}};
  const consultar = async (e: React.FormEvent) => {
    e.preventDefault(); if (ocupado || local) return;
    setOcupado(true); setAviso(''); setConfirmar(null);
    try { const erro = await onConsultar(pedido, anterior); if (erro) setAviso(erro); else {setSelecionada(null);setAnterior(undefined);setMostrarParecer(true);} }
    catch {setAviso('A conexão foi interrompida. Seu texto foi preservado. Use “Recuperar última análise” antes de tentar novamente.');}
    finally {setOcupado(false);}
  };
  const recuperar = async () => {setOcupado(true);setAviso('');try {const erro = await onRecuperar();if(erro)setAviso(erro);else {setSelecionada(null);setMostrarParecer(true);}}catch{setAviso('Não foi possível recuperar. Verifique sua conexão.');}finally{setOcupado(false);}};
  const continuar=(c:ConsultaGabinete,proposta:string)=>{setAnterior(c.id);escrever(proposta.slice(0,10000));setAviso(proposta.length>10000?'O rascunho foi limitado a 10.000 caracteres. Revise antes de enviar.':'');document.getElementById('pedido-gabinete')?.focus();};
  const revisar = (c: ConsultaGabinete) => {setAnterior(c.id);escrever(`Reveja a proposta anterior considerando o estado atual do mandato. ${c.pedido}`);document.getElementById('pedido-gabinete')?.focus();};
  return <section className={`gabinete-generativo ${compacto?'gg-compacto':''}`} id="assessoria-presidencial" aria-labelledby="titulo-gabinete-ia">
    <header className="gg-abertura"><div><span className="lbl">Presidência da República · assessoria</span><h2 id="titulo-gabinete-ia">A sua ideia.<br/><em>À mesa do governo.</em></h2><p>Escreva o que você quer fazer. Ouça seu gabinete, ajuste o plano e decida o próximo passo.</p></div><span className="gg-selo" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor"><path d="M7 37h34M10 34V20h28v14M7 18h34M14 18a10 10 0 0 1 20 0M16 23v8M24 23v8M32 23v8M24 4v4"/></svg>CONSELHO<br/>DE GOVERNO</span></header>
    <div className="gg-passos" aria-label="Etapas"><span><b>01</b> Você propõe</span><span><b>02</b> O gabinete analisa</span><span><b>03</b> Você decide</span></div>
    <form onSubmit={consultar} className="gg-redacao" aria-busy={ocupado}>
      <label htmlFor="pedido-gabinete">Qual é a sua proposta, presidente?</label>
      {anterior && <div className="gg-discussao"><span>Revisando uma discussão anterior</span><button type="button" onClick={()=>setAnterior(undefined)}>Começar outro assunto</button></div>}
      {contextoMensal&&<button type="button" className="gg-tema-mensal" disabled={ocupado||pedido.includes(contextoMensal)} onClick={()=>escrever(pedido.trim()?`${pedido}\n\n${contextoMensal}`:contextoMensal)}>{pedido.trim()?'Acrescentar o tema do mês ao rascunho':'Usar o tema deste mês'} ↗</button>}
      <textarea id="pedido-gabinete" value={pedido} onChange={e=>escrever(e.target.value)} minLength={10} maxLength={10000} rows={compacto?3:5} placeholder="Descreva a mudança, quem será atendido, onde e quanto pretende investir. Você também pode pedir alternativas e fazer perguntas aos ministros." disabled={ocupado||!!s.fim}/>
      <div className="gg-redacao-rodape"><span>{pedido.length.toLocaleString('pt-BR')} / 10.000 caracteres</span><button className="btn gold" type="submit" disabled={ocupado||local||!!s.fim||pedido.trim().length<10}>{ocupado?'Gabinete em reunião…':anterior?'Pedir nova rodada de pareceres':'Analisar minha ideia'}<span aria-hidden="true">↗</span></button></div>
      {ocupado && <p className="gg-status" role="status">Analisando custos, competência e impactos. A reunião pode levar alguns minutos. Nenhuma medida será tomada automaticamente.</p>}
      <details className="gg-exemplos"><summary>Precisa de um ponto de partida?</summary><div>{EXEMPLOS.map(t=><button key={t} type="button" disabled={ocupado} onClick={()=>{escrever(t);document.getElementById('pedido-gabinete')?.focus();}}>{t}</button>)}</div></details>
      <p className="gg-nota">{local?'A IA funciona em mandatos salvos na sua conta. A prévia local não faz chamadas pagas.':'Até 30 análises por conta por dia. Pareceres gerados por IA são falas simuladas e podem conter imprecisões.'}</p>
    </form>
    {aviso && <p className="erro" role="alert">{aviso}</p>}
    {!local && <button className="gg-recuperar" onClick={recuperar} disabled={ocupado}>Recuperar última análise sem gerar novamente</button>}
    {consultas.length>0 && <nav className="gg-historico" aria-label="Discussões do gabinete">{consultas.map(c=><button key={c.id} aria-expanded={consulta?.id===c.id&&mostrarParecer} onClick={()=>{setMostrarParecer(consulta?.id===c.id?!mostrarParecer:true);setSelecionada(c.id);setConfirmar(null);setFiltro('todos');}}><small>{dataMes(c.mes)}{c.arquivada?' · arquivada':''}</small>{c.analise.titulo}</button>)}</nav>}
    {consulta && mostrarParecer && <div className="gg-parecer" key={consulta.id}>
      <div className="fio-gabinete" aria-label="Conversa com o gabinete">{fioDaConversa(consultas,consulta).slice(0,-1).map(c=><details key={c.id}><summary>{dataMes(c.mes)} · {c.analise.titulo}</summary><p><b>Você:</b> {c.pedido}</p><p><b>Gabinete:</b> {c.analise.resumo}</p></details>)}<article className="fala-presidente"><span className="lbl">Você · pedido em análise</span><p>{consulta.pedido}</p></article></div><header className="gg-documento"><span className="lbl">Parecer do gabinete · {dataMes(consulta.mes)}</span><span className="pill">{VIABILIDADE[consulta.analise.viabilidade]}</span><h3>{consulta.analise.titulo}</h3><p>{consulta.analise.resumo}</p><small>Gerado com {consulta.modelo} · nomes e nomeações do cenário · falas ficcionais</small></header>
      <a className="gg-atalho" href="#gg-minutas">Ir às minutas para decidir <span aria-hidden="true">↓</span></a>
      {obsoleta && <p className="gg-alerta">O mandato mudou depois desta reunião. Peça pareceres atualizados antes de encaminhar uma minuta.<button className="btn ghost" onClick={()=>revisar(consulta)} disabled={ocupado}>Atualizar pareceres</button></p>}
      <details className="gg-pedido"><summary>Ler seu pedido original</summary><p>{consulta.pedido}</p></details>
      <p className="gg-justificativa">{consulta.analise.justificativa}</p>
      <div className="gg-filtros" role="group" aria-label="Filtrar pareceres">{[['todos','Todos os pareceres'],['favoravel','Favoráveis'],['ressalvas','Com ressalvas'],['contrario','Contrários']].map(([id,n])=><button key={id} aria-pressed={filtro===id} onClick={()=>setFiltro(id)}>{n}</button>)}</div>
      <div className="gg-ministros">{consulta.analise.pareceres.filter(p=>filtro==='todos'||p.posicao===filtro).map((p,i)=>{
        const pasta=PASTAS.find(x=>x.id===p.pasta),titular=consulta.titulares?.find(x=>x.pasta===p.pasta);
        return <details className={`gg-ministro ${p.posicao}`} key={p.pasta}><summary><header>{titular?<Caricatura semente={`min:${titular.nome}`} fem={titular.fem} tamanho={46}/>:<span className="gg-agu" aria-hidden="true">{p.pasta==='agu'?'AGU':String(i+1).padStart(2,'0')}</span>}<div><h4>{pasta?.nome??'Advocacia-Geral da União'}</h4><span>{titular?`${titular.nome} · ${titular.partido}`:'Análise institucional simulada'}</span></div><b>{POSICAO[p.posicao]}</b></header><span className="gg-abrir-parecer">Ler parecer e condições <span aria-hidden="true">+</span></span></summary><p>{p.analise}</p><div className="gg-condicao"><b>Condição para avançar</b><p>{p.condicao}</p><button className="btn ghost sm" disabled={ocupado||!!s.fim} onClick={()=>continuar(consulta,`Quero negociar com a pasta ${pasta?.nome??'AGU'} a seguinte condição: ${p.condicao}. Apresente uma contraproposta executável, custos, concessões e alternativas. Pedido original: ${consulta.pedido}`)}>Negociar esta condição →</button></div></details>;
      })}</div>
      <div className="gg-contexto">{[['Premissas',consulta.analise.premissas],['Riscos e contrapartidas',consulta.analise.riscos],['Pontos a esclarecer',consulta.analise.perguntas]].filter(([,itens])=>(itens as string[]).length).map(([titulo,itens])=><details key={titulo as string}><summary>{titulo as string} · {(itens as string[]).length}</summary><ul>{(itens as string[]).map((t,i)=><li key={i}>{t}</li>)}</ul></details>)}</div>
      <div className="gg-minutas" id="gg-minutas"><div className="gg-minutas-titulo"><span className="lbl">A decisão continua sendo sua</span><h3>Da ideia ao rito.</h3><p>Cada minuta exige uma decisão própria. Protocolar um projeto inicia a tramitação; os efeitos dependem da conclusão do processo.</p></div>
      {consulta.analise.componentes.map((c,i)=>{
        let erro='',cfg:ReturnType<typeof configDaMinuta>|undefined;
        try{cfg=configDaMinuta(c,s);}catch(e){erro=e instanceof Error?e.message:'Minuta indisponível';}
        const saldo=c.gastos.reduce((a,g)=>a+g.delta,0),encaminhada=consulta.encaminhados.find(e=>e.indice===i);
        const semEfeito=!c.revoga&&!c.gastos.some(g=>g.delta!==0)&&!c.tributos.some(t=>t.delta!==0);
        const avisos=cfg?montarPropria(cfg,'previa-ia').avisos:[];
        return <article className="gg-minuta" key={i}><div className="gg-minuta-head"><span className="gg-numero">{String(i+1).padStart(2,'0')}</span><div><span className="pill">{cfg?.tipo??c.instrumento}{c.uf?` · ${c.uf}`:''}</span><h4>{c.titulo}</h4></div></div><p>{c.justificativaRito}</p>{cfg&&cfg.tipo!==c.instrumento&&<p className="gg-alerta">O motor ajustou o instrumento sugerido de {c.instrumento} para {cfg.tipo} para respeitar a competência.</p>}
          <dl className="gg-custo"><div><dt>Ampliação anual de despesas</dt><dd>{moedaBilhoes(c.gastos.reduce((a,g)=>a+Math.max(0,g.delta),0)/100*s.econ.pibNominal)}</dd></div><div><dt>Cortes anuais propostos</dt><dd>{moedaBilhoes(c.gastos.reduce((a,g)=>a+Math.max(0,-g.delta),0)/100*s.econ.pibNominal)}</dd></div><div><dt>Saldo da despesa · antes dos tributos</dt><dd>{moedaBilhoes(saldo/100*s.econ.pibNominal)}</dd><small>{saldo.toLocaleString('pt-BR',{maximumFractionDigits:3})} p.p. do PIB/ano</small></div></dl>
          {c.gastos.length>0&&<ul>{c.gastos.map(g=><li key={g.rubrica}>{NOME_DESPESA[g.rubrica]}: {g.delta>0?'+':''}{moedaBilhoes(g.delta/100*s.econ.pibNominal)} por ano ({g.delta>0?'+':''}{g.delta.toLocaleString('pt-BR',{maximumFractionDigits:3})} p.p. do PIB)</li>)}</ul>}
          {c.tributos.length>0&&<ul>{c.tributos.map(t=><li key={t.rubrica}>{NOME_RECEITA[t.rubrica]}: {t.delta>0?'+':''}{t.delta.toLocaleString('pt-BR')}% de variação relativa da carga</li>)}</ul>}
          {c.revoga&&<p>Revogação da norma vigente selecionada. O custo acima não estima a reversão; consulte a medida original.</p>}
          <details><summary>Percurso institucional e condições</summary><ol>{c.etapas.map((e,j)=><li key={j}>{e}</li>)}</ol><p>Classificação consultiva. Os ritos, prazos e impedimentos implementados no jogo prevalecem.</p>{avisos.map(a=><p key={a}>{a}</p>)}</details>
          {c.efeitosNaoModelados.length>0&&<div className="gg-limites"><h5>O que esta minuta ainda não simula</h5><ul>{c.efeitosNaoModelados.map((e,j)=><li key={j}>{e}</li>)}</ul></div>}
          {erro&&<p className="erro">{erro}</p>}{semEfeito&&<p className="muted">Discussão disponível. Esta minuta ainda não tem efeito executável no motor.</p>}
          {encaminhada?<p className="gg-protocolada" role="status">Decisão registrada · acompanhe o despacho ou projeto no mandato.</p>:confirmar===i?<div className="gg-confirmacao"><p>Confirmar {cfg?.tipo==='Decreto'||cfg?.tipo==='MP'?'o despacho':'o protocolo'} de “{c.titulo}”? A ação usa a agenda e aplica as regras do instrumento. {cfg?.tipo==='MP'?'A MP pode produzir efeitos imediatos e continuará sujeita ao Congresso.':''}</p><button className="btn gold" onClick={()=>{const e=onEncaminhar(consulta.id,i);setAviso(e??'Decisão presidencial registrada.');if(!e)setConfirmar(null);}}>Confirmar decisão presidencial</button><button className="btn ghost" onClick={()=>setConfirmar(null)}>Voltar à análise</button></div>:<button className="btn gold" disabled={ocupado||!!s.fim||obsoleta||consulta.arquivada||!!erro||semEfeito||!['viavel','parcial'].includes(consulta.analise.viabilidade)} onClick={()=>setConfirmar(i)}>Revisar encaminhamento <span aria-hidden="true">→</span></button>}
        </article>;
      })}</div>
      <footer className="gg-decisao">{['Reduzir o custo sem perder a prioridade','Dividir a implantação em etapas','Comparar outras fontes de financiamento'].map(ajuste=><button key={ajuste} className="btn ghost" disabled={ocupado||!!s.fim} onClick={()=>{setAnterior(consulta.id);escrever(`${ajuste}. Proposta original: ${consulta.pedido}`);document.getElementById('pedido-gabinete')?.focus();}}>{ajuste}</button>)}<button className="btn ghost" disabled={ocupado||!!s.fim} onClick={()=>{setAnterior(consulta.id);escrever('');document.getElementById('pedido-gabinete')?.focus();}}>Discutir ajustes com os ministros</button><button className="btn ghost" disabled={consulta.arquivada||ocupado} onClick={()=>{onArquivar(consulta.id);setConfirmar(null);}}>Arquivar sem executar</button><small>Pareceres orientam a decisão. Nenhuma opinião garante votos, constitucionalidade ou resultados.</small></footer>
    </div>}
  </section>;
}
