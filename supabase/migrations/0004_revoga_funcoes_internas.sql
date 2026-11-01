-- Funções de gatilho não devem ser chamadas pela API REST (alerta do Security Advisor do Supabase)
revoke execute on function public.cria_perfil() from public, anon, authenticated;
revoke execute on function public.limite_mandatos() from public, anon, authenticated;
revoke execute on function public.limite_decisoes() from public, anon, authenticated;
revoke execute on function public.toca_atualizado() from public, anon, authenticated;
revoke execute on function public.trava_encerrado() from public, anon, authenticated;
