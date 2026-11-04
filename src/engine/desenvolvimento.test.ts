import {describe,it,expect} from 'vitest';
import {novoJogo,criarPropria,impedimento,migrar,vedadaEleitoral} from './jogo';
import {despachar} from './gestao';
import {montarPropria} from './propria';
const novo=()=>novoJogo({nome:'Teste',esp:'centro',dif:'normal',comp:['inflacao','pib','divida']},3);
const decreto=(s=novo(),tributo:'iof'|'ipi'='iof')=>criarPropria(s,{titulo:'Revisão tributária',tipo:'Decreto',tributo:{k:tributo,delta:20}});
describe('desenvolvimento nacional',()=>{
 it('soma despesas anuais e posterga o ganho de oferta sem prometer desenvolvimento instantâneo',()=>{
  const p=montarPropria({titulo:'Programa',tipo:'PL',gastos:{investimento:.25,educacao:.15,saude:.1},desenvolvimento:true},'programa');
  expect(p.medida.ef.despesa).toEqual({investimento:.25,educacao:.15,saude:.1});
  expect(p.medida.ef.depois?.meses).toBe(12);expect(p.medida.ef.depois?.potencial).toBeCloseTo(.042);
  expect(p.medida.ef.potencial).toBeUndefined();expect(p.medida.d).toContain('saude');
 });
 it('aplica as vedações eleitorais e o risco jurídico também a carteiras com vários gastos',()=>{
  const r=criarPropria(novo(),{titulo:'Carteira social',tipo:'Decreto',gastos:{bolsa:.1,educacao:.15},desenvolvimento:true});
  expect(vedadaEleitoral({...r.s,mes:38},r.id)).toBe(true);
  expect(montarPropria({titulo:'Carteira',tipo:'Decreto',gastos:{investimento:.5}},'carteira').juridico.risco).toBeGreaterThan(.7);
 });
 it('protocola o programa sem executar despesas antes da aprovação e preserva os dados no save',()=>{
  const s=novo();s.mes=2;const r=criarPropria(s,{titulo:'Programa',tipo:'PL',gastos:{investimento:.25,educacao:.15},desenvolvimento:true});
  const n=despachar(r.s,r.id);expect(n.erro).toBeUndefined();expect(n.s.econ).toEqual(s.econ);expect(n.s.pend).toEqual(s.pend);expect(n.s.gestao?.projetos[0].fase).toBe('comissao');
  expect(migrar(JSON.parse(JSON.stringify(n.s)))?.propostas).toEqual(n.s.propostas);
 });
});
describe('revogação modelada',()=>{
 it('reverte a carga aplicada e só permite revogar o que continua em vigor',()=>{
  const r=decreto(),aplicado=despachar(r.s,r.id);expect(aplicado.erro).toBeUndefined();expect(aplicado.s.pol.aliquota.iof).toBeCloseTo(1.2);
  const v=criarPropria(aplicado.s,{titulo:'Revogação',tipo:'Decreto',revoga:r.id});const fim=despachar(v.s,v.id);
  expect(fim.erro).toBeUndefined();expect(fim.s.pol.aliquota.iof).toBeCloseTo(1);expect(fim.s.vig.some(x=>x.id===r.id)).toBe(false);
  const deNovo=criarPropria(fim.s,{titulo:'Repetir',tipo:'Decreto',revoga:r.id});expect(impedimento(deNovo.s,deNovo.id)).toMatch(/não está mais em vigor/);
 });
 it('cancela a noventena ainda pendente sem reduzir uma carga que nunca chegou a subir',()=>{
  const r=decreto(novo(),'ipi'),aplicado=despachar(r.s,r.id).s;
  expect(aplicado.pend.some(p=>p.src===r.id)).toBe(true);expect(aplicado.pol.aliquota.ipi).toBe(1);
  const v=criarPropria(aplicado,{titulo:'Cancelar aumento',tipo:'Decreto',revoga:r.id}),fim=despachar(v.s,v.id).s;
  expect(fim.pend.some(p=>p.src===r.id)).toBe(false);expect(fim.pol.aliquota.ipi).toBe(1);
 });
 it('exige nova lei para lei ordinária e instrumento complementar para matéria complementar',()=>{
  const r=criarPropria(novo(),{titulo:'Lei anterior',tipo:'PLP',tributo:{k:'outras',delta:5}});r.s.mes=2;r.s.vig.push({id:r.id,mes:1});
  const decreto=criarPropria(r.s,{titulo:'Revogar lei',tipo:'Decreto',revoga:r.id});expect(despachar(decreto.s,decreto.id).erro).toMatch(/nova lei/);
  const pl=criarPropria(r.s,{titulo:'Revogar lei',tipo:'PL',revoga:r.id});expect(despachar(pl.s,pl.id).erro).toMatch(/complementar/);
  const plp=criarPropria(r.s,{titulo:'Revogar lei',tipo:'PLP',revoga:r.id}),n=despachar(plp.s,plp.id);
  expect(n.erro).toBeUndefined();expect(n.s.vig.some(v=>v.id===r.id)).toBe(true);expect(n.s.gestao?.projetos[0].fase).toBe('comissao');
 });
});
