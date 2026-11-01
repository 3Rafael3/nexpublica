import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { criaClienteServidor } from '@/lib/supabase/server';
import { destinoSeguro } from '@/lib/destino';

/** Link de e-mail no formato token_hash (modelo de e-mail recomendado no README). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const destino = destinoSeguro(searchParams.get('next'));
  if (token_hash && type) {
    const { error } = await criaClienteServidor().auth.verifyOtp({ type, token_hash });
    if (!error) return NextResponse.redirect(`${origin}${type === 'recovery' ? '/redefinir-senha' : destino}`);
  }
  return NextResponse.redirect(`${origin}/entrar?erro=link`);
}
