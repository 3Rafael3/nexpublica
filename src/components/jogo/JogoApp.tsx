'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Anel, Logo, Modal, Simbolo, TemaToggle } from '@/components/ui/basicos';
import { Caricatura } from '@/components/ui/Caricatura';
import { Num } from '@/components/ui/anima';
import dynamic from 'next/dynamic';
const CentralMandato=dynamic(()=>import('./CentralMandato'),{loading:()=> <p role="status">Abrindo a central…</p>});
import AgendaViva from './AgendaViva';
import TutorialJogavel from './TutorialJogavel';
import {orientarTutorial} from '@/engine/tutorial';
import type {DestinoAgenda} from '@/engine/agenda-jogavel';
import {MesaGoverno,ResumoRodada} from './JogarSimples';
import {PainelComando} from './PainelComando';
import {secaoPrincipal} from '@/lib/navegacao';
import {guardarRelato,type PaginaCentral,type PedidoRelato} from '@/engine/experiencias';
import {useNavegacaoMandato} from '@/components/ui/useNavegacaoMandato';
import FundoVideo from '@/components/ui/FundoVideo';
import {guardarCapitulo,capituloAtual} from '@/engine/narrativa';
import {type AreaGabinete} from './AbasGabinete';
import {CenaPresidencial,MesaMinistros,RegistroDecisao,NotificacaoMandato,PreferenciasEfeitos} from './GovernoVivo';
import { AcessoCinema, CinemaPresidencial } from './CinemaPresidencial';
import type { MomentoPresidencial } from '@/lib/cenas-presidenciais';
import FederacaoPainel from './FederacaoPainel';
import { ProjetosEmCurso, RotinaPresidencial } from './GestaoPainel';
import { consultarBancada, negociarTexto, conversarGovernador, despachar, movimentarProjeto, vagasAgenda } from '@/engine/gestao';
import EconomiaPainel from './EconomiaPainel';
import Consequencias from './Consequencias';
import GabineteGenerativo from './GabineteGenerativo';
import { arquivarConsulta, encaminharMinuta, guardarConsulta, validarAnalise, type ConsultaGabinete } from '@/engine/gabinete-ia';
import type {MudancaTexto} from '@/engine/negociacao';
import Observatorio from './Observatorio';
import LaboratorioEconomico from './LaboratorioEconomico';
import { Congresso, Gabinete, Imprensa, Pais } from './Telas';
import { Poderes } from './Poderes';
import { Articulacao, Catalogo, Final, IndicacaoModal, Resumo, Sancao, Votacao } from './Modais';
import {
  agendaCongresso, ajuizar, ajustarAliquota, ajustarDotacao, aplicarDenuncia, aplicarImpeachment, aplicarMP, aplicarPDL, aplicarSabatina, aplicarTramitacao, aplicarVeto,
  assinar, avancarMes, criarPropria, convocarCongresso, dataMes, deveTerminar, desistirDaGaveta, eleicao, emendas, f, migrar, negociarPauta, notaFinal, novoJogo, pedirUrgencia,
  prepararMes, previsao, pronunciamento, pedirSelic, reforcarAGU, resolverEvento, sancionar, sugerirReservas,
  tramitar, tramitarEspecial, trocaMin, PARTIDOS_ESCOLHA, VERSAO_ESTADO, type ConfigPosse, type Decisao, type EstadoJogo, type FechamentoMes, type Tramitacao,
} from '@/engine/jogo';
import { RITOS } from '@/engine/processo';
import { COMPROMISSOS, DIFS, ELEICAO_MES, ESPECTROS, M, MESES, P, TOTAL_MESES, type CompromissoId, type DifId } from '@/engine/dados';
import { CENARIOS, ELEICAO_2026, type ModoInicio } from '@/engine/cenarios';
import { criaClienteNavegador } from '@/lib/supabase/client';
import { ConflitoSalvamento, FilaSalvamento, type StatusSalvamento } from '@/lib/salvamento';

export interface Usuario { id: string; nome: string; email: string }
export interface ResumoMandato { id: string; nome_presidente: string; campo: string; dificuldade: string; mes: number; status: string; resultado: string | null; nota: number | null; letra: string | null; atualizado_em: string }

type ModalJogo =
  | { k: 'registro'; id:string }
  | { k: 'cinema'; momento: MomentoPresidencial; automatico?:boolean }
  | { k: 'catalogo'; area?: string }
  | { k: 'articula'; id: string }
  | { k: 'votacao'; titulo: string; sub?: string; t: Tramitacao; base: EstadoJogo; resolve: () => void }
  | { k: 'sancao'; n: number }
  | { k: 'indicacao'; cargo: 'STF' | 'PGR' }
  | { k: 'resumo'; fech: FechamentoMes }
  | { k: 'final' }
  | { k: 'conta' }
  | { k: 'fechamento' }
  | null;

const ICO: Record<string, JSX.Element> = {
 central:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  gabinete: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-5h4v5" /></svg>,
  economia: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 20h16M6 16l4-5 3 3 5-7" /></svg>,
  congresso: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 18a9 9 0 0 1 18 0M7 18a5 5 0 0 1 10 0" /></svg>,
  pais: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M3 19c.6-3 3-5 6-5s5.4 2 6 5M15 15c2.8-.3 5 1.2 6 4" /></svg>,
  poderes: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 9l9-5 9 5M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18" /></svg>,
  imprensa: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 9h10M7 13h10M7 16h6" /></svg>,
};
/** Ilustração e frase de abertura de cada aba (imagens geradas no OpenArt, em public/arte). */
const CENAS: Record<string, { img: string; t: string; sub: string; video?: string }> = {
  central:{img:'/arte/gabinete.webp',t:'Central do mandato',sub:'Ouça, investigue e registre. A história acompanha suas decisões.'},
  gabinete: { img: '/arte/gabinete.webp', video: '/arte/video/gabinete.mp4', t: 'Gabinete', sub: 'Defina prioridades, distribua a agenda e acompanhe as consequências.' },
  economia: { img: '/arte/economia.webp', t: 'Economia', sub: 'Cada decisão aparece nos números, mais cedo ou mais tarde.' },
  congresso: { img: '/arte/congresso.webp', video: '/arte/video/congresso.mp4', t: 'Congresso', sub: '513 deputados e 81 senadores. Nenhum voto é de graça.' },
  poderes: { img: '/arte/poderes.webp', t: 'Poderes', sub: 'Supremo, TCU e PGR também governam.' },
  pais: { img: '/arte/pais.webp', t: 'País', sub: 'O humor de cada grupo, explicado fator por fator.' },
  imprensa: { img: '/arte/imprensa.webp', t: 'Imprensa', sub: 'O que dizem de você hoje vira voto em 2030.' },
};

function Cena({ id, mes, acao }: { id: string; mes: number; acao?: React.ReactNode }) {
  const c = CENAS[id];
  return (
    <header className="cena cena-simples" style={{ ['--img' as string]: `url(${c.img})` }}>
      <div className="cena-txt">
        <span className="lbl">Seu mandato · simulação</span>
        <h1>{c.t}</h1>
        <p>{c.sub}</p>
        {acao && <div className="cena-acoes">{acao}</div>}
      </div>
      <div className="cena-arte" aria-hidden="true">{c.video && <FundoVideo src={c.video} poster={c.img} />}</div>
    </header>
  );
}

const TABS: [string, string][] = [['gabinete', 'Agora'], ['governo','Governo'], ['economia', 'Economia'], ['congresso', 'Congresso'], ['poderes', 'Poderes'], ['pais', 'País'], ['imprensa', 'Imprensa'], ['central', 'Central']];
const PRINCIPAIS=TABS.filter(([id])=>['gabinete','governo','pais'].includes(id));
const DESCRICOES_SECOES:Record<string,string>={governo:'Investir, negociar, nomear e ouvir',central:'Justiça, diário, cartas, social e experiências',gabinete:'Decisões, crises e assessoria',economia:'Tributos, orçamento e desenvolvimento',congresso:'Projetos, votos, partidos e ministros',poderes:'STF, AGU, PGR, TCU e vetos',pais:'Estados, governadores e aprovação',imprensa:'Manchetes e reações dos políticos'};

/* ---------- persistência ---------- */
interface Persistencia {
  criar: (s: EstadoJogo) => Promise<string>;
  salvar: (id: string, s: EstadoJogo, log: Decisao[], operacao: string) => Promise<void>;
  carregar: (id: string) => Promise<EstadoJogo>;
  listar: () => Promise<ResumoMandato[]>;
  abandonar: (id: string) => Promise<void>;
}
function persistenciaNuvem(uid: string): Persistencia {
  const sb = criaClienteNavegador();
  const revisoes = new Map<string, number>();
  const campos = (s: EstadoJogo) => {
    const n = s.fim ? notaFinal(s) : null;
    return {
      mes: s.mes, estado: { ...s, log: [] }, versao_estado: s.v, status: s.fim ? 'encerrado' : 'ativo',
      resultado: s.fim ? (s.fim.tipo === 'eleito' ? 'Reeleito' : s.fim.tipo === 'derrotado' ? 'Derrotado na eleição' : 'Afastado por impeachment') : null,
      nota: n?.nota ?? null, letra: n?.letra ?? null,
    };
  };
  return {
    async criar(s) {
      const { data, error } = await sb.from('mandatos').insert({ user_id: uid, nome_presidente: s.nome, campo: s.esp, dificuldade: s.dif, ...campos(s) }).select('id').single();
      if (error) throw new Error(/Limite/.test(error.message) ? 'Você já tem seis mandatos em andamento. Encerre ou abandone um para começar outro.' : 'Não foi possível criar o mandato. Verifique sua conexão.');
      revisoes.set(data.id, 0);
      return data.id as string;
    },
    async salvar(id, s, log, operacao) {
      const { data, error } = await sb.rpc('salvar_mandato', {
        p_id: id, p_revisao: revisoes.get(id) ?? 0, p_operacao: operacao,
        p_campos: campos(s),
        p_decisoes: log.map((d) => ({ mes: d.mes, tipo: d.tipo.slice(0, 40), descricao: d.descricao.slice(0, 500), dados: d.dados ?? null })),
        p_conquistas: s.fim ? notaFinal(s).carimbos.map(([c]) => c) : [],
      });
      if (error) {
        if (error.message.includes('CONFLITO_SALVAMENTO')) throw new ConflitoSalvamento();
        throw error;
      }
      revisoes.set(id, Number(data));
    },
    async carregar(id) {
      const { data, error } = await sb.from('mandatos').select('estado,revisao').eq('id', id).single();
      if (error) throw error;
      revisoes.set(id, data.revisao);
      return data.estado as EstadoJogo;
    },
    async listar() {
      const { data, error } = await sb.from('mandatos').select('id,nome_presidente,campo,dificuldade,mes,status,resultado,nota,letra,atualizado_em').neq('status', 'abandonado').order('atualizado_em', { ascending: false });
      if (error) throw error;
      return (data ?? []) as ResumoMandato[];
    },
    async abandonar(id) { const { error } = await sb.from('mandatos').update({ status: 'abandonado' }).eq('id', id); if (error) throw error; },
  };
}
/** Modo local: desenvolvimento (/dev/jogo) e visitante (/jogar), salvando só no navegador. */
function persistenciaLocal(): Persistencia {
  const ler = (): Record<string, EstadoJogo> => { try { return JSON.parse(localStorage.getItem('rep-dev') || '{}'); } catch { return {}; } };
  const grava = (x: Record<string, EstadoJogo>) => { localStorage.setItem('rep-dev', JSON.stringify(x)); };
  return {
    async criar(s) { const id = 'local-' + Date.now(); const x = ler(); x[id] = s; grava(x); return id; },
    async salvar(id, s) { const x = ler(); x[id] = { ...s, log: [] }; grava(x); },
    async carregar(id) { return ler()[id]; },
    async listar() { return Object.entries(ler()).map(([id, s]) => ({ id, nome_presidente: s.nome, campo: s.esp, dificuldade: s.dif, mes: s.mes, status: s.fim ? 'encerrado' : 'ativo', resultado: s.fim?.tipo ?? null, nota: s.fim ? notaFinal(s).nota : null, letra: s.fim ? notaFinal(s).letra : null, atualizado_em: new Date().toISOString() })); },
    async abandonar(id) { const x = ler(); delete x[id]; grava(x); },
  };
}

/* ===================== APP ===================== */
export default function JogoApp({ usuario, mandatos, local,secaoInicial }: { usuario: Usuario; mandatos: ResumoMandato[]; local?: boolean;secaoInicial?:PaginaCentral }) {
  const [ufFoco,setUfFoco]=useState<string|undefined>();
  const [projetoFoco,setProjetoFoco]=useState<string|undefined>();
  const [recibo,setRecibo]=useState<{id:string;mes:number}|null>(null);
  const [paginaCentro,setPaginaCentro]=useState<PaginaCentral>(secaoInicial??'hub');
  const inicialCentro=useRef('');
  const db = useMemo(() => (local ? persistenciaLocal() : persistenciaNuvem(usuario.id)), [local, usuario.id]);
  const [tela, setTela] = useState<'lista' | 'posse' | 'jogo'>(mandatos.some((m) => m.status === 'ativo') ? 'lista' : 'posse');
  const [lista, setLista] = useState(mandatos);
  const [mid, setMid] = useState<string | null>(null);
  const [s, setS] = useState<EstadoJogo | null>(null);
  const navegacao=useNavegacaoMandato(mid);
  const {tab}=navegacao;
  useEffect(()=>setRecibo(null),[mid,s?.mes]);
  const [areaGabinete,setAreaGabinete]=useState<AreaGabinete>('agora');
  const setTab=(secao:string,ancora?:string)=>{
    if(secao==='gabinete')setAreaGabinete(ancora==='assessoria-presidencial'?'ia':'agora');
    navegacao.ir(secao,ancora);
  };
  useEffect(()=>{const chave=`${mid}:${secaoInicial}`;if(secaoInicial&&mid&&tela==='jogo'&&inicialCentro.current!==chave){inicialCentro.current=chave;setPaginaCentro(secaoInicial);navegacao.ir('central');}},[mid,tela,secaoInicial]);
  const [menuAberto,setMenuAberto]=useState(false);
  const topoRef=useRef<HTMLElement>(null);
  const [modal, setModal] = useState<ModalJogo>(null);
  const [salvo, setSalvo] = useState<StatusSalvamento>('salvo');
  const [erro, setErro] = useState('');
  const [avisoGestao, setAvisoGestao] = useState('');
  const [explic, setExplic] = useState<FechamentoMes['explicacao'] | null>(null);
  const [lido, setLido] = useState(0);
  const [virada, setVirada] = useState<string | null>(null);
  const [encerrando, setEncerrando] = useState(false);
  const [narracao,setNarracao]=useState<{chave:string;ocupado:boolean;erro?:string}>({chave:'',ocupado:false});
  const capitulosTentados=useRef(new Set<string>());
  const logPend = useRef<Decisao[]>([]);
  const filaRef = useRef<FilaSalvamento<EstadoJogo, Decisao> | null>(null);
  const sRef = useRef<EstadoJogo | null>(null);
  sRef.current = s;
  const midRef=useRef(mid);midRef.current=mid;
  const gabineteEmCurso=useRef(false);
  useEffect(()=>{
    const el=topoRef.current;if(!el)return;
    const medir=()=>document.documentElement.style.setProperty('--altura-topo',`${el.getBoundingClientRect().height}px`);
    const observer=new ResizeObserver(medir);observer.observe(el);medir();
    return()=>{observer.disconnect();document.documentElement.style.removeProperty('--altura-topo');};
  },[tela,mid]);

  useEffect(() => {
    if (!mid) return;
    const fila = new FilaSalvamento<EstadoJogo, Decisao>((estado, log, operacao) => db.salvar(mid, estado, log, operacao), setSalvo);
    filaRef.current = fila;
    setSalvo('salvo');
    return () => { fila.encerrar(); if (filaRef.current === fila) filaRef.current = null; };
  }, [db, mid]);

  /** Toda mudança de estado passa por aqui: separa o log de decisões e agenda o salvamento. */
  const atualiza = useCallback((novo: EstadoJogo) => {
    if (novo.log.length) { logPend.current.push(...novo.log); novo = { ...novo, log: [] }; }
    sRef.current=novo;setS(novo);
  }, []);

  const salvarAgora = useCallback(async () => {
    const atual = sRef.current, fila = filaRef.current;
    if (!atual || !fila) return true;
    const log = logPend.current; logPend.current = [];
    fila.agendar(atual, log);
    return fila.salvarAgora();
  }, [db, mid]);

  useEffect(() => {
    if (!s || !filaRef.current) return;
    const log = logPend.current; logPend.current = [];
    filaRef.current.agendar(s, log);
  }, [s, db, mid]);

  useEffect(() => {
    const sai = () => { if (document.visibilityState === 'hidden') salvarAgora(); };
    const online = () => { void salvarAgora(); };
    const antesDeSair = (e: BeforeUnloadEvent) => {
      if (!filaRef.current?.temPendencias && !logPend.current.length) return;
      void salvarAgora();
      e.preventDefault(); e.returnValue = '';
    };
    document.addEventListener('visibilitychange', sai);
    window.addEventListener('online', online);
    window.addEventListener('beforeunload', antesDeSair);
    return () => {
      document.removeEventListener('visibilitychange', sai);
      window.removeEventListener('online', online);
      window.removeEventListener('beforeunload', antesDeSair);
    };
  }, [salvarAgora]);

  /* ---------- fluxos com votação ---------- */
  const consultarGabinete=async(pedido:string,anterior?:string,recuperar=false):Promise<string|undefined>=>{
    if(sRef.current?.vidaPresidencial?.iaAtiva===false&&!recuperar)return 'Reative a IA na central para solicitar análises.';
    if(local||!mid)return 'Entre na sua conta e abra um mandato salvo para consultar a IA.';
    if(gabineteEmCurso.current)return 'Aguarde a análise que já está em andamento.';
    gabineteEmCurso.current=true;
    const mandato=mid;
    try{
      if(!await salvarAgora())return 'Salve as alterações do mandato antes de reunir o gabinete.';
      const res=await fetch(recuperar?`/api/gabinete?mandato=${mandato}`:'/api/gabinete',recuperar?{cache:'no-store',signal:AbortSignal.timeout(180000)}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mandato,operacao:crypto.randomUUID(),pedido,anterior}),signal:AbortSignal.timeout(180000)});
      const r=await res.json();
      if(!res.ok)return r.erro??'A assessoria não conseguiu concluir o pedido.';
      const consulta=r.consulta as ConsultaGabinete;validarAnalise(consulta.analise);
      if(midRef.current!==mandato||!sRef.current)return 'A análise foi salva na nuvem. Abra o mandato original e use “Recuperar última análise”.';
      atualiza(guardarConsulta(sRef.current,consulta));
      return r.aviso;
    }catch{return 'A conexão foi interrompida. Seu pedido foi preservado. Use “Recuperar última análise” antes de gerar novamente.';}
    finally{gabineteEmCurso.current=false;}
  };
  const solicitarRelato=async(pedido:PedidoRelato,recuperar=false):Promise<string|undefined>=>{
    const mandato=midRef.current,base=sRef.current;
    if(local||!mandato||!base)return 'Entre na sua conta e abra um mandato salvo.';
    if(base.vidaPresidencial?.iaAtiva===false&&!recuperar)return 'Reative a IA na central para solicitar relatos.';
    if(gabineteEmCurso.current)return 'Há uma análise em andamento. Aguarde antes de solicitar outra.';
    gabineteEmCurso.current=true;
    try{
      if(!await salvarAgora())return 'Salve as alterações do mandato antes da análise.';
      if(midRef.current!==mandato)return 'O mandato foi trocado. Nenhuma análise foi enviada.';
      const res=await fetch(recuperar?`/api/relatos?mandato=${mandato}&tipo=${pedido.tipo}&alvo=${encodeURIComponent(pedido.alvo)}`:'/api/relatos',recuperar?{cache:'no-store',signal:AbortSignal.timeout(180000)}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mandato,...pedido}),signal:AbortSignal.timeout(180000)});
      const r=await res.json();if(!res.ok)return r.erro??'A análise não pôde ser concluída.';
      if(midRef.current!==mandato||!sRef.current)return 'O relato foi salvo. Recupere-o no mandato original.';
      const novo=guardarRelato(sRef.current,r.relato);if(novo===sRef.current)return 'O contexto mudou enquanto a IA analisava. O relato anterior está salvo, mas não foi aplicado ao contexto atual.';
      atualiza(novo);return r.aviso;
    }catch{return 'A conexão com a análise foi interrompida. Use recuperar relato antes de uma nova tentativa.';}
    finally{gabineteEmCurso.current=false;}
  };
  const mostraVotacao = (titulo: string, t: Tramitacao, base: EstadoJogo, sub?: string) =>
    new Promise<void>((resolve) => setModal({ k: 'votacao', titulo, sub, t, base, resolve }));

  const prepararCapitulo=async(repetir=false,recuperar=false)=>{
    const base=sRef.current,mandato=midRef.current;if(local||!base||!mandato||base.fim)return;
    const mes=base.mes,chave=`${mandato}:${mes}`;setNarracao({chave,ocupado:true});
    const concluir=(erro?:string)=>setNarracao(atual=>atual.chave===chave?{chave,ocupado:false,erro}:atual);
    try{
      if(!await salvarAgora()){concluir('Salve o mandato antes de preparar o capítulo.');return;}
      if(midRef.current!==mandato||sRef.current?.mes!==mes){concluir();return;}
      const res=await fetch(recuperar?`/api/capitulo?mandato=${mandato}`:'/api/capitulo',recuperar?{cache:'no-store',signal:AbortSignal.timeout(180000)}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mandato,repetir}),signal:AbortSignal.timeout(180000)});
      const r=await res.json();if(!res.ok){concluir(r.erro??'Não foi possível narrar o mês.');return;}
      if(midRef.current===mandato&&sRef.current?.mes===mes)atualiza(guardarCapitulo(sRef.current,r.capitulo));
      concluir();
    }catch{concluir('A conexão foi interrompida. Recupere o capítulo antes de gerar uma nova tentativa.');}
  };
  useEffect(()=>{
    if(local||!mid||!s||s.fim||s.vidaPresidencial?.iaAtiva===false||s.vidaPresidencial?.iaAutomatica===false||capituloAtual(s))return;
    const chave=`${mid}:${s.mes}`;if(capitulosTentados.current.has(chave))return;
    capitulosTentados.current.add(chave);void prepararCapitulo();
    // Uma chamada por mês observado; as leituras após await usam referências do mandato atual.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[local,mid,s?.mes,s?.vidaPresidencial?.iaAtiva,s?.vidaPresidencial?.iaAutomatica]);

  const assinarMedida = (id: string, base: EstadoJogo | null = s) => {
    if (!base) return;
    const r = despachar(base, id);
    if (r.erro) { setAvisoGestao(r.erro); return; }
    setAvisoGestao(''); atualiza(r.s);
    if('vibrate' in navigator&&!matchMedia('(prefers-reduced-motion: reduce)').matches)navigator.vibrate(18);
    setRecibo({id,mes:r.s.mes});setModal(null);
    if (['PL','PLP','PEC'].includes(M[id].tipo)) { setTab('congresso'); window.scrollTo(0,0); }
  };
  const levarAoPlenario = async (id: string) => {
    if (!s) return;
    const m = M[id];
    const base = structuredClone(s);
    const t = tramitar(base, m.ideo, m.tipo, id);
    await mostraVotacao(m.n, t, base, RITOS[m.tipo].nome);
    const n = aplicarTramitacao(base, id, t);
    atualiza(n);
    const a = n.autografos.find((x) => x.medida === id);
    setModal(a ? { k: 'sancao', n: a.n } : null);
  };
  const votarMP = async (st: EstadoJogo, id: string) => {
    const base = structuredClone(st);
    const t = tramitar(base, M[id].ideo, 'MPV', id);
    await mostraVotacao(`Conversão da MP: ${M[id].n}`, t, base, 'Medida provisória');
    return aplicarMP(base, id, t);
  };
  const votarMPAgora = async (id: string) => { if (!s) return; const n = await votarMP(s, id); atualiza(n); const a = n.autografos.find((x) => x.medida === id && x.origem === 'mp'); setModal(a ? { k: 'sancao', n: a.n } : null); };
  const indicar = async (cargo: 'STF' | 'PGR', i: number) => {
    if (!s) return;
    const ind = s.indicacoes.find((x) => x.cargo === cargo); if (!ind) return;
    const c = ind.candidatos[i];
    const base = structuredClone(s);
    const t = tramitarEspecial(base, 'SAB', c.ideo, c.vies);
    await mostraVotacao(`Sabatina de ${c.nome}`, t, base, cargo === 'STF' ? 'Indicação ao Supremo Tribunal Federal' : 'Indicação à Procuradoria-Geral da República');
    atualiza(aplicarSabatina(base, cargo, i, t));
    setModal(null);
  };

  const encerrarMes = async () => {
    if (!s || (s.ev && s.evRes == null) || encerrando) return;
    setEncerrando(true);
    try { await encerrarMesInterno(s); } finally { setEncerrando(false); }
  };
  const encerrarMesInterno = async (s: EstadoJogo) => {
    let st = s;
    // sessão do Congresso: MPs no prazo, vetos e decretos legislativos
    const ag = agendaCongresso(st); st = ag.s;
    for (const it of ag.itens) {
      if (it.k === 'mp') st = await votarMP(st, it.id);
      else if (it.k === 'veto') {
        const v = st.vetos.find((x) => x.n === it.n); if (!v) continue;
        const base = structuredClone(st);
        const t = tramitarEspecial(base, 'VETO', v.ideo, v.vies);
        await mostraVotacao(`Veto ${v.total ? 'total' : 'parcial'}: ${v.titulo}`, t, base, 'Sessão conjunta do Congresso Nacional');
        st = aplicarVeto(base, v.n, t);
      } else {
        const base = structuredClone(st);
        const t = tramitarEspecial(base, 'PDL', M[it.id].ideo, 0.3);
        await mostraVotacao(`Decreto legislativo para sustar: ${M[it.id].n}`, t, base, 'Art. 49, V');
        st = aplicarPDL(base, it.id, t);
      }
    }
    const r = avancarMes(st);
    st = r.s;
    if (r.fech.pedeImpeachment) {
      const base = structuredClone(st);
      const t = tramitarEspecial(base, 'IMP', st.ideo);
      await mostraVotacao('Processo de impeachment', t, base, 'Crime de responsabilidade · Lei 1.079/1950');
      st = aplicarImpeachment(base, t);
    } else if (r.fech.pedeDenuncia) {
      const base = structuredClone(st);
      const t = tramitarEspecial(base, 'DEN', st.ideo);
      await mostraVotacao('Denúncia da PGR contra o presidente', t, base, 'Crime comum · art. 86');
      st = aplicarDenuncia(base, t);
    }
    if (st.fim) { atualiza(st); setModal({ k: 'final' }); return; }
    if (deveTerminar(st)) { st = eleicao(st); atualiza(st); setModal({ k: 'final' }); return; }
    st = prepararMes(st);
    setTab('gabinete');
    atualiza(st);
    setExplic(r.fech.explicacao);
    window.scrollTo(0, 0);
    setVirada(`${MESES[st.mes % 12]}|${2027 + Math.floor(st.mes / 12)}`);
    await new Promise((ok) => setTimeout(ok, 1250));
    setVirada(null);
    setModal({ k: 'resumo', fech: r.fech });
  };

  /* ---------- lista e posse ---------- */
  const abrir = async (id: string) => {
    setErro('');
    try {
      const bruto = await db.carregar(id);
      const e = bruto ? migrar(bruto) : null;
      if (!e || e.v !== VERSAO_ESTADO) { setErro('Este mandato foi salvo numa versão antiga do jogo e não pode ser aberto.'); return; }
      setMid(id); setS(e); setTab('gabinete'); setTela('jogo'); setLido(e.mes);
      if (e.fim) setModal({ k: 'final' });
    } catch { setErro('Não foi possível abrir o mandato. Verifique sua conexão.'); }
  };
  const tomarPosse = async (cfg: ConfigPosse) => {
    setErro('');
    const novo = orientarTutorial(prepararMes(novoJogo(cfg)),'iniciar');
    try {
      const id = await db.criar(novo);
      logPend.current = [...novo.log];
      setMid(id); setS({ ...novo, log: [] }); setTab('gabinete'); setTela('jogo');
      setModal({ k: 'cinema', momento: 'posse', automatico:true });
    } catch (e) { setErro((e as Error).message); }
  };
  const voltarLista = async () => {
    if (!await salvarAgora()) return;
    try { const mandatos = await db.listar(); setLista(mandatos); setModal(null); setS(null); setMid(null); setTela('lista'); }
    catch { setErro('Não foi possível carregar a lista de mandatos. Tente novamente.'); }
  };

  /* ---------- render ---------- */
  if (tela !== 'jogo' || !s) {
    return (
      <>
        <TopoSimples usuario={usuario} onConta={() => setModal({ k: 'conta' })} local={local} />
        <main className="wrap">

        {erro && <p className="erro" style={{ marginTop: 16 }} role="alert">{erro}</p>}
          {tela === 'lista' ? <ListaMandatos lista={lista} onAbrir={abrir} onNovo={() => setTela('posse')} onAbandonar={async (id) => {
            try { await db.abandonar(id); setLista(await db.listar()); }
            catch { setErro('Não foi possível abandonar o mandato. Tente novamente.'); }
          }} />
            : <Posse nomePadrao={usuario.nome} onPosse={tomarPosse} onVoltar={lista.length ? () => setTela('lista') : undefined} />}
        </main>
        {modal?.k === 'conta' && <ContaModal usuario={usuario} onFechar={() => setModal(null)} local={local} />}
      </>
    );
  }

  const base = Math.round(previsao(s, s.ideo, 'PL').camara.mean);
  const novas = s.feed.some((i) => i.mes >= lido) && tab !== 'imprensa';
  const pode = !s.ev || s.evRes != null;
  const pedirFechamento = () => {
    if (encerrando) return;
    if (!pode) {
      setTab('gabinete');
      requestAnimationFrame(() => document.getElementById('decisao-crise')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }));
      return;
    }
    setModal({ k: 'fechamento' });
  };
  const irTab = (t: string) => { setTab(t); if (t === 'imprensa') setLido(s.mes + 1); };
  const abrirAgenda=(d:DestinoAgenda)=>{if(d.sancao!=null){setModal({k:'sancao',n:d.sancao});return;}if(d.indicacao){setModal({k:'indicacao',cargo:d.indicacao});return;}if(d.uf)setUfFoco(d.uf);if(d.projeto)setProjetoFoco(d.projeto);setTab(d.secao,d.ancora);};
  const nomeSecao=(id?:string)=>TABS.find(([k])=>k===id)?.[1]??'';

  return (
    <>
      <header className="apptop jogo-simples-topo" ref={topoRef}>
        <div className="wrap">
          <Logo href={local ? '#' : '/'} curto />
          <div className="quando"><b>{dataMes(s.mes).replace(/^./, (c) => c.toUpperCase())}</b><span>Mês {s.mes + 1} de {TOTAL_MESES} · {s.urna ? 'transição até 5 de janeiro de 2031' : s.mes === ELEICAO_MES ? 'eleição neste mês' : `eleição em ${ELEICAO_MES - s.mes} meses`}</span></div>
          <div className="medidores">
            <div className="med-i" title="Aprovação"><Anel v={s.op.aprov} cor={s.op.aprov >= 45 ? 'var(--verde)' : s.op.aprov >= 30 ? 'var(--ouro)' : 'var(--red)'} /><div><b><Num v={s.op.aprov} fmt={(n) => `${Math.round(n)}%`} bom={1} /></b><span>Aprovação</span></div></div>
            <div className="med-i mcp" title="Capital político"><Anel v={s.cp} cor="var(--ouro)" /><div><b><Num v={s.cp} fmt={(n) => `${Math.round(n)}`} bom={1} /></b><span>Capital</span></div></div>
            <div className="med-i" title="Votos com o governo na Câmara"><Anel v={base / 5.13} cor={base >= 308 ? 'var(--verde)' : base >= 257 ? 'var(--ouro)' : 'var(--red)'} /><div><b><Num v={base} fmt={(n) => `${Math.round(n)}`} bom={1} /></b><span>Base</span></div></div>
          </div>
          <span className="salvo" data-status={salvo} aria-live="polite">{salvo === 'salvando' ? 'Salvando…' : salvo === 'erro' ? 'Falha ao salvar' : salvo === 'conflito' ? 'Conflito de versão' : 'Salvo'}</span>
          <button className="abrir-menu-app" aria-label="Abrir navegação do governo" aria-expanded={menuAberto} aria-haspopup="dialog" onClick={()=>setMenuAberto(true)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
          <button onClick={() => setModal({ k: 'conta' })} aria-label="Sua conta" style={{ borderRadius: '50%', overflow: 'hidden' }}><Caricatura semente={`pres:${s.nome}`} fem={s.avatar.fem} variacao={s.avatar.variacao} cor="#F2C14E" humor={(s.op.aprov - 40) / 20} tamanho={36} /></button>
        </div>
        <div className="mandato-prog" aria-hidden="true"><i style={{ width: `${((s.mes + 1) / TOTAL_MESES) * 100}%` }} /></div>
        <div className="tabsbar"><div className="wrap"><nav className="tabs" role="tablist" style={{ ['--ativa' as string]: PRINCIPAIS.findIndex(([id]) => id === secaoPrincipal(tab)) }}>
          {PRINCIPAIS.map(([id, n]) => (
            <button key={id} id={`aba-${id}`} className="tab" role="tab" aria-selected={secaoPrincipal(tab) === id} aria-controls={`painel-${secaoPrincipal(tab)===id?tab:id}`} tabIndex={secaoPrincipal(tab) === id ? 0 : -1} onClick={() => irTab(id)} onKeyDown={(e) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
              e.preventDefault();
              const i = PRINCIPAIS.findIndex(([k]) => k === id);
              const n = e.key === 'Home' ? 0 : e.key === 'End' ? PRINCIPAIS.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + PRINCIPAIS.length) % PRINCIPAIS.length;
              irTab(PRINCIPAIS[n][0]); document.getElementById(`aba-${PRINCIPAIS[n][0]}`)?.focus();
            }}>
              {ICO[id]??ICO.congresso}{n}{((id === 'imprensa' && novas) || (id === 'gabinete' && s.ev && s.evRes == null && tab !== 'gabinete')) && <span className="badge" />}
            </button>
          ))}
          <i className="tabs-lente" aria-hidden="true" />
        </nav></div></div>
      </header>
      <div className="aurora" aria-hidden="true" />
      <main className="wrap app pagina-mandato jogar-simples" key={tab} role="tabpanel" id={`painel-${tab}`} aria-labelledby={`aba-${secaoPrincipal(tab)}`} data-direcao={navegacao.direcao} data-area-gabinete={areaGabinete}>
        <div className="navegacao-contexto" id="conteudo-mandato" tabIndex={-1}>
          <nav aria-label="Ir e voltar no mandato"><button disabled={!navegacao.anterior} onClick={navegacao.voltar} aria-label={navegacao.anterior?`Voltar para ${nomeSecao(navegacao.anterior)}`:'Voltar: você está no início'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 5-7 7 7 7M7 12h14"/></svg><span>Voltar</span></button><button disabled={!navegacao.proxima} onClick={navegacao.avancar} aria-label={navegacao.proxima?`Avançar para ${nomeSecao(navegacao.proxima)}`:'Avançar: sem seção posterior'}><span>Avançar</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m10 5 7 7-7 7M17 12H3"/></svg></button></nav>
          <span className="local-atual" aria-live="polite"><small>Seu mandato</small><b>{nomeSecao(tab)}</b></span>
          <button className="btn ghost sm" onClick={()=>setMenuAberto(true)} aria-haspopup="dialog" aria-expanded={menuAberto}>Menu</button>
        </div>
          {recibo&&recibo.mes===s.mes&&<aside className="recibo-inline" role="status"><span className="recibo-selo" aria-hidden="true">✓</span><div><span className="lbl">Decisão registrada</span><b>{M[recibo.id]?.n??'Despacho presidencial'}</b><small>O acompanhamento segue os ritos e prazos da medida.</small></div><button className="btn ghost sm" onClick={()=>setModal({k:'registro',id:recibo.id})}>Ver registro</button><button className="xbtn" aria-label="Dispensar registro" onClick={()=>setRecibo(null)}>×</button></aside>}
        {erro && <p className="erro" role="alert">{erro}</p>}
        {(salvo === 'erro' || salvo === 'conflito') && <p className="erro" role="alert">{salvo === 'conflito'
          ? 'Este mandato foi salvo em outra aba ou aparelho. Para abrir a versão mais recente, recarregue a página. As alterações desta aba ainda não foram salvas.'
          : 'Não foi possível salvar. Estamos tentando novamente; mantenha esta página aberta até aparecer “Salvo”.'}</p>}
        {tab!=='gabinete'&&tab!=='governo'&&<button className="btn ghost sm voltar-governo" onClick={()=>irTab(tab==='pais'?'gabinete':'governo')}>← {tab==='pais'?'Voltar ao Agora':'Voltar ao Governo'}</button>}
        {tab==='governo'&&<MesaGoverno s={s} onIr={irTab} onEscrever={()=>setTab('gabinete','assessoria-presidencial')} onExperiencia={p=>{setPaginaCentro(p);irTab('central');}}/>}
        {tab==='gabinete'&&<>
          <PainelComando s={s} area={areaGabinete} onArea={setAreaGabinete} onIr={irTab} onEncerrar={pedirFechamento}/>
          <TutorialJogavel s={s} onIniciar={()=>atualiza(orientarTutorial(s,'iniciar'))} onPular={()=>atualiza(orientarTutorial(s,'pular'))} onAcao={etapa=>{
            if(etapa==='decidir'){setAreaGabinete('agora');navegacao.ir('gabinete','decisao-crise');}
            if(etapa==='propor'){atualiza(orientarTutorial(s,'propostas'));setTab('gabinete','assessoria-presidencial');}
            if(etapa==='avancar')pedirFechamento();
            if(etapa==='resultado'){atualiza(orientarTutorial(s,'concluir'));setAreaGabinete('indicadores');}
          }}/>

          <div className="gabinete-area gabinete-agora" role="tabpanel" id="gabinete-area-agora" aria-labelledby="gabinete-aba-agora" hidden={areaGabinete!=='agora'}>
            <AgendaViva s={s} onAbrir={abrirAgenda}/>
            {tab === 'gabinete' && <Gabinete s={s} onCatalogo={() => setModal({ k: 'catalogo' })} onEvento={(i) => atualiza(resolverEvento(s, i))} onPronun={() => {
          const n = pronunciamento(s); atualiza(n);
          if (n.pronun !== s.pronun) setModal({ k: 'cinema', momento: 'pronunciamento', automatico:true });
        }} onEncerrar={pedirFechamento} irPara={irTab}
          narracao={{ocupado:narracao.chave===`${mid}:${s.mes}`&&narracao.ocupado,erro:narracao.chave===`${mid}:${s.mes}`?narracao.erro:undefined,local,onRecuperar:()=>void prepararCapitulo(false,true),onRepetir:()=>void prepararCapitulo(true)}} onGabineteIA={()=>setTab('gabinete','assessoria-presidencial')}
          onNegociar={() => { const id = s.medida!.id; const n = negociarPauta(s); atualiza(n); if (n.pautaLiberada) assinarMedida(id, n); }}
          onUrgencia={() => { const id = s.medida!.id; const n = pedirUrgencia(s); atualiza(n); if (n.pautaLiberada) assinarMedida(id, n); }}
          onDesistir={() => atualiza(desistirDaGaveta(s))} onConvocar={() => atualiza(convocarCongresso(s))}
          onSancao={(n) => setModal({ k: 'sancao', n })} onIndicacao={(cargo) => setModal({ k: 'indicacao', cargo })} onVotarMP={votarMPAgora} />}
            <details className="card gabinete-detalhe"><summary>Agenda, compromissos e projetos</summary><RotinaPresidencial s={s} onMedidas={()=>setModal({k:'catalogo'})} onEstados={()=>irTab('pais')} onCongresso={()=>irTab('congresso')}/></details>
            
          </div>
          <div className="gabinete-area" role="tabpanel" id="gabinete-area-ia" aria-labelledby="gabinete-aba-ia" hidden={areaGabinete!=='ia'}>
            {tab === 'gabinete' && mid && <GabineteGenerativo compacto key={mid} s={s} mandato={mid} local={local} contextoMensal={capituloAtual(s)?`Analise esta prioridade do mês e proponha alternativas executáveis, custos e ritos: ${capituloAtual(s)!.texto.proximoPasso}`:undefined}
          onConsultar={(pedido,anterior)=>consultarGabinete(pedido,anterior)} onRecuperar={()=>consultarGabinete('',undefined,true)}
          onEncaminhar={(id,indice)=>{const atual=sRef.current;if(!atual)return 'Mandato indisponível.';const r=encaminharMinuta(atual,id,indice);if(!r.erro){atualiza(r.s);const d=r.s.gestao?.despachos.at(-1);if(d)setRecibo({id:d.medida,mes:r.s.mes});}return r.erro;}}
          onArquivar={id=>{if(sRef.current)atualiza(arquivarConsulta(sRef.current,id));}}/>}
            <details className="card gabinete-detalhe"><summary>Conhecer os ministros do seu governo</summary><MesaMinistros s={s} onEscrever={()=>setTab('gabinete','assessoria-presidencial')}/></details>
          </div>
          <div className="gabinete-area" role="tabpanel" id="gabinete-area-indicadores" aria-labelledby="gabinete-aba-indicadores" hidden={areaGabinete!=='indicadores'}>
            <ResumoRodada s={s} onIr={irTab} onEscrever={()=>setAreaGabinete('ia')}/><details className="card"><summary>Explorar todos os indicadores</summary><Observatorio s={s}/></details>
            {s.ultimoBalanco&&<details className="card"><summary>Consequências da última rodada</summary><Consequencias b={s.ultimoBalanco}/></details>}
          </div>
        </>}
        {tab === 'poderes' && <Poderes s={s} onCatalogo={(area) => setModal({ k: 'catalogo', area })} onAGU={(n) => atualiza(reforcarAGU(s, n))} onAjuizar={(i) => atualiza(ajuizar(s, i))} onSancao={(n) => setModal({ k: 'sancao', n })} onIndicacao={(cargo) => setModal({ k: 'indicacao', cargo })} onVotarMP={votarMPAgora} />}
        {tab === 'economia' && <>{avisoGestao&&<p role="alert" className="erro">{avisoGestao}</p>}<LaboratorioEconomico s={s} onPropor={cfg=>{const r=criarPropria(s,cfg);assinarMedida(r.id,r.s);}}/><details className="card"><summary>Indicadores e projeções econômicas</summary><Observatorio s={s}/></details><details className="card"><summary>Painel detalhado e controles · inclui diagnóstico do motor sem atraso</summary><EconomiaPainel s={s} acoes={{ aliquota: (k, v) => atualiza(ajustarAliquota(s, k, v)), dotacao: (k, v) => atualiza(ajustarDotacao(s, k, v)), selic: (v) => atualiza(pedirSelic(s, v)), reservas: (v) => atualiza(sugerirReservas(s, v)) }} /></details></>}
        {tab === 'congresso' && <><ProjetosEmCurso s={s} foco={projetoFoco} onSancao={n=>setModal({k:'sancao',n})} onAcao={async(id,acao)=>{
          const r=acao.startsWith('texto:')?negociarTexto(s,id,acao.slice(6) as MudancaTexto):acao.startsWith('consulta:')?consultarBancada(s,id,acao.slice(9)):movimentarProjeto(s,id,acao as 'parecer'|'pauta'|'substitutivo'|'votar');if(r.erro)return r.erro;
          if(r.t)await mostraVotacao(M[s.gestao!.projetos.find(p=>p.id===id)!.medida].n,r.t,s,'Etapa do projeto · resultado simulado');
          atualiza(r.s);return undefined;
        }}/><details className="card"><summary>Negociar com partidos e organizar ministérios</summary><Congresso s={s} onEmenda={(p) => atualiza(emendas(s, p))} onMin={(pa, p) => atualiza(trocaMin(s, pa, p))} /></details></>}
        {tab === 'pais' && <><FederacaoPainel key={ufFoco} ufInicial={ufFoco} s={s} onAcao={(uf,acao,tema,id)=>{const r=conversarGovernador(s,uf,acao,tema,id);if(!r.erro)atualiza(r.s);return r.erro;}}/><details className="card"><summary>Explorar grupos sociais e detalhes do país</summary><Pais s={s} ultimaExplicacao={explic} /></details></>}
        {tab === 'imprensa' && <Imprensa s={s} />}
        {tab==='central'&&mid&&<CentralMandato key={mid} s={s} mandato={mid} local={local} pagina={paginaCentro} onPagina={setPaginaCentro} onEstado={atualiza} onIr={irTab} onCatalogo={()=>setModal({k:'catalogo'})} onRelato={solicitarRelato} onLegados={async()=>{const resumo=await db.listar();const anteriores=resumo.filter(x=>x.id!==mid&&x.status==='encerrado');const estados=await Promise.all(anteriores.slice(0,6).map(x=>db.carregar(x.id)));return estados.map(x=>migrar(x)).filter((x):x is EstadoJogo=>!!x);}}/>}
      </main>

      <Dock tab={tab} irTab={irTab} pode={pode} encerrando={encerrando} mes={s.mes} novas={novas} crise={!!(s.ev && s.evRes == null)}
        indicadores={{aprov:s.op.aprov,cp:s.cp,base}}
        onEncerrar={pedirFechamento} onConta={() => setModal({ k: 'conta' })} mais={menuAberto} setMais={setMenuAberto}
        onProposta={()=>setModal({k:'catalogo'})} onIA={()=>setTab('gabinete','assessoria-presidencial')} onMandatos={()=>{void voltarLista();}} />
      {virada && <Virada txt={virada} />}
      <NotificacaoMandato s={s}/>
      {modal?.k==='registro'&&<RegistroDecisao s={s} id={modal.id} onFechar={()=>setModal(null)} onAcompanhar={()=>{const projeto=['PL','PLP','PEC'].includes(M[modal.id]?.tipo);setModal(null);if(projeto)irTab('congresso');}}/>}
      {modal?.k === 'cinema' && <CinemaPresidencial s={s} inicial={modal.momento} automatico={modal.automatico} onFechar={() => setModal(null)} />}

      {modal?.k === 'fechamento' && <Modal onFechar={() => setModal(null)} rotulo="Revisar encerramento do mês" estreito>
        <span className="lbl">Antes de avançar</span><h2>Encerrar {MESES[s.mes % 12]}?</h2>
        <p className="muted">A economia, as votações pendentes e os acontecimentos serão processados. Você verá um resumo do que mudou.</p>
        <div className="revisao-mes">
          <div><span>Agenda estratégica</span><b>{3-vagasAgenda(s)} de 3 compromissos utilizados</b></div>
          <div><span>Acontecimento</span><b>{s.ev ? s.evRes != null ? 'Resposta registrada' : 'Aguarda resposta' : 'Sem resposta pendente'}</b></div>
          <div><span>Sanções e indicações</span><b>{s.autografos.length + s.indicacoes.length} pendentes</b></div>
        </div>
        {vagasAgenda(s)>0 && <p className="muted">Há {vagasAgenda(s)} compromissos livres. Você pode avançar, mas a capacidade não se acumula. Projetos e acordos continuam na próxima rodada.</p>}
        <button className="btn gold wide" onClick={() => { setModal(null); void encerrarMes(); }}>Confirmar encerramento</button>
        <button className="btn ghost wide" onClick={() => setModal(null)}>Continuar neste mês</button>
      </Modal>}
      {modal?.k === 'catalogo' && <Catalogo s={s} erroGestao={avisoGestao} onFechar={() => {setModal(null);setAvisoGestao('');}} onAssinar={assinarMedida} areaInicial={modal.area} onCriar={(cfg) => { const r = criarPropria(s, cfg); assinarMedida(r.id, r.s); }} />}
      {modal?.k === 'articula' && <Articulacao s={s} id={modal.id} onFechar={()=>setModal(null)} onEmenda={(p) => atualiza(emendas(s, p))} onVotar={() => levarAoPlenario(modal.id)} onRetirar={() => setModal(null)} />}
      {modal?.k === 'votacao' && <Votacao s={modal.base} titulo={modal.titulo} sub={modal.sub} t={modal.t} onFim={() => { const r = modal.resolve; setModal(null); r(); }} />}
      {modal?.k === 'sancao' && (() => { const a = s.autografos.find((x) => x.n === modal.n); return a ? <Sancao s={s} a={a} onDepois={() => setModal(null)} onDecidir={(v, total, motivo) => { atualiza(sancionar(s, a.n, v, total, motivo)); setModal(null); }} /> : null; })()}
      {modal?.k === 'indicacao' && (() => { const ind = s.indicacoes.find((x) => x.cargo === modal.cargo); return ind ? <IndicacaoModal s={s} ind={ind} onFechar={() => setModal(null)} onIndicar={(i) => indicar(modal.cargo, i)} /> : null; })()}
      {modal?.k === 'resumo' && <Resumo s={s} fech={modal.fech} onFechar={() => setModal(null)} />}
      {modal?.k === 'final' && s.fim && <Final s={s} onNovo={async () => { if (!await salvarAgora()) return; setModal(null); setS(null); setMid(null); setTela('posse'); }} onLista={voltarLista} />}
      {modal?.k === 'conta' && <ContaModal usuario={usuario} onFechar={() => setModal(null)} onLista={voltarLista} onSalvar={salvarAgora} local={local} />}
    </>
  );
}

/* ===================== peças ===================== */

/** Quatro destinos frequentes e um menu complementar, com a passagem de mês separada. */
function Dock({ tab, irTab, pode, encerrando, mes, novas, crise, onEncerrar, onConta, mais,setMais,onProposta,onIA,onMandatos,indicadores }: {
  tab: string; irTab: (t: string) => void; pode: boolean; encerrando: boolean; mes: number;
  novas: boolean; crise: boolean; onEncerrar: () => void; onConta: () => void;
  mais:boolean;setMais:(v:boolean)=>void;onProposta:()=>void;onIA:()=>void;onMandatos:()=>void;
  indicadores:{aprov:number;cp:number;base:number};
}) {
  const dockRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{const el=dockRef.current;if(!el)return;const medir=()=>document.documentElement.style.setProperty('--altura-navegacao',`${el.getBoundingClientRect().height}px`);const ro=new ResizeObserver(medir);ro.observe(el);medir();return()=>{ro.disconnect();document.documentElement.style.removeProperty('--altura-navegacao');};},[]);
  const primarias = ['gabinete', 'governo', 'pais'];
  return <>
    <div className="navegacao-mobile" ref={dockRef}>
      <div className="avanco-mobile"><span>{mes + 1}<small> / 48 meses</small></span><button onClick={onEncerrar} disabled={encerrando} className={pode ? 'pronto' : 'pendente'}>{encerrando ? 'Encerrando…' : pode ? `Encerrar ${MESES[mes % 12]}` : 'Responder acontecimento'}<span aria-hidden="true">→</span></button></div>
      <nav className="menu-mobile" aria-label="Seções do jogo">
        {TABS.filter(([id]) => primarias.includes(id)).map(([id, nome]) => <button key={id} aria-current={secaoPrincipal(tab) === id ? 'page' : undefined} onClick={() => irTab(id)}>
          {ICO[id]??ICO.congresso}<span>{nome}</span>{id === 'gabinete' && crise && <i className="badge" />}
        </button>)}
        <button aria-expanded={mais} aria-haspopup="dialog" aria-label="Mais seções" aria-current={undefined} onClick={() => setMais(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg><span>Menu</span>{novas && <i className="badge" />}
        </button>
        <button className={`avancar-doca ${pode?'pronto':'pendente'}`} onClick={onEncerrar} disabled={encerrando} aria-label={encerrando?'Encerrando…':pode?`Encerrar ${MESES[mes%12]}`:'Responder acontecimento'}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m10 8 4 4-4 4M6 12h8"/></svg><span>{encerrando?'Aguarde':pode?'Encerrar':'Responder'}</span>
        </button>
      </nav>
    </div>
    {mais && <Modal onFechar={() => setMais(false)} rotulo="Menu do governo" estreito>
      <header className="menu-mandato-cabecalho"><span className="lbl">Presidência · {dataMes(mes)}</span><h2>Seu governo, à mão.</h2></header>
      <dl className="menu-indicadores" aria-label="Situação do mandato"><div><dt>Aprovação</dt><dd>{f(indicadores.aprov,0)}<small>%</small></dd></div><div><dt>Capital político</dt><dd>{f(indicadores.cp,0)}<small> / 100</small></dd></div><div><dt>Base na Câmara</dt><dd>{f(indicadores.base,0)}<small> / 513</small></dd></div></dl>
      <div className="menu-complementar">{TABS.map(([id,nome]) => <button key={id} aria-current={tab===id?'page':undefined} onClick={() => { irTab(id); setMais(false); }}>
        {ICO[id]??ICO.congresso}<span><b>{nome}</b><small>{DESCRICOES_SECOES[id]}</small></span><span aria-hidden="true">→</span>
      </button>)}</div><div className="atalhos-menu"><span className="lbl">Acesso direto</span><button className="btn gold" onClick={()=>{setMais(false);onProposta();}}>Preparar proposta</button><button className="btn ghost" onClick={()=>{setMais(false);onIA();}}>Conversar com o gabinete</button><button className="btn ghost" onClick={()=>{setMais(false);onMandatos();}}>Meus mandatos</button><button className="btn ghost" onClick={()=>{setMais(false);onConta();}}>Minha conta</button></div>
      <div className="between"><span className="muted">Aparência</span><TemaToggle /></div>
      <PreferenciasEfeitos/>
    </Modal>}
  </>;
}

/** Transição de um mês para o outro: o nome do novo mês atravessa a tela. */
function Virada({ txt }: { txt: string }) {
  const [mes, ano] = txt.split('|');
  return (
    <div className="virada" aria-live="polite">
      <div className="virada-arco" aria-hidden="true" />
      <span className="virada-ano">{ano}</span>
      <span className="virada-mes">{mes}</span>
    </div>
  );
}
function TopoSimples({ usuario, onConta, local }: { usuario: Usuario; onConta: () => void; local?: boolean }) {
  return (
    <header className="apptop"><div className="wrap">
      <Logo href={local ? '#' : '/'} />
      <div className="topo-identidade" style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
        <TemaToggle />
        <span className="muted" style={{ fontSize: 13 }}>{usuario.nome}</span>
        <button className="avatar" onClick={onConta} aria-label="Sua conta"><Caricatura semente={`conta:${usuario.nome}`} tamanho={34} /></button>
      </div>
    </div></header>
  );
}

export function ListaMandatos({ lista, onAbrir, onNovo, onAbandonar }: { lista: ResumoMandato[]; onAbrir: (id: string) => void; onNovo: () => void; onAbandonar: (id: string) => void }) {
  const [confirma, setConfirma] = useState<string | null>(null);
  const ativos = lista.filter((m) => m.status === 'ativo');
  const encerrados = lista.filter((m) => m.status === 'encerrado');
  const campo = (id: string) => ESPECTROS.find((e) => e.id === id)?.nome ?? id;
  return (
    <div className="posse central-mandatos">
      <header className="mandatos-hero"><div className="mandatos-manifesto"><span className="eyebrow">NEXPÚBLICA / Seus mandatos</span><h1>O BRASIL.<br/><em>SUAS</em><br/>DECISÕES.</h1><p>Governe, negocie e acompanhe os resultados do seu mandato.</p></div><figure className="mandatos-arquitetura"><img src="/arte/gabinete.webp" alt="Ilustração do gabinete presidencial com a arquitetura de Brasília ao fundo"/><figcaption><span>01 / PODER EXECUTIVO</span><b>O trabalho começa aqui.</b></figcaption></figure></header><div className="mandatos-numeros"><div><b>{ativos.length.toString().padStart(2,'0')}</b><span>Mandatos ativos</span></div><div><b>{encerrados.length.toString().padStart(2,'0')}</b><span>Legados registrados</span></div><div><b>48</b><span>Meses de governo</span></div></div>
      <section className="card">
        <div className="head"><h2>Em andamento</h2><button className="btn gold sm" onClick={onNovo} disabled={ativos.length >= 6}>Novo mandato</button></div>
        {!ativos.length && <p className="muted">Nenhum mandato em andamento.</p>}
        {ativos.map((m) => (
          <div className="mandato-l mandato-cartao" key={m.id}>
            <div><span className="lbl">Presidência da República</span><h3>{m.nome_presidente}</h3><div className="mandato-progresso" aria-label={`Mês ${m.mes+1} de 48`}><i style={{width:`${Math.min(100,(m.mes+1)/48*100)}%`}}/></div><div className="muted" style={{ fontSize: 13 }}>{campo(m.campo)} · {DIFS[m.dificuldade as DifId]?.nome} · {dataMes(m.mes)}</div></div>
            <div className="row">
              <button className="btn ghost sm" style={{ color: 'var(--red)' }} onClick={() => (confirma === m.id ? onAbandonar(m.id) : setConfirma(m.id))}>{confirma === m.id ? 'Confirmar abandono' : 'Abandonar'}</button>
              {confirma===m.id&&<button className="btn ghost sm" onClick={()=>setConfirma(null)}>Cancelar abandono</button>}
              <button className="btn gold sm" onClick={() => onAbrir(m.id)}>Retomar governo →</button>
            </div>
          </div>
        ))}
      </section>
      {encerrados.length > 0 && (
        <section className="card">
          <div className="head"><h2>Mandatos encerrados</h2></div>
          {encerrados.map((m) => (
            <div className="mandato-l" key={m.id}>
              <div><span className="lbl">Presidência da República</span><h3>{m.nome_presidente}</h3><div className="mandato-progresso" aria-label={`Mês ${m.mes+1} de 48`}><i style={{width:`${Math.min(100,(m.mes+1)/48*100)}%`}}/></div><div className="muted" style={{ fontSize: 13 }}>{campo(m.campo)} · {m.resultado}</div></div>
              <button className="btn ghost sm" onClick={() => onAbrir(m.id)}><span className="num" style={{ color: 'var(--ouro-txt)' }}>{m.letra} · {m.nota}</span></button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function Posse({ nomePadrao, onPosse, onVoltar }: { nomePadrao: string; onPosse: (c: ConfigPosse) => void; onVoltar?: () => void }) {
  const [modo, setModo] = useState<ModoInicio>('eleito');
  const [nome, setNome] = useState(CENARIOS.eleito.presidente);
  const [partido, setPartido] = useState('PSD');
  const [vice, setVice] = useState({ nome: '', partido: 'MDB' });
  const [colig, setColig] = useState<string[]>([]);
  const [dif, setDif] = useState<DifId>('normal');
  const [comp, setComp] = useState<CompromissoId[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [avatar, setAvatar] = useState({ variacao: 0, fem: false });
  const toggle = (id: CompromissoId) => setComp((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < 3 ? [...c, id] : [...c.slice(1), id]));
  const toggleColig = (id: string) => setColig((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < 4 ? [...c, id] : c));
  const pronto = comp.length === 3 && nome.trim().length >= 2 && (modo !== 'livre' || vice.nome.trim().length >= 2);
  const cen = modo === 'livre' ? null : CENARIOS[modo];
  const chapa = cen ? [...new Set([cen.partido, cen.vicePartido, ...cen.coligacao])] : [...new Set([partido, vice.partido, ...colig])];
  const cadeiras = chapa.reduce((a, id) => a + (P[id]?.cad ?? 0), 0);
  const senadores = chapa.reduce((a, id) => a + (P[id]?.sen ?? 0), 0);
  const MODOS: { id: ModoInicio; t: string; sub: string; d: string; extra?: string }[] = [
    { id: 'eleito', t: CENARIOS.eleito.titulo, sub: CENARIOS.eleito.sub, d: CENARIOS.eleito.chapa, extra: `${CENARIOS.eleito.turno2.toLocaleString('pt-BR')}% no 2º turno` },
    { id: 'derrotado', t: CENARIOS.derrotado.titulo, sub: CENARIOS.derrotado.sub, d: CENARIOS.derrotado.chapa, extra: `${CENARIOS.derrotado.turno2.toLocaleString('pt-BR')}% no 2º turno` },
    { id: 'livre', t: 'Do zero', sub: 'Personagem próprio', d: 'Seu nome, seu partido, seu vice e a sua coligação.' },
  ];
  return (
    <div className="posse">
      <div className="cena cena-posse" style={{ ['--img' as string]: 'url(/arte/posse.webp)' }}>
        <div className="cena-fundo" aria-hidden="true" />
        <FundoVideo src="/arte/video/posse.mp4" poster="/arte/posse.webp" />
        <div className="cena-txt">
        <Simbolo style={{ width: 52, height: 52 }} titulo="Símbolo da Nexpública" />
        <div style={{ height: 10 }} />
        <span className="eyebrow">Posse · {ELEICAO_2026.posse}</span>
        <h1 style={{ marginTop: 12 }}>Monte o seu governo.</h1>
        <p className="muted" style={{ marginTop: 10, fontSize: 16 }}>Quarenta e oito meses, com o Congresso eleito em 2026 e a economia real. {onVoltar && <button className="btn ghost sm" onClick={onVoltar} style={{ marginLeft: 8 }}>Voltar aos mandatos</button>}</p>
      </div>
      </div>

      <section className="card">
        <div className="head" style={{ marginBottom: 8 }}><h3>1. Como você chega ao Planalto</h3></div>
        <div className="esc-grid c3">{MODOS.map((m) => (
          <button key={m.id} className="esc modo" aria-pressed={modo === m.id} onClick={() => { setModo(m.id); setNome(m.id === 'livre' ? nomePadrao : CENARIOS[m.id].presidente); }}>
            <span className="lbl">{m.sub}</span><b style={{ fontSize: 15 }}>{m.t}</b><small>{m.d}</small>{m.extra && <small className="num">{m.extra}</small>}
          </button>
        ))}</div>
        {cen && (
          <div className="cenario">
            <p style={{ fontSize: 14 }}>{cen.d}</p>
            <div className="chips-row" style={{ marginTop: 8 }}>{cen.coligacao.map((id) => <span key={id} className="chipg" style={{ borderColor: P[id].cor }}>{id}</span>)}{cen.apoio.map((id) => <span key={id} className="chipg" style={{ opacity: 0.7 }}>{id} (apoio)</span>)}</div>
            <p className="dim" style={{ fontSize: 12.5, marginTop: 8 }}>Resultado oficial: 1º turno em {ELEICAO_2026.turno1} ({cen.turno1.toLocaleString('pt-BR')}%), 2º turno em {ELEICAO_2026.turno2} ({cen.turno2.toLocaleString('pt-BR')}%). O jogo começa com a chapa real; você pode trocar o nome abaixo. O que acontece durante o mandato é simulação.</p>
          </div>
        )}
      </section>

      <section className="card" style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
        <Caricatura semente={`pres:${nome.trim() || 'Presidente'}`} fem={avatar.fem} variacao={avatar.variacao} cor={P[cen?.partido ?? partido].cor} humor={0.6} tamanho={104} titulo="Rosto do presidente" />
        <div className="stack" style={{ flex: '1 1 240px', minWidth: 0 }}>
          <div className="campo-f"><label htmlFor="p-nome">Nome no jogo</label><input id="p-nome" type="text" maxLength={40} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Como o país vai te chamar" /></div>
          <div className="row">
            <button className="btn ghost sm" onClick={() => setAvatar((a) => ({ ...a, variacao: a.variacao + 1 }))}>Outro rosto</button>
            <button className="btn ghost sm" aria-pressed={avatar.fem} onClick={() => setAvatar((a) => ({ ...a, fem: !a.fem }))}>{avatar.fem ? 'Presidenta' : 'Presidente'}</button>
          </div>
        </div>
      </section>

      {modo === 'livre' && (
        <section className="card">
          <div className="head" style={{ marginBottom: 8 }}><h3>Partido, vice e coligação</h3></div>
          <div className="lbl" style={{ marginBottom: 6 }}>Seu partido</div>
          <div className="part-grid">{PARTIDOS_ESCOLHA.map((p) => (
            <button key={p.id} className="esc part" aria-pressed={partido === p.id} onClick={() => { setPartido(p.id); setColig((c) => c.filter((x) => x !== p.id)); }}>
              <span className="dot" style={{ background: p.cor }} /><b>{p.id}</b><small className="num">{p.cad} dep. · {p.sen} sen.</small>
            </button>
          ))}</div>
          <div className="row" style={{ marginTop: 14, gap: 12, alignItems: 'flex-end' }}>
            <div className="campo-f" style={{ flex: '1 1 200px' }}><label htmlFor="v-nome">Nome do vice</label><input id="v-nome" type="text" maxLength={40} value={vice.nome} onChange={(e) => setVice((v) => ({ ...v, nome: e.target.value }))} placeholder="Quem assume se você cair" /></div>
            <div className="campo-f" style={{ flex: '1 1 160px' }}><label htmlFor="v-part">Partido do vice</label>
              <select id="v-part" value={vice.partido} onChange={(e) => setVice((v) => ({ ...v, partido: e.target.value }))}>{PARTIDOS_ESCOLHA.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}</select>
            </div>
          </div>
          <div className="lbl" style={{ margin: '14px 0 6px' }}>Coligação · até quatro partidos</div>
          <div className="chips-row">{PARTIDOS_ESCOLHA.filter((p) => p.id !== partido).map((p) => (
            <button key={p.id} className="fchip" aria-pressed={colig.includes(p.id) || vice.partido === p.id} disabled={vice.partido === p.id} onClick={() => toggleColig(p.id)}>{p.id}</button>
          ))}</div>
          <p className="dim" style={{ fontSize: 12.5, marginTop: 8 }}>Partidos da coligação começam mais próximos e recebem ministérios. Bancadas reais da legislatura 2027–2031.</p>
        </section>
      )}

      <div className="decidido"><b>Sua base de partida:</b> {cadeiras} deputados e {senadores} senadores nos partidos da chapa. Um projeto de lei precisa da maioria dos presentes; uma PEC, de 308 deputados e 49 senadores.</div>

      <section className="card">
        <div className="head"><h3>2. Dificuldade</h3></div>
        <div className="esc-grid c3">{(Object.keys(DIFS) as DifId[]).map((id) => <button key={id} className="esc" aria-pressed={dif === id} onClick={() => setDif(id)}><b style={{ fontSize: 14 }}>{DIFS[id].nome}</b><small>{DIFS[id].d}</small></button>)}</div>
      </section>
      <section className="card">
        <div className="head"><h3>3. Três compromissos de campanha</h3><span className={`num ${comp.length === 3 ? 'up' : 'muted'}`} style={{ fontSize: 13 }}>{comp.length}/3</span></div>
        <p className="muted" style={{ fontSize: 14, marginBottom: 12 }}>Cumprir dá votos em 2030 e pontos na nota. Descumprir custa caro.</p>
        <div className="esc-grid c4">{COMPROMISSOS.map((c) => <button key={c.id} className="esc" aria-pressed={comp.includes(c.id)} onClick={() => toggle(c.id)}><b style={{ fontSize: 14 }}>{c.n}</b><small>{c.d}</small></button>)}</div>
      </section>
      <button className="btn gold wide" disabled={!pronto || enviando} onClick={async () => { setEnviando(true); await onPosse({ nome, dif, comp, avatar, modo, partido, vice, coligacao: colig }); setEnviando(false); }}>
        {comp.length < 3 ? 'Escolha três compromissos' : nome.trim().length < 2 ? 'Escreva o seu nome' : modo === 'livre' && vice.nome.trim().length < 2 ? 'Escreva o nome do vice' : enviando ? 'Preparando a posse…' : 'Subir a rampa do Planalto'}
      </button>
    </div>
  );
}

function ContaModal({ usuario, onFechar, onLista, onSalvar, local }: { usuario: Usuario; onFechar: () => void; onLista?: () => void; onSalvar?: () => Promise<boolean>; local?: boolean }) {
  return (
    <Modal onFechar={onFechar} estreito>
      <div className="between">
        <div className="row" style={{ gap: 12, minWidth: 0 }}><Caricatura semente={`conta:${usuario.nome}`} tamanho={44} /><div style={{ minWidth: 0 }}><b>{usuario.nome}</b><div className="muted" style={{ fontSize: 13, overflowWrap: 'anywhere' }}>{usuario.email}</div></div></div>
        <button className="xbtn" onClick={onFechar} aria-label="Fechar">✕</button>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        {onLista && <button className="btn ghost wide" onClick={onLista}>Meus mandatos</button>}
        {!local && <a className="btn ghost wide" href="/conta" onClick={async (e) => { if (!onSalvar) return; e.preventDefault(); if (await onSalvar()) window.location.assign('/conta'); }}>Perfil, histórico e conquistas</a>}
        <div className="row" style={{ justifyContent: 'center' }}><TemaToggle /><span className="muted" style={{ fontSize: 13 }}>Tema claro ou escuro</span></div>
        {!local && <form action="/auth/sair" method="post" onSubmit={async (e) => { if (!onSalvar) return; e.preventDefault(); const form = e.currentTarget; if (await onSalvar()) form.submit(); }}><button className="btn ghost wide">Sair desta conta</button></form>}
      </div>
    </Modal>
  );
}
