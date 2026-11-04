import type {EstadoJogo} from './jogo';
import {PASTAS} from './dados';

export interface TextoCapitulo {
 titulo:string; abertura:string; continuidade:string; proximoPasso:string;
 vozes:{pasta:string;fala:string}[];
 opcoes:{indice:number;titulo:string;descricao:string;direcao:string}[];
}
export interface CapituloIA {id:string;mes:number;evento:string|null;modelo:string;titulares?:{pasta:string;nome:string;partido:string;fem?:boolean}[];texto:TextoCapitulo}
export interface MemoriaNarrativa {mes:number;evento:string;titulo:string;escolha:string;direcao:string}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const str=(v:unknown,max:number)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;

/** A IA escreve a cena; índices e efeitos permanecem vinculados às opções do motor. */
export function validarTextoCapitulo(v:unknown,numeroOpcoes:number):TextoCapitulo {
 if(!obj(v)||!str(v.titulo,100)||!str(v.abertura,1000)||!str(v.continuidade,650)||!str(v.proximoPasso,350)
  ||!Array.isArray(v.vozes)||v.vozes.length>3||!Array.isArray(v.opcoes)||v.opcoes.length!==numeroOpcoes)throw Error('Capítulo narrativo incompleto.');
 const pastas=new Set<string>(),indices=new Set<number>();
 for(const voz of v.vozes){if(!obj(voz)||!PASTAS.some(p=>p.id===voz.pasta)||pastas.has(String(voz.pasta))||!str(voz.fala,300))throw Error('Voz do gabinete inválida.');pastas.add(String(voz.pasta));}
 for(const o of v.opcoes){if(!obj(o)||!Number.isInteger(o.indice)||Number(o.indice)<0||Number(o.indice)>=numeroOpcoes||indices.has(Number(o.indice))||!str(o.titulo,100)||!str(o.descricao,400)||!str(o.direcao,400))throw Error('Escolha narrativa inválida.');indices.add(Number(o.indice));}
 // Descarta qualquer campo extra: textos não transportam deltas, instruções ou código executável.
 return {titulo:String(v.titulo),abertura:String(v.abertura),continuidade:String(v.continuidade),proximoPasso:String(v.proximoPasso),vozes:v.vozes.map(x=>({pasta:x.pasta,fala:x.fala})),opcoes:v.opcoes.map(x=>({indice:x.indice,titulo:x.titulo,descricao:x.descricao,direcao:x.direcao})).sort((a,b)=>a.indice-b.indice)};
}
/** Valores dos efeitos variam com o PIB: não fixa uma quantia nominal diferente no rótulo. */
export function tituloOpcaoEvento(s:EstadoJogo,indice:number,preferido?:string) {
 if(s.ev?.id==='enchente'&&indice===0)return 'Crédito extraordinário para a emergência';
 if(s.ev?.id==='enchente'&&indice===1)return 'Ajuda temporária dentro do orçamento';
 return preferido??s.ev?.o[indice]?.t??'Resposta';
}
export function capituloAtual(s:EstadoJogo):CapituloIA|undefined {
 const c=s.capituloIA;return c?.mes===s.mes&&c.evento===(s.ev?.id??null)?c:undefined;
}
export function guardarCapitulo(s0:EstadoJogo,c:CapituloIA):EstadoJogo {
 if(c.mes!==s0.mes||c.evento!==(s0.ev?.id??null)||s0.fim||capituloAtual(s0))return s0;
 const texto=validarTextoCapitulo(c.texto,s0.ev?.o.length??0);
 const s=structuredClone(s0);s.capituloIA={id:c.id,mes:c.mes,evento:c.evento,modelo:c.modelo,titulares:structuredClone(c.titulares),texto};
 if(s.evRes!=null)registrarEscolhaNarrativa(s,s.evRes);
 return s;
}
/** Registra memória, sem alterar economia, aprovação, calendário, orçamento ou sorteio. */
export function registrarEscolhaNarrativa(s:EstadoJogo,indice:number) {
 const c=capituloAtual(s),o=s.ev?.o[indice],texto=c?.texto.opcoes.find(o=>o.indice===indice);
 if(!c||!o||!texto||!s.ev||s.evRes!==indice||s.memoriaNarrativa?.some(m=>m.mes===s.mes&&m.evento===s.ev!.id))return;
 s.memoriaNarrativa=[...(s.memoriaNarrativa??[]),{mes:s.mes,evento:s.ev.id,titulo:c.texto.titulo,escolha:tituloOpcaoEvento(s,indice),direcao:texto.direcao}].slice(-48);
}
