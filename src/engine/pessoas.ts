/** Pessoas fictícias do jogo: nomes estáveis a partir de uma semente. */
import { Rng } from './rng';
import { NOMES, SOBRENOMES } from './dados';

const FEMININOS = new Set(['Ana', 'Fernanda', 'Luciana', 'Patrícia', 'Sandra', 'Adriana', 'Cláudia', 'Elaine', 'Helena', 'Joana', 'Kátia', 'Márcia', 'Raquel', 'Tânia', 'Vanessa', 'Benedita', 'Dorinha', 'Flávia', 'Iara', 'Lídice', 'Neide', 'Rosa', 'Tabata', 'Dona', 'Jéssica', 'Marli']);
export const ehFeminino = (nome: string) => FEMININOS.has(nome.split(' ')[0]);

export function hashTexto(t: string): number {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function pessoa(semente: string): { nome: string; fem: boolean } {
  const r = new Rng(hashTexto(semente));
  const nome = `${r.pick(NOMES)} ${r.pick(SOBRENOMES)}`;
  return { nome, fem: ehFeminino(nome) };
}

/** Ministro de uma pasta: muda quando a pasta troca de partido. */
export const ministro = (seed: number, pasta: string, partido: string) => pessoa(`min:${seed}:${pasta}:${partido}`);
