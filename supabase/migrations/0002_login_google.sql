-- Login com Google: o nome vem em full_name ou name nos metadados da conta.
create or replace function public.cria_perfil() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome)
  select
    new.id,
    -- o perfil exige de 2 a 60 caracteres: nomes curtos demais viram "Jogador"
    case when char_length(n.nome) >= 2 then left(n.nome, 60) else 'Jogador' end
  from (select coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nome'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ) as nome) n
  on conflict (id) do nothing;
  return new;
end $$;
