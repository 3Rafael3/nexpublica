import type { Metadata } from 'next';
import JogoApp from '@/components/jogo/JogoApp';

export const metadata: Metadata = { title: 'Jogar como visitante' };

/**
 * Modo visitante: o jogo completo sem conta, salvando só neste navegador (localStorage).
 * Recursos que dependem do servidor (gabinete com IA, capítulos narrativos) avisam que é preciso entrar.
 */
export default function Page() {
  return <JogoApp local usuario={{ id: 'visitante', nome: 'Visitante', email: 'salvo neste navegador' }} mandatos={[]} />;
}
