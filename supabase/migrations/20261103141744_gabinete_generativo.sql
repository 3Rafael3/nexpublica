-- Cotas imutáveis sobrevivem à exclusão de um mandato. Nenhuma chave de serviço no aplicativo.
create schema if not exists private;
create table private.reservas_gabinete (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);
alter table private.reservas_gabinete enable row level security;
create index reservas_gabinete_usuario_data on private.reservas_gabinete(user_id, criado_em desc);
create index reservas_gabinete_data on private.reservas_gabinete(criado_em desc);
revoke all on private.reservas_gabinete from public, anon, authenticated;

create table public.consultas_gabinete (
  id uuid primary key references private.reservas_gabinete(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  mandato_id uuid not null references public.mandatos(id) on delete cascade,
  mes integer not null, contexto text not null,
  pedido text not null check(char_length(pedido) between 10 and 10000),
  estado text not null default 'processando' check(estado in ('processando','concluida','falha')),
  resposta jsonb check(octet_length(resposta::text) <= 150000),
  criado_em timestamptz not null default now()
);
alter table public.consultas_gabinete enable row level security;
create index consultas_gabinete_mandato_data on public.consultas_gabinete(mandato_id, criado_em desc);
create index consultas_gabinete_usuario on public.consultas_gabinete(user_id);
create policy consultas_gabinete_ler on public.consultas_gabinete for select to authenticated
  using ((select auth.uid()) = user_id);
create policy consultas_gabinete_concluir on public.consultas_gabinete for update to authenticated
  using ((select auth.uid()) = user_id and estado = 'processando')
  with check ((select auth.uid()) = user_id and estado in ('concluida','falha'));
revoke all on public.consultas_gabinete from public, anon, authenticated;
grant select on public.consultas_gabinete to authenticated;
-- Não se pode mudar pedido, dono, mandato, horário ou a reserva para restaurar a cota.
grant update(estado,resposta) on public.consultas_gabinete to authenticated;

create function private.reservar_gabinete(p_mandato uuid,p_revisao bigint,p_operacao uuid,p_pedido text,p_contexto text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := auth.uid(); atual public.consultas_gabinete; m public.mandatos;
  inicio timestamptz := date_trunc('day',now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
begin
  if dono is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then raise exception 'AUTENTICACAO_NECESSARIA'; end if;
  if p_operacao is null or p_pedido is null or char_length(p_pedido) not between 10 and 10000
    or p_contexto is null or char_length(p_contexto)>80 then raise exception 'PEDIDO_INVALIDO'; end if;
  -- Serializa somente a reserva, nunca a chamada de IA. Impede corrida de cota entre instâncias.
  perform pg_advisory_xact_lock(7142026);
  select * into atual from public.consultas_gabinete where id=p_operacao;
  if found then
    if atual.user_id<>dono or atual.mandato_id<>p_mandato or atual.pedido<>p_pedido then raise exception 'OPERACAO_INVALIDA'; end if;
    return jsonb_build_object('id',atual.id,'nova',false,'estado',atual.estado,'resposta',atual.resposta);
  end if;
  select * into m from public.mandatos where id=p_mandato and user_id=dono and status='ativo';
  if not found then raise exception 'MANDATO_INDISPONIVEL'; end if;
  if m.revisao<>p_revisao then raise exception 'MANDATO_ALTERADO'; end if;
  if (select count(*) from private.reservas_gabinete where user_id=dono and criado_em>=inicio)>=30
    then raise exception 'LIMITE_DIARIO_USUARIO'; end if;
  if (select count(*) from private.reservas_gabinete where criado_em>=inicio)>=300
    then raise exception 'LIMITE_DIARIO_GABINETE'; end if;
  if exists(select 1 from public.consultas_gabinete where user_id=dono and estado='processando' and criado_em>now()-interval '3 minutes')
    then raise exception 'ANALISE_EM_ANDAMENTO'; end if;
  insert into private.reservas_gabinete(id,user_id) values(p_operacao,dono);
  insert into public.consultas_gabinete(id,user_id,mandato_id,mes,contexto,pedido)
    values(p_operacao,dono,p_mandato,m.mes,p_contexto,p_pedido);
  return jsonb_build_object('id',p_operacao,'nova',true);
end; $$;
revoke all on function private.reservar_gabinete(uuid,bigint,uuid,text,text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.reservar_gabinete(uuid,bigint,uuid,text,text) to authenticated;

-- A função exposta é invoker; o trecho privilegiado fica fora dos schemas da Data API e verifica o dono.
create function public.reservar_gabinete(p_mandato uuid,p_revisao bigint,p_operacao uuid,p_pedido text,p_contexto text)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.reservar_gabinete(p_mandato,p_revisao,p_operacao,p_pedido,p_contexto);
$$;
revoke all on function public.reservar_gabinete(uuid,bigint,uuid,text,text) from public, anon;
grant execute on function public.reservar_gabinete(uuid,bigint,uuid,text,text) to authenticated;
