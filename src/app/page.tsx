import LandingNex from '@/components/landing/LandingNex';
import { criaClienteServidor } from '@/lib/supabase/server';

export default async function Home() {
  let logado = false;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { data } = await criaClienteServidor().auth.getUser();
    logado = Boolean(data.user);
  }
  return <LandingNex logado={logado} links={{ entrar: '/entrar', cadastro: '/cadastro', jogo: '/jogo' }} />;
}
