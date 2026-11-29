import LandingNex from '@/components/landing/LandingNex';
import { criaClienteServidor } from '@/lib/supabase/server';

export default async function Home() {
  let logado = false;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { data } = await criaClienteServidor().auth.getUser();
    logado = Boolean(data.user);
  }
  // Sem Supabase configurado não há login: os botões levam ao modo visitante.
  const comConta = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  return <LandingNex logado={logado} links={comConta ? { entrar: '/entrar', cadastro: '/cadastro', jogo: '/jogo' } : { entrar: '/jogar', cadastro: '/jogar', jogo: '/jogar' }} />;
}
