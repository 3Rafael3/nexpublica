import { NextResponse, type NextRequest } from 'next/server';
import { criaClienteServidor } from '@/lib/supabase/server';
import { destinoSeguro } from '@/lib/destino';

/** Link de confirmação de e-mail e de recuperação de senha (fluxo PKCE com `code`). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const destino = destinoSeguro(searchParams.get('next'));
  if (code) {
    const { error } = await criaClienteServidor().auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${destino}`);
  }
  return NextResponse.redirect(`${origin}/entrar?erro=link`);
}
