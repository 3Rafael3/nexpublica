import { FormEntrar } from '@/components/auth/Formularios';
export const metadata = { title: 'Entrar' };
export default function Page({ searchParams }: { searchParams: { destino?: string; confirmado?: string; erro?: string } }) {
  const aviso = searchParams.confirmado ? 'E-mail confirmado. Agora é só entrar.' : searchParams.erro ? 'O link expirou ou já foi usado. Entre com sua senha ou peça um novo.' : undefined;
  return <FormEntrar destino={searchParams.destino} aviso={aviso} />;
}
