import {describe,it,expect} from 'vitest';
import {novoJogo,prepararMes,resolverEvento,migrar} from './jogo';
import {etapaTutorial,orientarTutorial} from './tutorial';
const estado=()=>prepararMes(novoJogo({nome:'Teste',esp:'centro',dif:'normal',comp:['inflacao','pib','divida']},42));
describe('tutorial durante a partida',()=>{
 it('acompanha decisões e avanço reais; conhecer propostas não assina nada',()=>{let s=orientarTutorial(estado(),'iniciar');expect(etapaTutorial(s)).toBe('decidir');s=resolverEvento(s,0);expect(etapaTutorial(s)).toBe('propor');const {tutorial,...antes}=s;const n=orientarTutorial(s,'propostas');const {tutorial:t,...depois}=n;expect(depois).toEqual(antes);expect(etapaTutorial(n)).toBe('avancar');expect(etapaTutorial({...n,mes:1})).toBe('resultado');expect(etapaTutorial(orientarTutorial({...n,mes:1},'concluir'))).toBeNull();});
 it('pula e reabre sem impedir a partida, e não força orientação em save antigo',()=>{const s=estado();expect(etapaTutorial(s)).toBeNull();const n=orientarTutorial(s,'iniciar');expect(etapaTutorial(orientarTutorial(n,'pular'))).toBeNull();const aberto=orientarTutorial({...n,mes:17},'iniciar');expect(aberto.tutorial?.inicio).toBe(17);expect(migrar(JSON.parse(JSON.stringify(aberto)))?.tutorial).toEqual(aberto.tutorial);});
 it('não conclui antes de avançar, nem exige crise ou chamada paga',()=>{let s=orientarTutorial(estado(),'iniciar');s.ev=null;expect(etapaTutorial(s)).toBe('propor');s=orientarTutorial(s,'concluir');expect(s.tutorial?.concluido).toBeUndefined();expect(etapaTutorial({...s,fim:{tipo:'eleito'}})).toBeNull();});
});
