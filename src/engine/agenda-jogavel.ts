/** Agenda derivada dos registros do mandato; nunca cria ações, prazos ou entregas. */
import type {EstadoJogo} from './jogo';
import {M} from './dados';
import {GOVERNADOR_UF,TEMAS_FEDERATIVOS} from './federacao';
export interface DestinoAgenda {secao:'gabinete'|'congresso'|'poderes'|'pais';ancora?:string;uf?:string;projeto?:string;sancao?:number;indicacao?:'STF'|'PGR'}
export interface ItemAgenda {id:string;titulo:string;descricao:string;status:'pendente'|'atrasado'|'aguardando'|'concluido';prazo?:number;prioridade:number;acao:string;destino:DestinoAgenda}
export function compromissosDoGoverno(s:EstadoJogo):ItemAgenda[]{
 const itens:ItemAgenda[]=[];
 for(const a of s.autografos)itens.push({id:`sancao-${a.n}`,titulo:a.titulo,descricao:'O projeto aprovado espera sanção ou veto. O motor usa a próxima rodada como referência para sanção tácita.',status:'pendente',prazo:a.mes+1,prioridade:100,acao:'Revisar sanção ou veto',destino:{secao:'poderes',sancao:a.n}});
 for(const i of s.indicacoes)itens.push({id:`indicacao-${i.cargo}`,titulo:`Indicação para ${i.cargo}`,descricao:i.vaga,status:'pendente',prioridade:70,acao:'Escolher indicação',destino:{secao:'poderes',indicacao:i.cargo}});
 for(const [uf,e]of Object.entries(s.gestao?.estados??{}))for(const a of e.acordos){const concluido=a.concluido!=null,atrasado=!concluido&&s.mes>a.prazo;itens.push({id:`acordo-${uf}-${a.id}`,titulo:`${uf} · ${TEMAS_FEDERATIVOS[a.tema]}`,descricao:`Acordo técnico com ${GOVERNADOR_UF[uf]?.nome??'o governo estadual'}. ${concluido?'Conclusão registrada na partida.':'A conclusão exige ação em uma rodada posterior; não representa obra ou repasse.'}`,status:concluido?'concluido':atrasado?'atrasado':s.mes<=a.mes?'aguardando':'pendente',prazo:a.prazo,prioridade:concluido?0:atrasado?95:a.prazo<=s.mes?85:60,acao:concluido?'Consultar acordo':'Acompanhar com governador',destino:{secao:'pais',uf,ancora:'conversa-governador-uf'}});}
 for(const p of s.gestao?.projetos??[]){const fechado=p.fase==='encerrado';itens.push({id:`projeto-${p.id}`,titulo:M[p.medida]?.n??p.medida,descricao:fechado?`Tramitação encerrada: ${p.desfecho??'consulte o histórico'}. Aprovação não significa execução.`:`${p.casa==='camara'?'Câmara':'Senado'} · ${p.fase==='comissao'?'exame em comissão':p.pautado?'pauta articulada, sem votos garantidos':'articulação de pauta'}.`,status:fechado?'concluido':s.mes<p.prontoEm?'aguardando':'pendente',prioridade:fechado?0:s.mes>=p.prontoEm?50:20,acao:'Acompanhar projeto',destino:{secao:'congresso',projeto:p.id}});}
 return itens.sort((a,b)=>b.prioridade-a.prioridade||(a.prazo??Infinity)-(b.prazo??Infinity)||a.id.localeCompare(b.id));
}
export function prioridadesDoMes(s:EstadoJogo):ItemAgenda[]{
 if(s.fim)return [];
 const itens=compromissosDoGoverno(s).filter(x=>x.status!=='concluido'&&x.status!=='aguardando');
 if(s.ev&&s.evRes==null)itens.push({id:`evento-${s.mes}-${s.ev.id}`,titulo:'Responder ao acontecimento',descricao:s.ev.t+'. Sua resposta precisa ser registrada antes de fechar este mês.',status:'pendente',prioridade:90,acao:'Responder acontecimento',destino:{secao:'gabinete',ancora:'decisao-crise'}});
 if(!itens.length)itens.push({id:`proposta-${s.mes}`,titulo:'Escolha sua próxima prioridade',descricao:'Escreva uma ideia e peça ao gabinete alternativas com custos e ritos.',status:'pendente',prioridade:1,acao:'Conversar com o gabinete',destino:{secao:'gabinete',ancora:'assessoria-presidencial'}});
 return itens.sort((a,b)=>b.prioridade-a.prioridade||a.id.localeCompare(b.id)).slice(0,3);
}
