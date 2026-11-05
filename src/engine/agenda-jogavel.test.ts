import {describe,it,expect} from 'vitest';
import {novoJogo,prepararMes} from './jogo';
import {compromissosDoGoverno,prioridadesDoMes} from './agenda-jogavel';
import {conversarGovernador,despachar} from './gestao';
import {MEDIDAS} from './dados';
import {fioDaConversa,type ConsultaGabinete} from './gabinete-ia';
const novo=()=>prepararMes(novoJogo({nome:'Teste',esp:'centro',dif:'normal',comp:['inflacao','pib','divida']},42));
describe('agenda jogável derivada',()=>{
 it('não altera save nem sorteio e limita a três prioridades reais',()=>{let s=novo();s.mes=3;s.cp=90;for(const uf of ['SP','RJ','MG'])s=conversarGovernador(s,uf,'pactuar').s;s.mes=6;const antes=structuredClone(s);const p=prioridadesDoMes(s);expect(p).toHaveLength(3);expect(p[0].status).toBe('atrasado');expect(s).toEqual(antes);expect(compromissosDoGoverno(s).every(x=>x.id.startsWith('acordo-'))).toBe(true);});
 it('encaminha acordo atrasado à UF correta e só mostra conclusão registrada',()=>{let s=novo();s.mes=2;s.cp=99;s=conversarGovernador(s,'BA','pactuar','saude').s;s.mes=5;const a=compromissosDoGoverno(s)[0];expect(a.status).toBe('atrasado');expect(a.destino).toMatchObject({secao:'pais',uf:'BA',ancora:'conversa-governador-uf'});const id=s.gestao!.estados.BA.acordos[0].id;s=conversarGovernador(s,'BA','concluir','saude',id).s;expect(compromissosDoGoverno(s)[0].status).toBe('concluido');});
 it('prioriza sanção e mantém referência ao modal específico',()=>{const s=novo();s.autografos=[{n:12,titulo:'Projeto aprovado',d:'Texto',tipo:'PL',ideo:0,mes:0,origem:'governo',acrescimos:[]}];expect(prioridadesDoMes(s)[0]).toMatchObject({id:'sancao-12',destino:{sancao:12},prazo:1});});
 it('distingue etapa futura, pendente e tramitação encerrada sem inventar entrega',()=>{let s=novo();s.mes=2;s.cp=99;s=despachar(s,MEDIDAS.find(m=>m.tipo==='PL')!.id).s;const p=s.gestao!.projetos[0];expect(compromissosDoGoverno(s)[0].status).toBe('aguardando');s.mes=p.prontoEm;expect(compromissosDoGoverno(s)[0].status).toBe('pendente');p.fase='encerrado';p.desfecho='rejeitado';expect(compromissosDoGoverno(s)[0]).toMatchObject({status:'concluido',descricao:expect.stringContaining('rejeitado')});});
 it('não cria pendência fictícia em save antigo ou agenda livre',()=>{const s=novo();delete s.gestao;s.ev=null;expect(compromissosDoGoverno(s)).toEqual([]);expect(prioridadesDoMes(s)[0].destino).toMatchObject({secao:'gabinete',ancora:'assessoria-presidencial'});});
});
describe('fio observado das discussões',()=>{
 const c=(id:string,anteriorId?:string)=>({id,anteriorId}) as ConsultaGabinete;
 it('ordena a conversa pelo vínculo explícito, sem misturar outros assuntos',()=>{const a=c('a'),b=c('b','a'),x=c('x'),d=c('d','b');expect(fioDaConversa([x,b,a,d],d).map(x=>x.id)).toEqual(['a','b','d']);});
 it('aceita histórico antigo, referências ausentes e interrompe ciclos',()=>{expect(fioDaConversa([c('a')],c('a')).map(x=>x.id)).toEqual(['a']);expect(fioDaConversa([],c('a','ausente')).map(x=>x.id)).toEqual(['a']);const a=c('a','b'),b=c('b','a');expect(fioDaConversa([a,b],a)).toHaveLength(2);});
});
