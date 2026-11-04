import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// PostgreSQL isolado, sem conexão com projetos ou dados reais.
const db = new PGlite();
const dono = '11111111-1111-4111-8111-111111111111';
const outro = '22222222-2222-4222-8222-222222222222';
const mandato = '33333333-3333-4333-8333-333333333333';
const op1 = '44444444-4444-4444-8444-444444444444';
const op2 = '55555555-5555-4555-8555-555555555555';

const campos = (mes = 1, final = false) => ({
  estado: { v: 6, mes, log: [], fim: final ? { tipo: 'eleito' } : null },
  versao_estado: 6, mes, status: final ? 'encerrado' : 'ativo',
  resultado: final ? 'Reeleito' : null, nota: final ? 700 : null, letra: final ? 'B' : null,
});
const decisao = { mes: 1, tipo: 'teste', descricao: 'Decisão de teste', dados: null };
const salvar = (revisao = 0, operacao = op1, c = campos(), decisoes = [decisao], conquistas: string[] = []) =>
  db.query<{ revisao: number }>('select public.salvar_mandato($1,$2,$3,$4,$5,$6)::integer as revisao',
    [mandato, revisao, operacao, c, decisoes, conquistas]);
const ler = async () => (await db.query<{ revisao: number; mes: number; decisoes: number; conquistas: number; ultima_operacao: string | null }>(`
  select revisao::integer, mes, ultima_operacao,
    (select count(*)::integer from public.decisoes) as decisoes,
    (select count(*)::integer from public.conquistas) as conquistas
  from public.mandatos where id = '${mandato}'`)).rows[0];

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth, public to authenticated, anon;
  `);
  const pasta = path.join(process.cwd(), 'supabase/migrations');
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(path.join(pasta, arquivo), 'utf8'));
  }
  await db.exec(`
    grant select, insert, update, delete on all tables in schema public to authenticated;
    grant usage, select on all sequences in schema public to authenticated;
    insert into auth.users values
      ('${dono}', 'dono@teste.invalid', '{}'), ('${outro}', 'outro@teste.invalid', '{}');
  `);
}, 30_000);

beforeEach(async () => {
  await db.exec(`reset role; truncate public.mandatos cascade;
    set role authenticated; set request.jwt.claim.sub = '${dono}';`);
  await db.query(`insert into public.mandatos (id,user_id,nome_presidente,campo,dificuldade,estado,versao_estado)
    values ($1,$2,'Jogador','centro','normal',$3,6)`, [mandato, dono, campos(0).estado]);
});
afterAll(() => db.close());

describe('transação de salvamento com as políticas RLS reais', () => {
  it('confirma estado e histórico juntos', async () => {
    expect((await salvar()).rows[0].revisao).toBe(1);
    expect(await ler()).toMatchObject({ revisao: 1, mes: 1, decisoes: 1 });
  });

  it('não duplica histórico quando o cliente repete uma resposta perdida', async () => {
    await salvar();
    expect((await salvar()).rows[0].revisao).toBe(1);
    expect(await ler()).toMatchObject({ revisao: 1, decisoes: 1 });
  });

  it('desfaz o estado se uma decisão viola as restrições do banco', async () => {
    await expect(salvar(0, op1, campos(), [{ ...decisao, descricao: 'x'.repeat(501) }])).rejects.toThrow();
    expect(await ler()).toMatchObject({ revisao: 0, mes: 0, decisoes: 0 });
  });

  it('recusa uma aba que carregou uma revisão antiga', async () => {
    await salvar();
    await expect(salvar(0, op2, campos(2))).rejects.toThrow('CONFLITO_SALVAMENTO');
    expect(await ler()).toMatchObject({ revisao: 1, mes: 1, decisoes: 1 });
  });

  it('mantém o isolamento entre os mandatos de dois usuários', async () => {
    await db.exec(`set request.jwt.claim.sub = '${outro}';`);
    await expect(salvar()).rejects.toThrow('Mandato indisponível');
    expect(await ler()).toBeUndefined();
    await db.exec(`set request.jwt.claim.sub = '${dono}';`);
    expect(await ler()).toMatchObject({ revisao: 0, mes: 0, decisoes: 0 });
  });

  it('recusa chamada anônima', async () => {
    await db.exec('set role anon;');
    await expect(salvar()).rejects.toThrow('permission denied');
  });

  it('desfaz todo o lote se uma conquista for enviada antes de encerrar', async () => {
    await expect(salvar(0, op1, campos(), [decisao], ['Palavra cumprida'])).rejects.toThrow();
    expect(await ler()).toMatchObject({ revisao: 0, mes: 0, decisoes: 0, conquistas: 0 });
  });

  it('salva o encerramento com conquistas e permite repetir sem duplicar', async () => {
    const final = campos(47, true);
    await salvar(0, op1, final, [decisao], ['Palavra cumprida']);
    await salvar(0, op1, final, [decisao], ['Palavra cumprida']);
    expect(await ler()).toMatchObject({ revisao: 1, mes: 47, decisoes: 1, conquistas: 1 });
    await expect(salvar(1, op2, campos(46, true))).rejects.toThrow('Mandato encerrado');
    expect(await ler()).toMatchObject({ revisao: 1, mes: 47, decisoes: 1 });
  });

  it('detecta também gravações feitas por uma versão antiga do site', async () => {
    await salvar();
    await db.exec(`update public.mandatos set mes = 2 where id = '${mandato}';`);
    expect(await ler()).toMatchObject({ revisao: 2, ultima_operacao: null });
    await expect(salvar()).rejects.toThrow('CONFLITO_SALVAMENTO');
  });
});
