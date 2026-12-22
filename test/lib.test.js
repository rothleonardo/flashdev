import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schedule, intervalLabel } from '../src/lib/srs.js';
import { isCorrect } from '../src/lib/answer.js';
import { parseImport, EXAMPLE, AI_PROMPT } from '../src/lib/importer.js';
import { summarize, dayKey } from '../src/lib/stats.js';
import { EXAMPLE_DECKS } from '../src/lib/examples.js';

const fresh = { reps: 0, interval_days: 0, ease: 2.5 };

test('repetição espaçada', () => {
  const now = new Date(2026, 11, 22, 15, 30);
  const first = schedule(fresh, 'good', now);
  assert.equal(first.interval_days, 1);
  assert.deepEqual(first.due, new Date(2026, 11, 23));
  const second = schedule(first, 'good', now);
  assert.equal(second.interval_days, 3);
  assert.ok(schedule(second, 'good', now).interval_days > 3);
  const miss = schedule(second, 'again', now);
  assert.equal(miss.reps, 0);
  assert.equal(miss.due - now, 60_000);
  assert.equal(schedule({ reps: 9, interval_days: 300, ease: 2.5 }, 'easy', now).interval_days, 365);
  assert.equal(intervalLabel(fresh, 'easy'), 'em 4 dias');
  assert.throws(() => schedule(fresh, 'x'));
});

test('correção da resposta digitada', () => {
  const card = { back: 'Ramificação', accepted: 'ramo\ngalho' };
  assert.ok(isCorrect('  ramificacao. ', card, false));
  assert.ok(isCorrect('GALHO', card, false));
  assert.ok(!isCorrect('galho', { back: 'Galho', accepted: '' }, true));
  assert.ok(!isCorrect('', card, false));
});

test('importação válida, inclusive dentro de bloco ```json', () => {
  const { deck, cards, errors } = parseImport('Aqui está:\n```json\n' + JSON.stringify(EXAMPLE) + '\n```');
  assert.equal(deck.name, 'Git básico');
  assert.equal(deck.caseSensitive, true);
  assert.equal(cards[0].accepted, 'git checkout -b');
  assert.deepEqual(errors, []);
  assert.ok(AI_PROMPT.includes('"cards"'));
});

test('importação separa cards ruins e repetidos', () => {
  const source = JSON.stringify({
    categoria: 'xyz',
    cards: [{ pergunta: 'A?', resposta: 1 }, { pergunta: 'a?', resposta: 'b' }, { resposta: 'c' }, null, { pergunta: 'Já existe', resposta: 'x' }],
  });
  const { deck, cards, errors, repeated } = parseImport(source, ['já  existe']);
  assert.equal(deck.category, 'outro');
  assert.deepEqual(cards, [{ front: 'A?', back: '1', accepted: '', note: '' }]);
  assert.equal(repeated, 2);
  assert.equal(errors.length, 2);
});

test('importação rejeita arquivo ilegível', () => {
  assert.throws(() => parseImport('oi'), /JSON válido/);
  assert.throws(() => parseImport('{}'), /cards/);
  assert.throws(() => parseImport(JSON.stringify({ cards: Array(501).fill({}) })), /500/);
});

test('baralhos de exemplo são importáveis', () => {
  for (const deck of EXAMPLE_DECKS) {
    const parsed = parseImport(JSON.stringify(deck));
    assert.equal(parsed.cards.length, deck.cards.length);
  }
});

test('estatísticas e sequência de dias', () => {
  const now = new Date(2026, 11, 22, 10);
  const day = (d, total, correct) => ({ day: dayKey(new Date(2026, 11, d)), total, correct });
  const stats = summarize([day(21, 4, 3), day(20, 6, 5), day(18, 1, 1)], now);
  assert.equal(stats.streak, 2);
  assert.equal(stats.today, 0);
  assert.equal(stats.accuracy, 82);
  assert.equal(stats.week.length, 7);
  assert.equal(summarize([], now).accuracy, null);
});
