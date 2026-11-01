import Landing from '@/components/landing/Landing';
import { criaClienteServidor } from '@/lib/supabase/server';

export default async function Home() {
  let logado = false;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { data } = await criaClienteServidor().auth.getUser();
    logado = Boolean(data.user);
  }
  return <Landing logado={logado} links={{ entrar: '/entrar', cadastro: '/cadastro', jogo: '/jogo' }} />;
}
