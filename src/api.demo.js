// Substitui api.js no `npm run demo`: mesmos nomes, dados no localStorage, sem login.
import { parseImport } from './lib/importer.js';
import { EXAMPLE_DECKS } from './lib/examples.js';
import { dayKey } from './lib/stats.js';

const STORE = 'flashdev-demo';
const uid = () => crypto.randomUUID();
let db = JSON.parse(localStorage.getItem(STORE) ?? 'null');
const save = () => localStorage.setItem(STORE, JSON.stringify(db));

export const configured = true;
export const supabase = {
  auth: {
    onAuthStateChange: (callback) => setTimeout(() => callback('INITIAL_SESSION', { user: { id: 'demo' } })),
    // "Sair" apaga os dados de teste e recomeça.
    signOut: () => {
      if (!confirm('Apagar os dados de teste e recomeçar?')) return;
      localStorage.removeItem(STORE);
      window.location.href = '/';
    },
  },
};

const isDue = (card, date = new Date()) => new Date(card.due) <= date;
const cardsOf = (deckId) => db.cards.filter((c) => c.deck_id === deckId);
const deckById = (id) => {
  const deck = db.decks.find((d) => d.id === id);
  if (!deck) throw new Error('baralho não encontrado');
  return deck;
};

export async function listDecks() {
  return db.decks.map((deck) => {
    const cards = cardsOf(deck.id);
    return { ...deck, total: cards.length, due: cards.filter((c) => isDue(c)).length, learned: cards.filter((c) => c.reps >= 2).length };
  });
}
export const getDeck = async (id) => deckById(id);
export async function createDeck(deck) {
  const created = { id: uid(), ...deck };
  db.decks.push(created);
  save();
  return created;
}
export async function updateDeck(id, changes) {
  Object.assign(deckById(id), changes);
  save();
}
export async function deleteDeck(id) {
  db.decks = db.decks.filter((d) => d.id !== id);
  db.cards = db.cards.filter((c) => c.deck_id !== id);
  save();
}

export const listCards = async (deckId) => structuredClone(cardsOf(deckId));
const newCard = (card) => ({ id: uid(), accepted: '', note: '', reps: 0, interval_days: 0, ease: 2.5, due: new Date().toISOString(), ...card });
export async function saveCard(card) {
  if (card.id) Object.assign(db.cards.find((c) => c.id === card.id), card);
  else db.cards.push(newCard(card));
  save();
}
export async function deleteCard(id) {
  db.cards = db.cards.filter((c) => c.id !== id);
  save();
}

export async function dueCards(deckId) {
  return db.cards
    .filter((c) => isDue(c) && (!deckId || c.deck_id === deckId))
    .slice(0, 200)
    .map((c) => ({ ...c, decks: deckById(c.deck_id) }));
}
export const countDueBefore = async (date) => db.cards.filter((c) => isDue(c, date)).length;

export async function recordReview(cardId, grade, next) {
  Object.assign(db.cards.find((c) => c.id === cardId), next, { due: next.due.toISOString() });
  db.reviews.push({ day: dayKey(new Date()), grade });
  save();
}

export async function importCards({ deckId = null, deck, cards }) {
  const id = deckId ?? (await createDeck({ name: deck.name, category: deck.category, case_sensitive: deck.caseSensitive })).id;
  db.cards.push(...cards.map((c) => newCard({ ...c, deck_id: id })));
  save();
  return id;
}

export async function addExamples() {
  for (const example of EXAMPLE_DECKS) await importCards(parseImport(JSON.stringify(example)));
}

export async function reviewDays() {
  const days = {};
  for (const { day, grade } of db.reviews) {
    days[day] ??= { day, total: 0, correct: 0 };
    days[day].total++;
    if (grade !== 'again') days[day].correct++;
  }
  return Object.values(days);
}

if (!db) {
  db = { decks: [], cards: [], reviews: [] };
  await addExamples();
}
