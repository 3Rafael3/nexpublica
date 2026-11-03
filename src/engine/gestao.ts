import { previaTexto,type MudancaTexto } from './negociacao';
import { juridico } from './processo';
import { contextoProjeto, temaDaMedida, perfilTerritorial } from './territorio';
import { M, P, type Instrumento } from './dados';
import { ACRESCIMOS, emRecesso } from './processo';
import { votar } from './congresso';
import { aplicarTramitacao, assinar, comRng, congressoVotando, ctx, impedimento, mpTrancando, parlamento, recalcula, registrarPropostas, type EstadoJogo, type Tramitacao } from './jogo';
import { estadoFederativo, GOVERNADOR_UF, partidoCongresso, TEMAS_FEDERATIVOS } from './federacao';
import type { Gestao, TemaFederativo } from './gestao-tipos';
import { clamp } from './rng';

export const CAPACIDADE_AGENDA = 3;
export const gestaoDoMandato = (s: EstadoJogo): Gestao => s.gestao ?? { agenda: {mes:s.mes,atividades:[]},despachos:[],estados:{},projetos:[] };
export const vagasAgenda = (s: EstadoJogo) => CAPACIDADE_AGENDA-(s.gestao?.agenda.mes===s.mes ? s.gestao.agenda.atividades.length : 0);
function preparar(s: EstadoJogo) {
  s.gestao ??= gestaoDoMandato(s);
  if(s.gestao.agenda.mes!==s.mes) s.gestao.agenda={mes:s.mes,atividades:[]};
  return s.gestao;
}
function registrar(s: EstadoJogo,tipo:string,descricao:string) {
  preparar(s).agenda.atividades.push({tipo,descricao});
  s.log.push({mes:s.mes,tipo,descricao});
  s.feed.unshift({mes:s.mes,k:'m',txt:descricao});
}
export interface AcaoGestao { s: EstadoJogo; erro?: string; t?: Tramitacao }
const bloqueio = (s:EstadoJogo,cp=0) => s.fim ? 'O mandato está encerrado.' : vagasAgenda(s)<=0 ? 'A agenda estratégica deste mês está completa.' : s.cp<cp ? `Esta ação exige ${cp} pontos de capital político.` : null;

/** Múltiplos despachos limitados pela capacidade administrativa, sem apagar o histórico. */
export function despachar(s0:EstadoJogo,id:string):AcaoGestao {
  const erro=bloqueio(s0); if(erro)return {s:s0,erro};
  if(s0.medida?.st==='gaveta')return {s:s0,erro:'Há um projeto antigo engavetado. Negocie sua pauta ou retire-o no Gabinete antes de preparar outro despacho.'};
  if(!M[id])return {s:s0,erro:'Medida não encontrada.'};
  const imped=impedimento(s0,id); if(imped)return {s:s0,erro:imped};
  const s=structuredClone(s0),g=preparar(s),m=M[id];
  if(['PL','PLP','PEC'].includes(m.tipo)) {
    if(g.projetos.filter(p=>p.fase!=='encerrado').length>=6)return {s:s0,erro:'Há seis projetos ativos. Conclua uma tramitação antes de propor outra.'};
    g.projetos.push({id:`${id}:${s.mes}`,medida:id,protocolo:s.mes,casa:'camara',turno:1,fase:'comissao',prontoEm:s.mes+1,pautado:false,substitutivo:false,revisado:false,retorno:false,acrescimos:[],historico:[{nome:'Protocolo na Câmara',casa:'camara',ok:true,mes:s.mes,txt:'Proposição apresentada; não produz efeitos antes da conclusão do rito.'}]});
    g.despachos.push({mes:s.mes,medida:id});
    registrar(s,'protocolo',`${m.tipo} protocolado: ${m.n}. Aguarda exame em comissão.`);
    return {s};
  }
  s.medida=null;
  const r=assinar(s,id); if(!r.s.medida)return {s:s0,erro:'Não foi possível despachar a medida.'};
  preparar(r.s).despachos.push({mes:s.mes,medida:id});
  registrar(r.s,'agenda',`Despacho presidencial: ${m.n}`);
  return {s:r.s};
}

/** Conversas ficcionais de cooperação institucional; nunca garantem votos. */
export function conversarGovernador(s0:EstadoJogo,uf:string,acao:'ouvir'|'pactuar'|'concluir',tema:TemaFederativo='saude',acordoId?:number):AcaoGestao {
  const custo=acao==='ouvir'?2:acao==='pactuar'?5:4;
  const erro=bloqueio(s0,custo); if(erro)return {s:s0,erro};
  const governador=GOVERNADOR_UF[uf]; if(!governador)return {s:s0,erro:'Unidade federativa inválida.'};
  if(!(tema in TEMAS_FEDERATIVOS))return {s:s0,erro:'Tema inválido.'};
  const e0=estadoFederativo(s0,uf);
  if(acao!=='concluir' && e0.ultimaConversa===s0.mes)return {s:s0,erro:'Já houve uma reunião com este governo estadual neste mês.'};
  if(acao==='pactuar' && e0.acordos.some(a=>a.concluido==null))return {s:s0,erro:'Conclua o acordo vigente antes de assumir outro compromisso.'};
  const acordo=e0.acordos.find(a=>a.id===acordoId);
  if(acao==='concluir' && (!acordo||acordo.concluido!=null||s0.mes<=acordo.mes))return {s:s0,erro:'O acordo precisa de pelo menos uma rodada de trabalho e só pode ser concluído uma vez.'};
  const s=structuredClone(s0),g=preparar(s),e=structuredClone(e0);g.estados[uf]=e;s.cp-=custo;
  if(acao==='concluir') {e.acordos.find(a=>a.id===acordoId)!.concluido=s.mes;e.relacao=clamp(e.relacao+6,0,100);}
  else {e.ultimaConversa=s.mes;e.relacao=clamp(e.relacao+(acao==='pactuar'?6:3),0,100);if(acao==='pactuar')e.acordos.push({id:s.mes*100+e.acordos.length,tema,mes:s.mes,prazo:s.mes+2});}
  registrar(s,'federacao',`${uf} · ${governador.nome}: ${acao==='ouvir'?'reunião de escuta realizada':acao==='pactuar'?`acordo técnico em ${TEMAS_FEDERATIVOS[tema]}; prazo de duas rodadas`:'plano técnico concluído'}. Simulação.`);
  recalcula(s);return {s};
}

export function movimentarProjeto(s0:EstadoJogo,id:string,acao:'parecer'|'pauta'|'substitutivo'|'votar'):AcaoGestao {
  const p0=s0.gestao?.projetos.find(p=>p.id===id);if(!p0||p0.fase==='encerrado')return {s:s0,erro:'Projeto inexistente ou encerrado.'};
  const cp=acao==='pauta'?4:acao==='parecer'?2:0;
  const erro=bloqueio(s0,cp);if(erro)return {s:s0,erro};
  if(s0.mes<p0.prontoEm)return {s:s0,erro:'Aguarde a próxima rodada para esta etapa.'};
  if(!congressoVotando(s0))return {s:s0,erro:emRecesso(s0.mes)?'Congresso em recesso. Aguarde ou convoque sessão extraordinária.':'A nova legislatura ainda não tomou posse.'};
  if(acao==='votar' && M[p0.medida].tipo==='PL' && p0.casa==='camara' && mpTrancando(s0))return {s:s0,erro:'Uma MP está trancando a pauta da Câmara.'};
  if(acao==='parecer'&&p0.fase!=='comissao'||acao!=='parecer'&&p0.fase!=='plenario')return {s:s0,erro:'Ação incompatível com a etapa atual.'};
  if(acao==='pauta'&&p0.pautado)return {s:s0,erro:'A pauta desta Casa já foi articulada.'};
  if(acao==='substitutivo'&&(p0.casa!=='senado'||p0.revisado))return {s:s0,erro:'A proposta de alteração já foi deliberada.'};
  if(acao==='votar'&&!p0.pautado)return {s:s0,erro:'Articule a pauta desta Casa antes da votação.'};
  const mesa0=p0.casa==='camara'?s0.presCamara:s0.presSenado;
  if(acao==='pauta' && s0.rel[mesa0.p]<35)return {s:s0,erro:'A presidência desta Casa não aceita pautar agora. Melhore a relação com a bancada que controla a Mesa.'};
  const s=structuredClone(s0),g=preparar(s),p=g.projetos.find(p=>p.id===id)!,m=M[p.medida];s.cp-=cp;
  if(acao==='parecer') {p.fase='plenario';p.historico.push({nome:`${p.casa==='camara'?'Câmara':'Senado'} · comissão`,casa:p.casa,ok:true,mes:s.mes,txt:'Parecer técnico favorável na simulação; deliberações internas da comissão condensadas.'});}
  if(acao==='pauta') {p.pautado=true;const mesa=p.casa==='camara'?s.presCamara:s.presSenado;s.rel[mesa.p]=clamp(s.rel[mesa.p]+2,0,100);}
  if(acao==='substitutivo') {p.substitutivo=true;p.revisado=true;}
  if(acao!=='votar') {registrar(s,'tramitacao',`${m.n}: ${acao==='parecer'?'parecer da comissão disponível':acao==='pauta'?'pauta articulada, sem garantia de votos':'aceita negociação de alteração no Senado; eventual aprovação voltará à Câmara'}.`);return {s};}
  const tipo=m.tipo as 'PL'|'PLP'|'PEC';
  const nome=`${p.casa==='camara'?'Câmara':'Senado'}${tipo==='PEC'?` · ${p.turno}º turno`:''}${p.retorno?' · texto revisado':''}`;
  const parl=parlamento(s);
  const r=comRng(s,rng=>votar(p.casa,p.casa==='camara'?parl.dep:parl.sen,m.ideo,tipo,{...ctx(s),...contextoProjeto(s,p.id,m)},rng,p.substitutivo ? .1 : 0));
  const etapa={nome,casa:p.casa,ok:r.aprovada,r,mes:s.mes};p.historico.push(etapa);
  if(p.substitutivo && !p.textos?.length && tipo!=='PEC' && p.casa==='senado' && !p.acrescimos.length)p.acrescimos.push({...ACRESCIMOS[0]});
  let fim=!r.aprovada;
  if(r.aprovada) {
    if(tipo==='PEC'&&p.turno===1) {p.turno=2;p.prontoEm=s.mes+1;}
    else if(p.casa==='camara'&&!p.retorno) {p.casa='senado';p.turno=1;p.fase='comissao';p.pautado=false;p.prontoEm=s.mes+1;}
    else if(p.casa==='senado'&&p.substitutivo) {p.casa='camara';p.turno=1;p.retorno=true;p.fase='plenario';p.pautado=false;p.prontoEm=s.mes+1;}
    else fim=true;
  }
  const t:Tramitacao={tipo,etapas:[etapa],aprovada:r.aprovada,acrescimos:p.acrescimos,rotulo:r.aprovada?'ETAPA APROVADA':'REJEITADA',favoravel:r.aprovada};
  registrar(s,'plenario',`${m.n}: ${nome}, ${r.sim} sim, ${r.nao} não, ${r.abst} abstenções, ${r.ausentes} ausentes.`);
  if(fim) {
    p.fase='encerrado';p.desfecho=r.aprovada?'aprovado':'rejeitado';
    const resultado:Tramitacao={...t,etapas:p.historico,parouEm:r.aprovada?undefined:nome,rotulo:r.aprovada?tipo==='PEC'?'PROMULGADA':'À SANÇÃO':'REJEITADA'};
    const aplicado=aplicarTramitacao(s,p.medida,resultado);return {s:aplicado,t};
  }
  return {s,t};
}

/** Consulta programática à bancada, sem promessa de dinheiro ou garantia de voto. */
export function consultarBancada(s0:EstadoJogo,id:string,uf:string):AcaoGestao {
 const erro=bloqueio(s0,3);if(erro)return {s:s0,erro};
 const p0=s0.gestao?.projetos.find(p=>p.id===id);
 if(!GOVERNADOR_UF[uf]||!p0||p0.fase==='encerrado')return {s:s0,erro:'Projeto ou UF indisponível.'};
 const tema=temaDaMedida(M[p0.medida]);if(!tema||perfilTerritorial(uf).necessidades[tema]<60)return {s:s0,erro:'O tema principal não corresponde à prioridade territorial desta bancada no cenário.'};
 if(p0.consultasUF?.includes(uf))return {s:s0,erro:'Esta bancada já foi consultada neste projeto.'};
 if((p0.consultasUF?.length??0)>=3)return {s:s0,erro:'Limite de três consultas programáticas por projeto.'};
 const s=structuredClone(s0),p=preparar(s).projetos.find(p=>p.id===id)!;s.cp-=3;(p.consultasUF??=[]).push(uf);
 registrar(s,'articulacao',`Consulta programática à bancada de ${uf} sobre ${tema}; influência limitada, sem compromisso de voto ou repasse.`);return {s};
}

/** Uma renegociação substantiva por Casa, com custo e novo exame. */
export function negociarTexto(s0:EstadoJogo,id:string,acao:MudancaTexto):AcaoGestao {
 const erro=bloqueio(s0,4);if(erro)return {s:s0,erro};
 const p0=s0.gestao?.projetos.find(p=>p.id===id);
 if(!p0||p0.fase==='encerrado'||p0.retorno)return {s:s0,erro:'Texto indisponível para nova negociação.'};
 if(p0.textos?.some(t=>t.casa===p0.casa))return {s:s0,erro:'Já houve renegociação nesta Casa. Conclua o exame.'};
 const m=M[p0.medida],novo=previaTexto(m,acao);if(!novo)return {s:s0,erro:'Esta mudança não se aplica ao conteúdo do projeto.'};
 const s=structuredClone(s0),p=preparar(s).projetos.find(p=>p.id===id)!;s.cp-=4;
 p.origemMedida??=p.medida;(p.textos??=[]).push({mes:s.mes,casa:p.casa,acao,antes:m.d,depois:novo.d,idAnterior:p.medida});
 novo.id=`${p.origemMedida}-texto-${p.textos.length}`;
 (s.propostas??=[]).push({medida:novo,juridico:structuredClone(juridico(m.id)),avisos:['Texto negociado; depende de deliberação e sanção.']});registrarPropostas(s);
 p.medida=novo.id;p.fase='comissao';p.pautado=false;p.prontoEm=s.mes+1;p.consultasUF=[];
 if(p.casa==='senado'){p.substitutivo=true;p.revisado=true;}
 registrar(s,'texto',`${novo.n}: ${novo.d} Retorna ao exame da comissão; não produz efeitos imediatos.`);return {s};
}
