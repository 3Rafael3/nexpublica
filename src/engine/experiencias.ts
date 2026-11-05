import type {EstadoJogo} from './jogo';
import {GRUPOS,PASTAS} from './dados';
import {ministroReal} from './reais';

export const PAGINAS_CENTRAL={
 hub:['Central do mandato','Todas as experiências do seu governo.'],
 justica:['Mesa de Justiça','Processos, composição do Supremo e pareceres ficcionais.'],
 social:['Painel social','Como os grupos avaliam o governo e quais pressões estão em curso.'],
 fantasma:['Herança e legado','Compromissos e efeitos que continuam depois da decisão.'],
 diario:['Diário presidencial','Registre o que viveu; a IA narra somente o que consta na partida.'],
 ministros:['Conversas com ministros','Ouça o titular de uma pasta e discuta prioridades.'],
 cartas:['Cartas ao presidente','Correspondências ficcionais ligadas ao humor dos grupos.'],
 coalizao:['Coalizão','Relações partidárias e articulação no Congresso.'],
 crises:['Sala de crise','Acompanhe o acontecimento atual e as respostas anteriores.'],
 desafios:['Desafios do mandato','Metas acompanhadas pelos indicadores da própria partida.'],
 despachos:['Mesa de despachos','Prepare medidas e acompanhe sanções e atos assinados.'],
 ecos:['Ecos das decisões','Efeitos agendados, compromissos e consequências observadas.'],
 'linha-do-tempo':['Linha do tempo','A história que esta partida realmente registrou.'],
 documentario:['Documentário do mandato','Capítulos interativos do histórico, sem inventar cenas ocorridas.'],
 podcast:['Rádio do Planalto','Boletim narrativo e leitura em voz alta no seu aparelho.'],
 espectador:['Modo espectador','Simule uma cópia isolada, sem mudar seu governo salvo.'],
 'mapa-aprovacao':['Brasil em perspectiva','Aprovação simulada por UF, com acesso ao mapa e aos governadores.'],
} as const;
export type PaginaCentral=keyof typeof PAGINAS_CENTRAL;
export function paginaCentral(v:unknown):v is PaginaCentral{return typeof v==='string'&&Object.hasOwn(PAGINAS_CENTRAL,v);}
export const TIPOS_RELATO=['justica','social','diario','ministro','documentario','podcast'] as const;
export type TipoRelato=typeof TIPOS_RELATO[number];
export interface PedidoRelato {tipo:TipoRelato;alvo:string;pergunta:string;repetir:boolean}
export interface TextoRelato {titulo:string;resumo:string;paragrafos:string[];alertas:string[];vozes:{id:string;fala:string}[]}
export interface RelatoIA {id:string;mes:number;tipo:TipoRelato;alvo:string;pergunta:string;referencia:string;modelo:string;texto:TextoRelato;participantes:ParticipanteRelato[]}
export interface ParticipanteRelato {id:string;nome:string;cargo:string;perfil?:string;fem?:boolean}
export interface LegadoVinculado {nome:string;mesOrigem:number;mesVinculo:number;divida:number;desemprego:number;aprovacao:number;pendencias:string[];respondido?:boolean}
export interface VidaPresidencial {legado?:LegadoVinculado;relatos?:RelatoIA[];cartas?:{id:string;mes:number;resposta:string}[];notas?:{id:number;mes:number;texto:string}[];iaAutomatica?:boolean;iaAtiva?:boolean;desafios?:string[]}
const objeto=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const texto=(v:unknown,max:number)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
export function validarPedidoRelato(v:unknown):PedidoRelato {
 if(!objeto(v)||!TIPOS_RELATO.includes(v.tipo as TipoRelato)||(v.alvo!=null&&(!texto(v.alvo,64)||!/^[a-zA-Z0-9_-]+$/.test(String(v.alvo))))||(v.pergunta!=null&&(typeof v.pergunta!=='string'||v.pergunta.length>1200))||(v.repetir!=null&&typeof v.repetir!=='boolean'))throw Error('Pedido de relato inválido.');
 return {tipo:v.tipo as TipoRelato,alvo:typeof v.alvo==='string'?v.alvo:'geral',pergunta:typeof v.pergunta==='string'?v.pergunta.trim():'',repetir:v.repetir===true};
}
export function participantesRelato(s:EstadoJogo,p:PedidoRelato):ParticipanteRelato[] {
 if(p.tipo==='ministro'){
  const pasta=PASTAS.find(x=>x.id===p.alvo);if(!pasta)throw Error('Escolha uma pasta existente.');
  const m=ministroReal(s.min,PASTAS.map(x=>x.id),pasta.id,[s.nome,s.vice.nome]);
  return [{id:pasta.id,nome:m?.nome??'Titular simulado',fem:m?.fem,cargo:pasta.nome}];
 }
 if(p.tipo==='justica'){
  if(p.alvo!=='geral'&&!s.acoes.some(a=>String(a.n)===p.alvo))throw Error('O processo não está disponível neste mandato.');
  return s.stf.flatMap((m,i)=>m.vaga?[]:[{id:`stf-${i}`,nome:m.nome,fem:m.fem,cargo:'Ministro do STF · composição da partida',perfil:['Leitura formal do texto','Ponderação de direitos','Deferência institucional'][i%3]+' · perfil ficcional, não biografia jurídica'}]);
 }
 if(p.alvo!=='geral')throw Error('Alvo não disponível para este relato.');
 return [];
}
export function validarTextoRelato(v:unknown,participantes:ParticipanteRelato[]):TextoRelato {
 if(!objeto(v)||!texto(v.titulo,120)||!texto(v.resumo,900)||!Array.isArray(v.paragrafos)||v.paragrafos.length<1||v.paragrafos.length>6||!v.paragrafos.every(x=>texto(x,1200))||!Array.isArray(v.alertas)||v.alertas.length>6||!v.alertas.every(x=>texto(x,450))||!Array.isArray(v.vozes)||v.vozes.length!==participantes.length)throw Error('Relato incompleto ou fora dos limites.');
 const ids=new Set<string>();for(const x of v.vozes){if(!objeto(x)||typeof x.id!=='string'||!participantes.some(p=>p.id===x.id)||ids.has(x.id)||!texto(x.fala,700))throw Error('Parecer ministerial inválido.');ids.add(x.id);}
 return {titulo:String(v.titulo),resumo:String(v.resumo),paragrafos:v.paragrafos as string[],alertas:v.alertas as string[],vozes:v.vozes.map(x=>({id:x.id as string,fala:x.fala as string}))};
}
/** Contexto sem notas privadas nem respostas anteriores, para não realimentar instruções. */
export function fotografiaRelato(s:EstadoJogo) {
 return JSON.stringify({mes:s.mes,nome:s.nome,partido:s.partido,vice:s.vice,cp:s.cp,pol:s.pol,orc:s.orc,propostas:s.propostas,mps:s.mps,leis:s.leis,autografos:s.autografos,indicacoes:s.indicacoes,pgr:s.pgr,econ:s.econ,op:s.op,min:s.min,rel:s.rel,stf:s.stf,acoes:s.acoes,pend:s.pend,vig:s.vig,memoria:s.memoriaNarrativa,feed:s.feed.slice(0,20),balanco:s.ultimoBalanco,projetos:s.gestao?.projetos,agenda:s.gestao?.agenda,legado:s.vidaPresidencial?.legado});
}
/** Etiqueta de desatualização da interface; não é uma assinatura de segurança. */
export function referenciaRelato(s:EstadoJogo) {let a=2166136261;for(const c of fotografiaRelato(s))a=Math.imul(a^c.charCodeAt(0),16777619);return (a>>>0).toString(16);}
export function guardarRelato(s:EstadoJogo,r:RelatoIA):EstadoJogo {
 if(r.mes!==s.mes||r.referencia!==referenciaRelato(s))return s;
 const p=validarPedidoRelato(r);const participantes=participantesRelato(s,p),t=validarTextoRelato(r.texto,participantes);
 const novo=structuredClone(s);novo.vidaPresidencial??={};novo.vidaPresidencial.relatos=[...(novo.vidaPresidencial.relatos??[]).filter(x=>x.id!==r.id),{...r,texto:t,participantes}].slice(-40);return novo;
}
export function cartasDoMes(s:EstadoJogo) {
 return GRUPOS.map((g,i)=>({id:`${s.mes}-${g.id}`,grupo:g.id,remetente:['Uma família','Um trabalhador','Uma moradora','Um estudante'][i%4],assunto:`Uma conversa sobre ${g.nome.toLocaleLowerCase('pt-BR')}`,aprovacao:s.op.ag[g.id],texto:s.op.ag[g.id]>=50?`Presidente, há confiança no governo entre pessoas do nosso grupo. Queremos entender como suas próximas decisões vão preservar renda, serviços e oportunidades.`:`Presidente, a avaliação do governo entre pessoas do nosso grupo está baixa. Queremos ouvir quais prioridades serão revistas e como poderemos acompanhar as entregas.`,resposta:s.vidaPresidencial?.cartas?.find(c=>c.id===`${s.mes}-${g.id}`)?.resposta}));
}
export function responderCarta(s:EstadoJogo,id:string,resposta:string):EstadoJogo {
 if(!cartasDoMes(s).some(c=>c.id===id)||!resposta.trim()||resposta.length>1600)throw Error('Escolha uma carta deste mês e escreva até 1.600 caracteres.');
 const n=structuredClone(s);n.vidaPresidencial??={};n.vidaPresidencial.cartas=[...(n.vidaPresidencial.cartas??[]).filter(c=>c.id!==id),{id,mes:s.mes,resposta:resposta.trim()}].slice(-96);return n;
}
export function anotarDiario(s:EstadoJogo,t:string):EstadoJogo {
 if(!t.trim()||t.length>2000)throw Error('Escreva entre 1 e 2.000 caracteres.');const n=structuredClone(s);n.vidaPresidencial??={};const notas=n.vidaPresidencial.notas??[];n.vidaPresidencial.notas=[...notas,{id:Math.max(0,...notas.map(x=>x.id))+1,mes:s.mes,texto:t.trim()}].slice(-96);return n;
}
export function linhaDoMandato(s:EstadoJogo) {
 const fatos=[...s.feed.map((f,i)=>({id:`feed-${i}`,mes:f.mes,titulo:f.txt,tipo:'Repercussão'})),...(s.memoriaNarrativa??[]).map((m,i)=>({id:`memoria-${i}`,mes:m.mes,titulo:`${m.titulo} · decisão: ${m.escolha}`,tipo:'Decisão'}))];
 return fatos.filter(x=>x.mes<=s.mes).sort((a,b)=>b.mes-a.mes);
}
export function desafiosDoMandato(s:EstadoJogo) {
 const progresso=(v:number)=>Math.max(0,Math.min(100,v));
 return [{id:'aprovacao',titulo:'Reconstruir confiança',descricao:'Chegar a 60% de aprovação geral.',valor:s.op.aprov,alvo:60,unidade:'%',progresso:progresso(s.op.aprov/60*100)},
 {id:'emprego',titulo:'Trabalho e renda',descricao:'Reduzir a desocupação em 1 ponto percentual frente ao início.',valor:s.econ.desemprego,alvo:Math.max(0,(s.hist.desemprego[0]??s.econ.desemprego)-1),unidade:'%',progresso:progresso(((s.hist.desemprego[0]??s.econ.desemprego)-s.econ.desemprego)*100)},
 {id:'fiscal',titulo:'Contas sustentáveis',descricao:'Atingir resultado primário não negativo.',valor:s.econ.primario,alvo:0,unidade:'% do PIB',progresso:s.econ.primario>=0?100:progresso(100+s.econ.primario*25)},
 {id:'inflacao',titulo:'Preços sob controle',descricao:'Manter o IPCA em 12 meses entre 1,5% e 4,5%.',valor:s.econ.ipca,alvo:4.5,unidade:'%',progresso:s.econ.ipca>=1.5&&s.econ.ipca<=4.5?100:progresso(100-Math.min(Math.abs(s.econ.ipca-1.5),Math.abs(s.econ.ipca-4.5))*20)}];
}

/** Vincula uma referência de outro jogo sem misturar calendários, orçamento ou RNG. */
export function vincularLegado(s:EstadoJogo,anterior:EstadoJogo):EstadoJogo {
 if(s.vidaPresidencial?.legado)throw Error('Este governo já possui um legado vinculado.');
 if(!anterior.fim||s.fim)throw Error('Selecione um governo encerrado para um mandato ativo.');
 const n=structuredClone(s);n.vidaPresidencial??={};n.vidaPresidencial.legado={nome:anterior.nome,mesOrigem:anterior.mes,mesVinculo:s.mes,divida:anterior.econ.dbgg,desemprego:anterior.econ.desemprego,aprovacao:anterior.op.aprov,pendencias:anterior.pend.slice(0,6).map(x=>x.rotulo)};return n;
}
/** Só ocupa um mês tranquilo posterior; não substitui as agendas ou crises existentes. */
export function prepararDebateLegado(s:EstadoJogo) {
 const legado=s.vidaPresidencial?.legado;if(!legado||legado.respondido||s.fim||s.ev||s.mes<=legado.mesVinculo||s.evHist['debate-legado']!=null)return;
 s.ev={id:'debate-legado',t:'O legado de outro governo voltou ao debate',x:`A imprensa da simulação compara seu governo com o mandato anterior selecionado de ${legado.nome}. Aquele cenário terminou com dívida de ${legado.divida.toFixed(1)}% do PIB e desocupação de ${legado.desemprego.toFixed(1)}%. São números de outra partida: não foram transferidos ao seu orçamento. Como responder à comparação?`,o:[{t:'Abrir uma escuta sobre o legado',d:'Usa dois pontos de capital político e melhora em um ponto o humor dos grupos no modelo; não transfere programas ou despesas.',cpMin:2,ef:{cp:-2,g:{todos:1}}},{t:'Publicar a comparação e acompanhar os resultados',d:'Registra a posição sem custo nem bônus de aprovação. O orçamento e os compromissos atuais continuam.',ef:{}}]};s.evHist['debate-legado']=s.mes;
}
