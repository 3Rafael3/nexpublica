'use client';
import type {EstadoJogo} from '@/engine/jogo';
import {etapaTutorial} from '@/engine/tutorial';
const PASSOS={
 decidir:{n:1,titulo:'Primeiro, uma decisão.',texto:'Toque numa resposta para conferir os efeitos. Você só decide ao confirmar.',acao:'Ver acontecimento'},
 propor:{n:2,titulo:'Agora, pense no próximo passo.',texto:'Conheça a escrita livre. Os ministros analisam quando você pedir; encaminhar uma medida exige outra confirmação.',acao:'Conhecer as propostas'},
 avancar:{n:3,titulo:'Faça o tempo andar.',texto:'Uma proposta é opcional. Ao encerrar o mês, a economia e as pendências avançam e o país responde.',acao:'Revisar e encerrar o mês'},
 resultado:{n:4,titulo:'Sua primeira rodada terminou.',texto:'Compare os resultados e escolha o próximo movimento. Aprovação, emprego e contas públicas podem reagir em ritmos diferentes.',acao:'Ver o que mudou'},
};
export default function TutorialJogavel({s,onAcao,onPular,onIniciar}:{s:EstadoJogo;onAcao:(etapa:keyof typeof PASSOS)=>void;onPular:()=>void;onIniciar:()=>void}){
 const etapa=etapaTutorial(s);
 if(!etapa)return <button className="tutorial-reabrir" onClick={onIniciar}>Como jogar · orientação rápida →</button>;
 const p=PASSOS[etapa];
 return <aside className="tutorial-jogavel" aria-label="Aprenda jogando"><div className="tutorial-cabecalho"><span className="lbl">Aprenda jogando · {p.n} de 4</span><button onClick={onPular}>Pular orientação</button></div><div className="tutorial-progresso" aria-hidden="true">{[1,2,3,4].map(n=><i key={n} data-concluido={n<=p.n}/>)}</div><div key={etapa} className="tutorial-passo"><h2>{p.titulo}</h2><p>{p.texto}</p><button className="btn gold sm" onClick={()=>onAcao(etapa)}>{p.acao} <span aria-hidden="true">→</span></button></div></aside>;
}
