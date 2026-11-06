import type {EstadoJogo} from './jogo';
export interface TutorialMandato {inicio:number;propostasVistas?:boolean;dispensado?:boolean;concluido?:boolean}
export type EtapaTutorial='decidir'|'propor'|'avancar'|'resultado';
export function etapaTutorial(s:EstadoJogo):EtapaTutorial|null {
 const t=s.tutorial;if(!t||t.dispensado||t.concluido||s.fim)return null;
 if(s.mes>t.inicio)return 'resultado';
 if(s.ev&&s.evRes==null)return 'decidir';
 if(!t.propostasVistas)return 'propor';
 return 'avancar';
}
/** Orientação não decide, não chama IA e não consome agenda, CP ou aleatoriedade. */
export function orientarTutorial(s:EstadoJogo,acao:'iniciar'|'propostas'|'pular'|'concluir'):EstadoJogo {
 const n=structuredClone(s);
 if(acao==='iniciar'){n.tutorial={inicio:s.mes};return n;}
 if(!n.tutorial)return s;
 if(acao==='propostas')n.tutorial.propostasVistas=true;
 if(acao==='pular')n.tutorial.dispensado=true;
 if(acao==='concluir'&&etapaTutorial(s)==='resultado')n.tutorial.concluido=true;
 return n;
}
