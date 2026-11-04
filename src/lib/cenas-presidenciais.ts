import { realPorNome } from '@/engine/reais';

export type MomentoPresidencial = 'posse' | 'gabinete' | 'pronunciamento' | 'despacho';
export const MOMENTOS: { id: MomentoPresidencial; titulo: string; descricao: string }[] = [
  { id: 'despacho', titulo: 'Despacho', descricao: 'Registro de um ato presidencial.' },
  { id: 'posse', titulo: 'Posse', descricao: 'Início do mandato e compromisso com a Constituição.' },
  { id: 'gabinete', titulo: 'No gabinete', descricao: 'Preparação das decisões e coordenação do governo.' },
  { id: 'pronunciamento', titulo: 'Pronunciamento', descricao: 'Comunicação do governo em rede nacional.' },
];

// Somente arquivos baixados, revisados e exportados entram neste registro.
// As gerações pendentes ficam em docs/arte/videos-presidenciais-2026.json.
const CLIPES_PUBLICADOS: Partial<Record<string, Partial<Record<MomentoPresidencial, string>>>> = {
  lula: {
    posse: '/arte/video/presidentes/lula-posse.mp4',
    gabinete: '/arte/video/presidentes/lula-gabinete.mp4',
  },
};

export function cenaPresidencial(nome: string, momento: MomentoPresidencial) {
  const pessoa = realPorNome(nome);
  const video = pessoa ? CLIPES_PUBLICADOS[pessoa.id]?.[momento] : undefined;
  return {
    personagem: pessoa?.id ?? null,
    video,
    poster: video ? video.replace(/\.mp4$/, '.webp') : `/arte/${momento === 'pronunciamento' ? 'imprensa' : momento === 'despacho' ? 'gabinete' : momento}.webp`,
  };
}
