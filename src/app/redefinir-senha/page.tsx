import { redirect } from 'next/navigation';
import { FormNovaSenha } from '@/components/auth/Formularios';
import { criaClienteServidor } from '@/lib/supabase/server';
export const metadata = { title: 'Nova senha' };
export default async function Page() {
  const { data: { user } } = await criaClienteServidor().auth.getUser();
  if (!user) redirect('/recuperar');
  return <FormNovaSenha />;
}
