import {describe,it,expect} from 'vitest';
import {readFileSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {ELENCO_POLITICO,REAIS,realPorNome,fotoReal} from '@/engine/reais';
import {DEPUTADOS_2026} from '@/engine/parlamentares2026';
describe('identidade e retratos do elenco ampliado',()=>{
 it('distingue Natália Boulos e reconhece as grafias usadas na pesquisa',()=>{
  expect(realPorNome('Natalia Szermeta')?.id).toBe('natalia-boulos');
  expect(realPorNome('Natália Boulos')?.id).toBe('natalia-boulos');
  expect(realPorNome('Natália Bonavides')?.id).not.toBe('natalia-boulos');
  expect(realPorNome('Érika Hilton')?.id).toBe('erika-hilton');
  expect(realPorNome('Sâmia Bonfim')?.nome).toBe('Sâmia Bomfim');
  expect(realPorNome('Lucas Pavannato')?.nome).toBe('Lucas Pavanato');
 });
 it('liga os oito novos retratos à base nominal de 2026 sem criar outra identidade parlamentar',()=>{
  const nomes=['Erika Hilton','Sâmia Bomfim','Natália Boulos','Guilherme Cortez','Lucas Pavanato','Tabata Amaral','Duda Salabert','André Janones'];
  for(const nome of nomes){const real=realPorNome(nome)!;const mandato=DEPUTADOS_2026.find(d=>d.nome===nome)!;expect(mandato,nome).toBeDefined();expect(real.partido,nome).toBe(mandato.p);expect(real.sigla,nome).toBe(mandato.sigla);expect(real.uf,nome).toBe(mandato.uf);expect(real.fem,nome).toBe(mandato.fem);expect(real.fonte).toMatch(/^https:\/\/especial.camara.leg.br\//);}
  expect(new Set(REAIS.map(r=>r.id)).size).toBe(REAIS.length);
  expect(ELENCO_POLITICO.filter(r=>r.id==='boulos')).toHaveLength(1);expect(ELENCO_POLITICO.filter(r=>r.id==='nikolas')).toHaveLength(1);
 });
 it('todo retrato publicado na galeria existe como WebP leve, sem depender de URL externa',()=>{
  for(const r of ELENCO_POLITICO){const caminho=fotoReal(r);expect(caminho).toMatch(/^\/rostos\/2026\//);const arquivo=resolve('public',caminho.slice(1));const bytes=readFileSync(arquivo);expect(bytes.subarray(0,4).toString()).toBe('RIFF');expect(bytes.subarray(8,12).toString()).toBe('WEBP');expect(statSync(arquivo).size).toBeLessThan(100_000);}
 });
});
