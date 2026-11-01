-- República: esquema inicial
-- Rode no Supabase: SQL Editor → New query → cole este arquivo → Run.

-- Perfis: um por usuário, criado automaticamente no cadastro
create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 60),
  criado_em timestamptz not null default now()
);

-- Mandatos: cada partida salva. O estado completo do jogo fica em `estado` (jsonb).
create table if not exists public.mandatos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nome_presidente text not null,
  campo text not null,
  dificuldade text not null,
  mes int not null default 0,
  status text not null default 'ativo' check (status in ('ativo', 'encerrado', 'abandonado')),
  resultado text,
  nota int,
  letra text,
  estado jsonb not null,
  versao_estado int not null default 3,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists mandatos_user_idx on public.mandatos (user_id, atualizado_em desc);

-- Histórico permanente de decisões de cada mandato
create table if not exists public.decisoes (
  id bigint generated always as identity primary key,
  mandato_id uuid not null references public.mandatos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  mes int not null,
  tipo text not null,
  descricao text not null,
  dados jsonb,
  criado_em timestamptz not null default now()
);
create index if not exists decisoes_mandato_idx on public.decisoes (mandato_id, id);

-- Conquistas (carimbos) obtidas ao fim de cada mandato
create table if not exists public.conquistas (
  user_id uuid not null references auth.users (id) on delete cascade,
  codigo text not null,
  mandato_id uuid references public.mandatos (id) on delete set null,
  obtida_em timestamptz not null default now(),
  primary key (user_id, codigo)
);

-- Segurança: cada usuário só enxerga e altera o que é dele
alter table public.perfis enable row level security;
alter table public.mandatos enable row level security;
alter table public.decisoes enable row level security;
alter table public.conquistas enable row level security;

create policy "perfil: dono lê" on public.perfis for select using ((select auth.uid()) = id);
create policy "perfil: dono altera" on public.perfis for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "mandatos: dono lê" on public.mandatos for select using ((select auth.uid()) = user_id);
create policy "mandatos: dono cria" on public.mandatos for insert with check ((select auth.uid()) = user_id);
create policy "mandatos: dono altera" on public.mandatos for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "mandatos: dono apaga" on public.mandatos for delete using ((select auth.uid()) = user_id);

create policy "decisoes: dono lê" on public.decisoes for select using ((select auth.uid()) = user_id);
create policy "decisoes: dono cria" on public.decisoes for insert with check (
  (select auth.uid()) = user_id and exists (select 1 from public.mandatos m where m.id = mandato_id and m.user_id = (select auth.uid()))
);

create policy "conquistas: dono lê" on public.conquistas for select using ((select auth.uid()) = user_id);

-- Limite de seis mandatos ativos por conta
create or replace function public.limite_mandatos() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.mandatos where user_id = new.user_id and status = 'ativo') >= 6 then
    raise exception 'Limite de seis mandatos ativos por conta';
  end if;
  return new;
end $$;
drop trigger if exists limite_mandatos on public.mandatos;
create trigger limite_mandatos before insert on public.mandatos for each row execute function public.limite_mandatos();

-- Atualiza `atualizado_em` a cada salvamento
create or replace function public.toca_atualizado() returns trigger language plpgsql set search_path = public as $$
begin new.atualizado_em = now(); return new; end $$;
drop trigger if exists toca_atualizado on public.mandatos;
create trigger toca_atualizado before update on public.mandatos for each row execute function public.toca_atualizado();

-- Cria o perfil quando a conta é criada
create or replace function public.cria_perfil() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists cria_perfil on auth.users;
create trigger cria_perfil after insert on auth.users for each row execute function public.cria_perfil();
