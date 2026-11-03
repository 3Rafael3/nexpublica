import {describe,it,expect} from 'vitest';
import {novoJogo,criarPropria,impedimento,migrar} from './jogo';
import {montarPropria} from './propria';
import {boletim} from './informacao';
import {SIGLAS_UF} from './eleicao';
import {contextoProjeto,perfilTerritorial,respostaTerritorial} from './territorio';
import {consultarBancada,despachar} from './gestao';
import {probSim} from './congresso';
import {aprovacaoEstadual,pesoUF} from './federacao';
const novo=()=>{const s=novoJogo({nome:'Teste',esp:'centro',dif:'normal',comp:['inflacao','pib','divida']},3);s.mes=2;s.cp=99;return s;};
const programa=(fin:'divida'|'corte'|'receita')=>montarPropria({titulo:'Programa',tipo:'PL',desenvolvimento:true,gastos:{educacao:.2,investimento:.3},financiamento:{modo:fin,baseReceita:5}},fin);
describe('financiamento',()=>{
 it('compensa custeio sem criar receita e preserva o custo bruto dos eixos',()=>{const p=programa('corte');expect(p.medida.ef.despesa).toEqual({educacao:.2,investimento:.3,outras:-.5});expect(p.medida.ef.demanda).toBeCloseTo(0);expect(p.medida.ef.aliquota).toBeUndefined();});
 it('IR cobre apenas a estimativa estática e mantém o rito',()=>{expect(programa('receita').medida.ef.aliquota?.ir).toBeCloseTo(1.1);expect(programa('divida').medida.ef.divida).toBeUndefined();});
 it('impede corte maior que a despesa existente',()=>{const s=novo();s.econ.despesa.outras=.01;s.econ.despesaEstrutural.outras=.01;const r=criarPropria(s,{titulo:'Corte excessivo',tipo:'PL',desenvolvimento:true,gastos:{educacao:.2},financiamento:{modo:'corte'}});expect(impedimento(r.s,r.id)).toContain('compensação');});
});
describe('interesses e territórios',()=>{
 it('consulta custa CP, ocupa agenda e não garante nem repete apoio',()=>{const r=criarPropria(novo(),{titulo:'Escolas',tipo:'PL',gastos:{educacao:.2}});let s=despachar(r.s,r.id).s;const p=s.gestao!.projetos[0];const uf=SIGLAS_UF.find(uf=>perfilTerritorial(uf).necessidades.educacao>=60)!;const antes=structuredClone(s);const n=consultarBancada(s,p.id,uf);expect(n.erro).toBeUndefined();expect(n.s.cp).toBe(s.cp-3);expect(n.s.gestao!.agenda.atividades).toHaveLength(2);expect(consultarBancada(n.s,p.id,uf).erro).toBeTruthy();expect(s).toEqual(antes);expect(n.s.econ).toEqual(s.econ);});
 it('distingue bancadas por tema e partidos por sensibilidade fiscal',()=>{const p=programa('divida');const c=contextoProjeto(novo(),'x',p.medida);expect(new Set(Object.values(c.interesseUF)).size).toBeGreaterThan(1);expect(new Set(Object.values(c.interessePartido)).size).toBeGreaterThan(1);const d={nome:'Teste',p:'PT',uf:'SP',noise:0};const base={rel:{PT:50},aprov:50};expect(probSim(d,0,'PL',{...base,interesseUF:{SP:.16}})).toBeGreaterThan(probSim(d,0,'PL',base));});
 it('produz resposta gradual apenas no destino e após vigência',()=>{const r=criarPropria(novo(),{titulo:'Escolas',tipo:'PL',gastos:{educacao:.3},ufAlvo:'SP'});expect(respostaTerritorial(r.s,'SP')).toBe(0);r.s.vig.push({id:r.id,mes:r.s.mes});expect(respostaTerritorial(r.s,'SP')).toBe(0);r.s.mes+=12;expect(respostaTerritorial(r.s,'SP')).toBeGreaterThan(0);expect(respostaTerritorial(r.s,'BA')).toBe(0);const mapa=aprovacaoEstadual(r.s);expect(SIGLAS_UF.reduce((a,uf)=>a+mapa[uf].valor*pesoUF(uf),0)).toBeCloseTo(r.s.op.aprov,8);});
 it('capacidade territorial reduz o ganho de oferta, preservando o custo federal',()=>{const base={titulo:'Programa',tipo:'PL' as const,gastos:{investimento:.3},desenvolvimento:true};const n=montarPropria(base,'n'),sp=montarPropria({...base,ufAlvo:'SP'},'sp');expect(sp.medida.ef.despesa).toEqual(n.medida.ef.despesa);expect(sp.medida.ef.depois!.potencial).toBeLessThan(n.medida.ef.depois!.potencial!);});
 it('salva campos opcionais sem exigir migração destrutiva',()=>{const r=criarPropria(novo(),{titulo:'Escolas',tipo:'PL',gastos:{educacao:.3},ufAlvo:'SP'});expect(migrar(JSON.parse(JSON.stringify(r.s)))?.propostas).toEqual(r.s.propostas);expect(perfilTerritorial('SP')).toEqual(perfilTerritorial('SP'));});
});
describe('informação e opinião',()=>{
 it('não antecipa números sem histórico nem inventa pesquisa eleitoral',()=>{const b=boletim(novo());expect(b.ipca.valor).toBeNull();expect(b.intencao).toBeNull();expect(Number.isFinite(b.projecao)).toBe(true);});
 it('lê inflação com atraso e não usa o valor atual do motor',()=>{const s=novo();s.mes=5;s.hist.ipca=[10,9,8,7,6,5];s.econ.ipca=99;expect(boletim(s).ipca.valor).toBe(6);expect(boletim(s).ipca.referencia).toBe(4);});
 it('revisa a mesma referência do PIB sem alterar a economia',()=>{const s=novo();s.mes=5;s.hist.pib=[1,2,3,4,5,6];const antes=structuredClone(s);const b=boletim(s);expect(b.revisao?.atual).toBe(3);expect(b.pib.referencia).toBe(3);expect(b.revisao?.referencia).toBe(2);expect(s).toEqual(antes);});
 it('separa aprovação instantânea, confiança retrospectiva e pesquisa datada',()=>{const s=novo();s.hist.aprov=[40,40,40];s.pesquisas=[{mes:30,gov:46}];const a=boletim(s);s.op.aprov=90;const b=boletim(s);expect(b.aprovacao).toBe(90);expect(b.confianca).toBe(a.confianca);expect(b.intencao).toEqual({mes:30,gov:46});});
});
