import type {EstadoJogo} from './jogo';
import type {Evento,GrupoId} from './dados';

export interface FioEvento {id:string;origem:string;mesOrigem:number;escolha:string;resposta:number;prazo:number;etapa:1|2;exibido?:number;concluido?:number}
const TEMAS:Record<string,{tema:string;grupo:GrupoId}>={
 enchente:{tema:'a resposta às enchentes',grupo:'pobres'},
 seca:{tema:'a resposta à seca',grupo:'pobres'},
 dengue:{tema:'o enfrentamento da dengue',grupo:'jovens'},
 servidores:{tema:'a negociação com os servidores',grupo:'serv'},
 caminhoneiros:{tema:'a resposta aos bloqueios nas rodovias',grupo:'agro'},
};
const idEvento=(f:FioEvento)=>`continuidade:${f.id}:${f.etapa}`;
/** Chamado somente depois da resposta validada. Não reconstrói escolhas de saves antigos. */
export function registrarContinuidade(s:EstadoJogo) {
 if(!s.ev||s.evRes==null)return;
 const ativo=s.eventosEncadeados?.find(f=>idEvento(f)===s.ev!.id&&f.concluido==null);
 if(ativo){
  if(ativo.etapa===1&&s.evRes===0){ativo.etapa=2;ativo.prazo=s.mes+3;delete ativo.exibido;}
  else ativo.concluido=s.mes;
  return;
 }
 if(!TEMAS[s.ev.id]||s.eventosEncadeados?.some(f=>f.origem===s.ev!.id&&f.mesOrigem===s.mes))return;
 s.eventosEncadeados=[...(s.eventosEncadeados??[]),{id:`${s.ev.id}-${s.mes}`,origem:s.ev.id,mesOrigem:s.mes,escolha:s.ev.o[s.evRes].t,resposta:s.evRes,prazo:s.mes+2,etapa:1 as const}].slice(-24);
}
/** Entra apenas numa agenda livre; conserva todos os sorteios e eventos prioritários. */
export function prepararContinuidade(s:EstadoJogo) {
 if(s.fim||s.ev)return;
 const f=s.eventosEncadeados?.filter(f=>f.concluido==null&&f.prazo<=s.mes&&TEMAS[f.origem]).sort((a,b)=>a.prazo-b.prazo||a.mesOrigem-b.mesOrigem)[0];
 if(!f)return;
 const {tema,grupo}=TEMAS[f.origem];
 const x=`Naquela decisão, você escolheu “${f.escolha}”. `;
 const evento:Evento=f.etapa===1?{
  id:idEvento(f),t:f.resposta===2?'A decisão anterior virou cobrança':'Sua resposta precisa de acompanhamento',
  x:x+(f.resposta===2?`Representantes dos grupos afetados pedem que o governo retome ${tema}.`:`Representantes dos grupos afetados querem discutir os próximos passos sobre ${tema}.`)+' A reunião trata de coordenação e avaliação: não cria verba, lei ou obra.',
  o:[{t:'Abrir uma mesa de acompanhamento',d:'Custa 4 de capital político. Melhora em 1 ponto o humor do grupo envolvido e agenda uma revisão para daqui a pelo menos três meses.',cpMin:4,ef:{cp:-4,g:{[grupo]:1}}},{t:'Manter a decisão e encerrar esta rodada de diálogo',d:'Sem gasto novo ou custo de capital político. O humor do grupo cai 1 ponto. Os efeitos da decisão original continuam.',ef:{g:{[grupo]:-1}}}],
 }:{id:idEvento(f),t:'A mesa de acompanhamento voltou à sua agenda',x:x+`O prazo de revisão sobre ${tema} chegou. É hora de decidir como prestar contas do diálogo. A simulação não certifica serviços ou obras entregues.`,o:[{t:'Publicar a avaliação e ouvir os participantes',d:'Custa 2 de capital político. Melhora em 1 ponto o humor do grupo e conclui este ciclo de diálogo, sem alterar o programa original.',cpMin:2,ef:{cp:-2,g:{[grupo]:1}}},{t:'Encerrar o acompanhamento sem nova reunião',d:'Sem custo de capital político. O humor do grupo cai 1 ponto pela falta de retorno; o ciclo termina.',ef:{g:{[grupo]:-1}}}]};
 s.ev=evento;s.evRes=null;f.exibido=s.mes;s.evHist[evento.id]=s.mes;
}
export function fioDoEvento(s:EstadoJogo){return s.eventosEncadeados?.find(f=>s.ev?.id.startsWith(`continuidade:${f.id}:`));}
export function retornoAgendado(s:EstadoJogo){return s.eventosEncadeados?.find(f=>f.concluido==null&&f.origem===s.ev?.id&&f.mesOrigem===s.mes);}
