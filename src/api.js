// Toda a conversa com o Supabase fica aqui.
import { createClient } from '@supabase/supabase-js';
import { parseImport } from './lib/importer.js';
import { EXAMPLE_DECKS } from './lib/examples.js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_KEY;
export const configured = Boolean(url && key);
export const supabase = configured ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;

async function run(query) {
  const { data, error, count } = await query;
  if (error) throw error;
  return count ?? data;
}

export const listDecks = () => run(supabase.rpc('deck_summaries'));
export const getDeck = (id) => run(supabase.from('decks').select('*').eq('id', id).single());
export const createDeck = (deck) => run(supabase.from('decks').insert(deck).select().single());
export const updateDeck = (id, changes) => run(supabase.from('decks').update(changes).eq('id', id));
export const deleteDeck = (id) => run(supabase.from('decks').delete().eq('id', id));

export const listCards = (deckId) => run(supabase.from('cards').select('*').eq('deck_id', deckId).order('created_at'));
export const saveCard = (card) =>
  run(card.id ? supabase.from('cards').update(card).eq('id', card.id) : supabase.from('cards').insert(card));
export const deleteCard = (id) => run(supabase.from('cards').delete().eq('id', id));

export function dueCards(deckId) {
  let query = supabase.from('cards').select('*, decks(name, case_sensitive)').lte('due', new Date().toISOString());
  if (deckId) query = query.eq('deck_id', deckId);
  return run(query.order('due').limit(200));
}

export function countDueBefore(date) {
  return run(supabase.from('cards').select('id', { count: 'exact', head: true }).lte('due', date.toISOString()));
}

export const recordReview = (cardId, grade, next) =>
  run(supabase.rpc('record_review', {
    p_card: cardId,
    p_grade: grade,
    p_reps: next.reps,
    p_interval: next.interval_days,
    p_ease: next.ease,
    p_due: next.due.toISOString(),
  }));

export const importCards = ({ deckId = null, deck, cards }) =>
  run(supabase.rpc('import_cards', {
    p_deck: deckId,
    p_name: deck.name,
    p_category: deck.category,
    p_case: deck.caseSensitive,
    p_cards: cards,
  }));

export async function addExamples() {
  for (const example of EXAMPLE_DECKS) {
    await importCards(parseImport(JSON.stringify(example)));
  }
}

export const reviewDays = () =>
  run(supabase.rpc('review_days', { p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone }));
