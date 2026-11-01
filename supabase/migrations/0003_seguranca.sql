-- Endurecimento do banco: limites de tamanho, formato do estado salvo e teto de registros.
-- As políticas de acesso (RLS) da 0001 continuam valendo: cada usuário só lê e altera o que é dele.

-- 1. Estado salvo: objeto JSON com versão, até ~1,5 MB, e campos de texto com tamanho limitado
alter table public.mandatos
  add constraint mandatos_estado_objeto check (jsonb_typeof(estado) = 'object' and estado ? 'v'),
  add constraint mandatos_estado_tamanho check (pg_column_size(estado) < 1572864),
  add constraint mandatos_nome_tamanho check (char_length(nome_presidente) between 1 and 60),
  add constraint mandatos_campo_tamanho check (char_length(campo) <= 30 and char_length(dificuldade) <= 30),
  add constraint mandatos_mes_valido check (mes between 0 and 60),
  add constraint mandatos_letra_valida check (letra is null or letra in ('S', 'A', 'B', 'C', 'D'));

-- 2. Decisões: texto curto, dados pequenos e no máximo 3.000 registros por mandato
alter table public.decisoes
  add constraint decisoes_tipo_tamanho check (char_length(tipo) <= 40),
  add constraint decisoes_descricao_tamanho check (char_length(descricao) <= 500),
  add constraint decisoes_dados_tamanho check (dados is null or pg_column_size(dados) < 8192),
  add constraint decisoes_mes_valido check (mes between 0 and 60);

create or replace function public.limite_decisoes() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.decisoes where mandato_id = new.mandato_id) >= 3000 then
    raise exception 'Limite de decisões deste mandato atingido';
  end if;
  return new;
end $$;
drop trigger if exists limite_decisoes on public.decisoes;
create trigger limite_decisoes before insert on public.decisoes for each row execute function public.limite_decisoes();

-- 3. Conquistas: só códigos conhecidos e só de mandatos encerrados do próprio usuário
alter table public.conquistas add constraint conquistas_codigo_tamanho check (char_length(codigo) <= 60);
drop policy if exists "conquistas: dono cria" on public.conquistas;
create policy "conquistas: dono cria" on public.conquistas for insert with check (
  (select auth.uid()) = user_id
  and exists (select 1 from public.mandatos m where m.id = mandato_id and m.user_id = (select auth.uid()) and m.status = 'encerrado')
);

-- 4. Mandato encerrado não volta a ser alterado (evita reescrever nota e resultado depois do fim)
create or replace function public.trava_encerrado() returns trigger language plpgsql set search_path = public as $$
begin
  if old.status = 'encerrado' and (new.estado is distinct from old.estado or new.nota is distinct from old.nota or new.letra is distinct from old.letra or new.resultado is distinct from old.resultado) then
    raise exception 'Mandato encerrado não pode ser alterado';
  end if;
  return new;
end $$;
drop trigger if exists trava_encerrado on public.mandatos;
create trigger trava_encerrado before update on public.mandatos for each row execute function public.trava_encerrado();

create index if not exists decisoes_user_idx on public.decisoes (user_id);
create index if not exists conquistas_mandato_idx on public.conquistas (mandato_id);
