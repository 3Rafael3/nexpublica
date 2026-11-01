import { notFound } from 'next/navigation';
import JogoApp from '@/components/jogo/JogoApp';

/** Só em desenvolvimento: joga sem Supabase, salvando no navegador. Em produção esta rota não existe. */
export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <JogoApp local usuario={{ id: 'dev', nome: 'Modo desenvolvimento', email: 'local' }} mandatos={[]} />;
}
