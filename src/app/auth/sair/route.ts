import { NextResponse, type NextRequest } from 'next/server';
import { criaClienteServidor } from '@/lib/supabase/server';

/** POST /auth/sair encerra esta sessão; com ?todos=1 encerra a conta em todos os aparelhos. */
export async function POST(request: NextRequest) {
  const todos = new URL(request.url).searchParams.get('todos') === '1';
  await criaClienteServidor().auth.signOut({ scope: todos ? 'global' : 'local' });
  return NextResponse.redirect(new URL('/', request.url), { status: 303 });
}
