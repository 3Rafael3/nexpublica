import { describe, expect, it } from 'vitest';
import { cenaPresidencial } from './cenas-presidenciais';
import { novoJogo, pronunciamento } from '@/engine/jogo';

describe('identidade e ações das cenas presidenciais', () => {
  it('usa a identidade real, sem escolher ator pela ideologia do jogador', () => {
    expect(cenaPresidencial('Lula', 'posse').personagem).toBe('lula');
    expect(cenaPresidencial('Flávio Bolsonaro', 'gabinete').personagem).toBe('flavio-bolsonaro');
    expect(cenaPresidencial('Ana da Silva', 'posse').personagem).toBeNull();
    expect(cenaPresidencial('Ana da Silva', 'posse').video).toBeUndefined();
    expect(cenaPresidencial('Lula', 'posse').video).toBe('/arte/video/presidentes/lula-posse.mp4');
    expect(cenaPresidencial('Lula', 'gabinete').poster).toBe('/arte/video/presidentes/lula-gabinete.webp');
    expect(cenaPresidencial('Flávio Bolsonaro', 'posse').video).toBeUndefined();
    expect(cenaPresidencial('Lula', 'pronunciamento').video).toBeUndefined();
  });
  it('não altera nem repete o pronunciamento ao selecionar ou rever uma cena', () => {
    const s = novoJogo({ nome: 'Lula', esp: 'esq', dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, 42);
    const cp = s.cp, n = pronunciamento(s);
    expect(n.cp).toBe(cp - 8);
    const antes = structuredClone(n);
    cenaPresidencial(n.nome, 'pronunciamento');
    cenaPresidencial(n.nome, 'pronunciamento');
    expect(n).toEqual(antes);
    expect(pronunciamento(n)).toEqual(n);
    expect(s.cp).toBe(cp);
  });
  it('mantém as restrições da ação em vez de dispará-la pelo vídeo', () => {
    const s = novoJogo({ nome: 'Teste', esp: 'centro', dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, 42);
    expect(pronunciamento({ ...s, cp: 7 }).pronun).toBe(-9);
    expect(pronunciamento({ ...s, mes: 42 }).pronun).toBe(-9);
  });
});
