-- Um salvamento confirma estado, histórico e conquistas na mesma transação.
-- A função usa as permissões do jogador: as políticas RLS continuam valendo.
alter table public.mandatos
  add column revisao bigint not null default 0,
  add column ultima_operacao uuid;

-- Também invalida cópias antigas quando uma versão anterior do site grava diretamente.
create function public.atualiza_revisao_mandato() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.revisao := old.revisao + 1;
  if new.ultima_operacao is not distinct from old.ultima_operacao then
    new.ultima_operacao := null;
  end if;
  return new;
end;
$$;
create trigger atualiza_revisao_mandato before update on public.mandatos
for each row execute function public.atualiza_revisao_mandato();
revoke execute on function public.atualiza_revisao_mandato() from public, anon, authenticated;

create function public.salvar_mandato(
  p_id uuid, p_revisao bigint, p_operacao uuid, p_campos jsonb,
  p_decisoes jsonb, p_conquistas jsonb
) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare
  mandato public.mandatos%rowtype;
  nova_revisao bigint;
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária' using errcode = '42501';
  end if;
  if p_revisao is null or p_operacao is null
     or jsonb_typeof(p_campos) is distinct from 'object'
     or jsonb_typeof(p_decisoes) is distinct from 'array'
     or jsonb_typeof(p_conquistas) is distinct from 'array' then
    raise exception 'Formato de salvamento inválido' using errcode = '22023';
  end if;
  if jsonb_array_length(p_decisoes) > 500 or jsonb_array_length(p_conquistas) > 30 then
    raise exception 'Lote de salvamento muito grande' using errcode = '22023';
  end if;

  select * into mandato from public.mandatos
  where id = p_id and user_id = auth.uid() for update;
  if not found then
    raise exception 'Mandato indisponível' using errcode = '42501';
  end if;
  -- O servidor pode ter confirmado a gravação e a resposta ter se perdido na rede.
  if mandato.ultima_operacao = p_operacao then return mandato.revisao; end if;
  if mandato.revisao <> p_revisao or mandato.status = 'abandonado' then
    raise exception 'CONFLITO_SALVAMENTO: o mandato foi alterado em outra aba ou aparelho';
  end if;

  update public.mandatos set
    estado = p_campos->'estado',
    mes = (p_campos->>'mes')::integer,
    versao_estado = (p_campos->>'versao_estado')::integer,
    status = p_campos->>'status',
    resultado = p_campos->>'resultado',
    nota = (p_campos->>'nota')::integer,
    letra = p_campos->>'letra',
    ultima_operacao = p_operacao
  where id = p_id and user_id = auth.uid()
  returning revisao into nova_revisao;

  insert into public.decisoes (mandato_id, user_id, mes, tipo, descricao, dados)
  select p_id, auth.uid(), (d->>'mes')::integer, d->>'tipo', d->>'descricao',
         nullif(d->'dados', 'null'::jsonb)
  from jsonb_array_elements(p_decisoes) as itens(d);

  insert into public.conquistas (user_id, codigo, mandato_id)
  select auth.uid(), codigo, p_id from jsonb_array_elements_text(p_conquistas) as itens(codigo)
  on conflict (user_id, codigo) do nothing;

  return nova_revisao;
end;
$$;
revoke execute on function public.salvar_mandato(uuid, bigint, uuid, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.salvar_mandato(uuid, bigint, uuid, jsonb, jsonb, jsonb) to authenticated;
