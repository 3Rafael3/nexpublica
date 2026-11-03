import {describe,it,expect} from 'vitest';
import {moverNavegacao,navegacaoInicial} from './navegacao';
describe('navegação de interface do mandato',()=>{
 it('começa no Gabinete, sem histórico para voltar',()=>{const h=navegacaoInicial();expect(moverNavegacao(h,'voltar',0)).toBe(h);expect(h.itens[0].secao).toBe('gabinete');});
 it('volta e avança preservando a posição de leitura de cada visita',()=>{let h=moverNavegacao(navegacaoInicial(),'economia',430);h=moverNavegacao(h,'congresso',1750);h=moverNavegacao(h,'voltar',920);expect(h.itens[h.indice]).toEqual({secao:'economia',rolagem:1750});h=moverNavegacao(h,'avancar',1800);expect(h.itens[h.indice]).toEqual({secao:'congresso',rolagem:920});});
 it('abrir outra seção depois de voltar descarta apenas o caminho futuro',()=>{let h=moverNavegacao(navegacaoInicial(),'economia',0);h=moverNavegacao(h,'congresso',0);h=moverNavegacao(h,'voltar',0);h=moverNavegacao(h,'pais',0);expect(h.itens.map(i=>i.secao)).toEqual(['gabinete','economia','pais']);expect(moverNavegacao(h,'avancar',0)).toBe(h);});
 it('tocar na seção atual retorna ao topo sem criar visitas duplicadas',()=>{let h=moverNavegacao(navegacaoInicial(),'economia',0);h=moverNavegacao(h,'economia',800);expect(h.itens).toHaveLength(2);expect(h.itens[h.indice].rolagem).toBe(0);});
 it('não modifica o histórico anterior e mantém um limite de memória',()=>{const inicial=navegacaoInicial();let h=inicial;for(let i=0;i<100;i++)h=moverNavegacao(h,i%2?'economia':'pais',i*20);expect(inicial).toEqual(navegacaoInicial());expect(h.itens).toHaveLength(30);expect(h.indice).toBe(29);});
 it('ignora destinos inválidos e normaliza posições de leitura inválidas',()=>{const h=navegacaoInicial();expect(moverNavegacao(h,'invalido' as never,0)).toBe(h);expect(moverNavegacao(h,'economia',NaN).itens[0].rolagem).toBe(0);expect(moverNavegacao(h,'economia',-1).itens[0].rolagem).toBe(0);});
});
