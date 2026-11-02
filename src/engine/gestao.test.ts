import { describe,expect,it } from 'vitest';
import { GOVERNADORES, aprovacaoEstadual, identidadePolitica, pesoUF, estadoFederativo } from './federacao';
import { conversarGovernador, despachar, gestaoDoMandato, movimentarProjeto, vagasAgenda } from './gestao';
import { novoJogo, migrar, sancionar, avancarMes, prepararMes, resolverEvento, type EstadoJogo } from './jogo';
import { MEDIDAS, PARTIDOS } from './dados';

const novo=()=>novoJogo({nome:'Lula',modo:'eleito',dif:'normal',comp:['inflacao','pib','divida']},812);
const medida=(tipo:string)=>MEDIDAS.find(m=>m.tipo===tipo)!.id;
function favoravel():EstadoJogo {const s=novo();s.mes=1;s.cp=99;s.op.aprov=96;for(const p of PARTIDOS)s.rel[p.id]=99;return s;}
const mesSeguinte=(s:EstadoJogo)=>({...s,mes:s.mes+1});
function mover(s:EstadoJogo,id:string,a:'parecer'|'pauta'|'substitutivo'|'votar') {const r=movimentarProjeto(s,id,a);expect(r.erro).toBeUndefined();return r.s;}
function camaraPL() {
 let s=despachar(favoravel(),medida('PL')).s;const id=s.gestao!.projetos[0].id;s=mesSeguinte(s);
 s=mover(s,id,'parecer');s=mover(s,id,'pauta');s=mover(s,id,'votar');
 return {s,id};
}
describe('base nominal e representação política',()=>{
 it('possui27 governadores eleitos, uma identidade auditável porUF e partido real',()=>{
  expect(GOVERNADORES).toHaveLength(27);expect(new Set(GOVERNADORES.map(g=>g.uf)).size).toBe(27);
  expect(new Set(GOVERNADORES.map(g=>g.codigo)).size).toBe(27);
  expect(GOVERNADORES.every(g=>g.partido!=='PSL'&&g.fonte.includes('tse.jus.br')&&g.posse==='2027-01-06')).toBe(true);
 });
 it('identifica PT em vermelho e PL/Flávio em azul, inclusive no cenário hipotético',()=>{
  expect(identidadePolitica(novo()).governo).toBe('#E34B51');
  expect(identidadePolitica({nome:'Flávio Bolsonaro',partido:'PL'}).governo).toBe('#397CEB');
 });
});
describe('aprovação estadual explicável',()=>{
 it('a média das27UFs coincide com a nacional e cada explicação recompõe o percentual',()=>{
  const s=novo(),antes=structuredClone(s),dados=aprovacaoEstadual(s);
  const media=Object.entries(dados).reduce((a,[uf,d])=>a+d.valor*pesoUF(uf),0);
  expect(media).toBeCloseTo(s.op.aprov,8);
  for(const d of Object.values(dados)){expect(d.valor).toBeGreaterThanOrEqual(3);expect(d.valor).toBeLessThanOrEqual(96);expect(40+d.fatores.reduce((a,f)=>a+f.valor,0)).toBeCloseTo(d.valor,5);}
  expect(s).toEqual(antes);
 });
 it('acompanha preços e emprego da partida, sem usar votos históricos como aprovação',()=>{
  const s=novo(),a=aprovacaoEstadual(s);const pior={...s,op:{...s.op,aprov:s.op.aprov-8,ag:Object.fromEntries(Object.entries(s.op.ag).map(([g,v])=>[g,v-8])) as typeof s.op.ag}};
  const b=aprovacaoEstadual(pior);expect(b.SP.valor).toBeLessThan(a.SP.valor);
  expect(b.BA.valor).toBeLessThan(a.BA.valor);
 });
 it('mantém a média coerente depois de uma ação localizada e não altera a economia por uma conversa',()=>{
  const s=novo(),r=conversarGovernador(s,'SP','ouvir');expect(r.erro).toBeUndefined();
  const d=aprovacaoEstadual(r.s);expect(Object.entries(d).reduce((a,[uf,v])=>a+v.valor*pesoUF(uf),0)).toBeCloseTo(r.s.op.aprov,8);
  expect(r.s.econ).toEqual(s.econ);expect(r.s.rng).toBe(s.rng);
 });
});
describe('agenda e diálogo federativo',()=>{
 it('permite dois despachos distintos no mesmo mês, preservando ambos os efeitos e registros',()=>{
  let s=novo();const decretos=MEDIDAS.filter(m=>m.tipo==='Decreto').slice(0,2);
  for(const m of decretos){const r=despachar(s,m.id);expect(r.erro).toBeUndefined();s=r.s;}
  expect(s.gestao!.despachos).toHaveLength(2);expect(vagasAgenda(s)).toBe(1);
  for(const m of decretos)expect(s.vig.some(v=>v.id===m.id)).toBe(true);
 });
 it('impede repetição mensal, gasto sem capital e o quarto compromisso',()=>{
  let s=novo();s=conversarGovernador(s,'SP','ouvir').s;
  expect(conversarGovernador(s,'SP','ouvir').s).toBe(s);
  s=conversarGovernador(s,'BA','ouvir').s;s=conversarGovernador(s,'MG','ouvir').s;
  expect(vagasAgenda(s)).toBe(0);expect(conversarGovernador(s,'RJ','ouvir').s).toBe(s);
  expect(conversarGovernador({...novo(),cp:1},'SP','ouvir').erro).toBeTruthy();
  expect(vagasAgenda(mesSeguinte(s))).toBe(3);
 });
 it('acordo não se conclui no mesmo mês, gera cobrança por atraso e só é entregue uma vez',()=>{
  const origem=novo();let s=conversarGovernador(origem,'BA','pactuar','saude').s;const acordo=estadoFederativo(s,'BA').acordos[0];
  expect(estadoFederativo(origem,'BA').acordos).toHaveLength(0);
  expect(conversarGovernador(s,'BA','concluir','saude',acordo.id).s).toBe(s);
  s={...s,mes:acordo.prazo+1};const antes=aprovacaoEstadual(s).BA.valor;
  const r=conversarGovernador(s,'BA','concluir','saude',acordo.id);expect(r.erro).toBeUndefined();
  expect(aprovacaoEstadual(r.s).BA.valor).toBeGreaterThan(antes);
  expect(conversarGovernador(r.s,'BA','concluir','saude',acordo.id).s).toBe(r.s);
 });
 it('abre saves antigos sem campo gestao e preserva os novos registros na migração',()=>{
  const antigo=novo();delete antigo.gestao;expect(vagasAgenda(antigo)).toBe(3);expect(gestaoDoMandato(antigo).projetos).toEqual([]);
  const novoSave=conversarGovernador(antigo,'AC','ouvir').s;expect(migrar(structuredClone(novoSave))?.gestao).toEqual(novoSave.gestao);
 });
 it('preserva um projeto engavetado de um save anterior até ele ser negociado ou retirado',()=>{
  const s=favoravel();s.medida={id:medida('PL'),st:'gaveta'};
  const r=despachar(s,medida('Decreto'));expect(r.erro).toMatch(/engavetado/);expect(r.s).toBe(s);
 });
});
describe('tramitação persistente',()=>{
 it('preserva acordo e projeto ao jogar janeiro, fevereiro e março pelo motor mensal',()=>{
  let s=conversarGovernador(prepararMes(novo()),'BA','pactuar','saude').s;
  const fechar=(x:EstadoJogo)=>{let n=x;if(n.ev&&n.evRes==null)n=resolverEvento(n,n.ev.o.findIndex(o=>!o.cpMin||o.cpMin<=n.cp));return prepararMes(avancarMes(n).s);};
  s=fechar(s);expect(s.mes).toBe(1);const r=despachar(s,medida('PL'));expect(r.erro).toBeUndefined();s=r.s;
  s=fechar(s);expect(s.mes).toBe(2);expect(s.gestao!.projetos[0].fase).toBe('comissao');expect(estadoFederativo(s,'BA').acordos).toHaveLength(1);
  expect(vagasAgenda(s)).toBe(3);expect(movimentarProjeto(s,s.gestao!.projetos[0].id,'parecer').erro).toBeUndefined();
 });
 it('protocolo não sorteia votos nem aplica efeitos e não permite projeto duplicado',()=>{
  const s=favoravel(),r=despachar(s,medida('PL'));expect(r.erro).toBeUndefined();expect(r.s.econ).toEqual(s.econ);expect(r.s.rng).toBe(s.rng);
  expect(r.s.gestao!.projetos[0].fase).toBe('comissao');expect(despachar(r.s,medida('PL')).erro).toMatch(/tramitação/);
 });
 it('parecer só anda em rodada posterior e exige articulação antes de votar',()=>{
  const s=despachar(favoravel(),medida('PL')).s,id=s.gestao!.projetos[0].id;
  expect(movimentarProjeto(s,id,'parecer').erro).toBeTruthy();const n=mover(mesSeguinte(s),id,'parecer');
  expect(movimentarProjeto(n,id,'votar').erro).toMatch(/pauta/);
  const hostil=structuredClone(n);hostil.rel[hostil.presCamara.p]=10;expect(movimentarProjeto(hostil,id,'pauta').erro).toMatch(/não aceita/);
 });
 it('Câmara e Senado votam em meses distintos, preservando os placares até a sanção',()=>{
  let {s,id}=camaraPL();let p=s.gestao!.projetos[0];expect(p.casa).toBe('senado');expect(p.historico.filter(e=>e.r)).toHaveLength(1);expect(s.autografos).toHaveLength(0);
  s=mesSeguinte(s);s=mover(s,id,'parecer');s=mover(s,id,'pauta');s=mover(s,id,'votar');p=s.gestao!.projetos[0];
  expect(p.desfecho).toBe('aprovado');expect(p.historico.filter(e=>e.r)).toHaveLength(2);expect(s.autografos.some(a=>a.medida===p.medida)).toBe(true);
  expect(s.vig.some(v=>v.id===p.medida)).toBe(false);
  const a=s.autografos.find(a=>a.medida===p.medida)!;const n=sancionar(s,a.n,[],false,'interesse');expect(n.vig.some(v=>v.id===p.medida)).toBe(true);
  expect(movimentarProjeto(n,id,'votar').s).toBe(n);
 });
 it('PEC exige dois turnos porCasa e chega à promulgação sem autógrafo de sanção',()=>{
  let s=despachar(favoravel(),medida('PEC')).s;const id=s.gestao!.projetos[0].id;s=mesSeguinte(s);
  s=mover(s,id,'parecer');s=mover(s,id,'pauta');s=mover(s,id,'votar');expect(s.gestao!.projetos[0].turno).toBe(2);
  s=mover(mesSeguinte(s),id,'votar');s=mesSeguinte(s);s=mover(s,id,'parecer');s=mover(s,id,'pauta');s=mover(s,id,'votar');
  s=mover(mesSeguinte(s),id,'votar');expect(s.gestao!.projetos[0].desfecho).toBe('aprovado');expect(s.autografos).toHaveLength(0);
 });
 it('alteração no Senado retorna àCâmara, sem criar lei antes da revisão',()=>{
  let {s,id}=camaraPL();s=mesSeguinte(s);s=mover(s,id,'parecer');s=mover(s,id,'substitutivo');s=mover(s,id,'pauta');s=mover(mesSeguinte(s),id,'votar');
  expect(s.gestao!.projetos[0].retorno).toBe(true);expect(s.gestao!.projetos[0].casa).toBe('camara');expect(s.autografos).toHaveLength(0);
 });
});
