// Roda o schema.sql num PostgreSQL em memória e confere as regras de acesso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const ANA = '00000000-0000-0000-0000-00000000000a';
const BIA = '00000000-0000-0000-0000-00000000000b';

test('schema: funções e isolamento entre usuários', async () => {
  const db = new PGlite();
  // Imita o mínimo que o Supabase já traz pronto.
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    insert into auth.users values ('${ANA}'), ('${BIA}');
  `);
  await db.exec(await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));

  const as = async (uid, role = 'authenticated') => {
    await db.exec(`reset role; set test.uid = '${uid}'; set role ${role};`);
  };
  const rows = async (sql, params) => (await db.query(sql, params)).rows;

  await as(ANA);
  const [{ id: deck }] = await rows(
    `select public.import_cards(null, 'JS', 'programacao', true, $1) as id`,
    [JSON.stringify([{ front: 'a', back: 'b' }, { front: 'c', back: 'd', accepted: 'e' }])],
  );
  const [{ id: card }] = await rows('select id from public.cards order by created_at limit 1');
  await rows(`select public.record_review($1, 'good', 1, 1, 2.5, now() + interval '1 day')`, [card]);

  const [summary] = await rows('select * from public.deck_summaries()');
  assert.equal(summary.total, 2);
  assert.equal(summary.due, 1);
  const [today] = await rows(`select * from public.review_days('America/Sao_Paulo')`);
  assert.equal(today.total, 1);

  // Se um card da importação é inválido, o baralho também não é criado.
  await assert.rejects(rows(`select public.import_cards(null, 'Ruim', 'outro', false, $1)`, [JSON.stringify([{ front: '', back: 'x' }])]));
  assert.equal((await rows('select * from public.decks')).length, 1);

  await as(BIA);
  assert.equal((await rows('select * from public.decks')).length, 0);
  assert.equal((await rows('select * from public.cards')).length, 0);
  assert.equal((await rows('select * from public.reviews')).length, 0);
  await assert.rejects(rows('insert into public.cards (deck_id, front, back) values ($1, $2, $3)', [deck, 'x', 'y']), /row-level security/);
  await assert.rejects(rows(`select public.record_review($1, 'good', 1, 1, 2.5, now())`, [card]), /não encontrado/);
  await assert.rejects(rows(`select public.import_cards($1, '', 'outro', false, $2)`, [deck, JSON.stringify([{ front: 'x', back: 'y' }])]), /row-level security/);
  await rows('delete from public.decks where id = $1', [deck]);

  await as(ANA);
  assert.equal((await rows('select * from public.cards')).length, 2);

  await as('', 'anon');
  await assert.rejects(rows('select * from public.decks'), /permission denied/);
  await assert.rejects(rows('select * from public.deck_summaries()'), /permission denied/);
  await db.close();
});
