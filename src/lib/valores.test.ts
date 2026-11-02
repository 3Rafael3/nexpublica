import {describe,it,expect} from 'vitest';
import {moeda,moedaBilhoes} from './valores';
describe('valores monetários por ordem de grandeza',()=>{
 it.each([[0,'R$ 0'],[560,'R$ 560'],[1500,'R$ 1,5 mil'],[1e6,'R$ 1 milhão'],[2.35e6,'R$ 2,35 milhões'],[1e9,'R$ 1 bilhão'],[-2.25e9,'R$ -2,25 bilhões'],[1e12,'R$ 1 trilhão'],[12.5e12,'R$ 12,5 trilhões']] as const)('formata %s sem confundir a escala',(v,esperado)=>expect(moeda(v)).toBe(esperado));
 it('promove quando o arredondamento atingiria mil e evita números inválidos',()=>{expect(moeda(999999999)).toBe('R$ 1 bilhão');expect(moeda(NaN)).toBe('—');expect(moeda(Infinity)).toBe('—');});
 it('converte os bilhões do motor uma única vez e preserva a moeda',()=>{expect(moedaBilhoes(12300)).toBe('R$ 12,3 trilhões');expect(moedaBilhoes(.003)).toBe('R$ 3 milhões');expect(moedaBilhoes(350,'US$')).toBe('US$ 350 bilhões');});
});
