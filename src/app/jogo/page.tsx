import {paginaCentral} from '@/engine/experiencias';
import { redirect } from 'next/navigation';
import JogoApp, { type ResumoMandato } from '@/components/jogo/JogoApp';
import { criaClienteServidor } from '@/lib/supabase/server';

export const metadata = { title: 'Gabinete' };
export const dynamic = 'force-dynamic';

export default async function Page({searchParams}:{searchParams?:{secao?:string}}) {
  // Sem Supabase configurado não há conta para abrir: leva ao modo visitante em vez de falhar.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) redirect('/jogar');
  const sb = criaClienteServidor();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect(`/entrar?destino=${encodeURIComponent(paginaCentral(searchParams?.secao)?`/jogo?secao=${searchParams?.secao}`:'/jogo')}`);
  const [{ data: perfil }, { data: mandatos }] = await Promise.all([
    sb.from('perfis').select('nome').eq('id', user.id).maybeSingle(),
    sb.from('mandatos').select('id,nome_presidente,campo,dificuldade,mes,status,resultado,nota,letra,atualizado_em').neq('status', 'abandonado').order('atualizado_em', { ascending: false }),
  ]);
  const nome = perfil?.nome ?? (user.user_metadata?.nome as string | undefined) ?? user.email!.split('@')[0];
  return <JogoApp usuario={{ id: user.id, nome, email: user.email! }} mandatos={(mandatos ?? []) as ResumoMandato[]} secaoInicial={paginaCentral(searchParams?.secao)?searchParams?.secao:undefined} />;
}
