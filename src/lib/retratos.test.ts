import {describe,it,expect} from 'vitest';
import {existsSync} from 'node:fs';
import {resolverRetrato,RETRATOS_GENERICOS} from './retratos';

describe('retratos 3D consistentes',()=>{
 it('preserva o rosto personalizado entre conta, cabeçalho, gabinete e saves antigos',()=>{
  const rosto=resolverRetrato('pres:Rafael Chirulla');
  for(const papel of ['conta','min','gov','dep'])expect(resolverRetrato(`${papel}:Rafael Chirulla`).src).toBe(rosto.src);
  expect(resolverRetrato('Rafael Chirulla').src).toBe(rosto.src);
  expect(resolverRetrato('pres:  RAFAEL  CHIRULLA  ').src).toBe(rosto.src);
  expect(rosto.personagem).toBeNull();expect(rosto.src).toContain('/genericos/');
 });
 it('nunca escolhe o rosto de um político real para representar um nome personalizado',()=>{
  expect(resolverRetrato('pres:Lula').src).toBe('/rostos/2026/lula.webp');
  expect(resolverRetrato('dep:Érika Hilton').src).toBe('/rostos/2026/erika-hilton.webp');
  expect(resolverRetrato('pres:Rafael Chirulla').src).not.toContain('/2026/');
 });
 it('respeita gênero e permite alternar todas as opções sem consumir RNG',()=>{
  const escolhas=[0,1,2].map(v=>resolverRetrato('pres:Ana',true,v).src);
  expect(new Set(escolhas).size).toBe(3);expect(escolhas.every(s=>s.includes('/feminino-'))).toBe(true);
  expect(resolverRetrato('pres:Ana',true,3).src).toBe(escolhas[0]);
  expect(resolverRetrato('pres:Ana',false).src).toContain('/masculino-');
 });
 it('publica arquivos 3D para cada fallback, inclusive o de falha de imagem real',()=>{
  for(const s of Object.values(RETRATOS_GENERICOS).flat())expect(existsSync(`public${s}`)).toBe(true);
  expect(existsSync(`public${resolverRetrato('pres:Lula').alternativo}`)).toBe(true);
 });
});
