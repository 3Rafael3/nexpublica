import { realPorNome } from '@/engine/reais';

export type MomentoPresidencial = 'posse' | 'gabinete' | 'pronunciamento';
export const MOMENTOS: { id: MomentoPresidencial; titulo: string; descricao: string }[] = [
  { id: 'posse', titulo: 'Posse', descricao: 'Início do mandato e compromisso com a Constituição.' },
  { id: 'gabinete', titulo: 'No gabinete', descricao: 'Preparação das decisões e coordenação do governo.' },
  { id: 'pronunciamento', titulo: 'Pronunciamento', descricao: 'Comunicação do governo em rede nacional.' },
];

// Somente arquivos baixados, revisados e exportados entram neste registro.
// As gerações pendentes ficam em docs/arte/videos-presidenciais-2026.json.
const CLIPES_PUBLICADOS: Partial<Record<string, Partial<Record<MomentoPresidencial, string>>>> = {};

export function cenaPresidencial(nome: string, momento: MomentoPresidencial) {
  const pessoa = realPorNome(nome);
  return {
    personagem: pessoa?.id ?? null,
    video: pessoa ? CLIPES_PUBLICADOS[pessoa.id]?.[momento] : undefined,
    ambiente: `/arte/video/${momento === 'pronunciamento' ? 'gabinete' : momento}.mp4`,
    poster: `/arte/${momento === 'pronunciamento' ? 'imprensa' : momento}.webp`,
  };
}
