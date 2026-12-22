// Leitura e validação do JSON de importação (normalmente gerado por uma IA).
export const MAX_CARDS = 500;
export const MAX_BYTES = 1_000_000;

export const EXAMPLE = {
  baralho: 'Git básico',
  categoria: 'programacao',
  diferenciarMaiusculas: true,
  cards: [
    {
      pergunta: 'Qual comando cria um novo branch e já muda para ele?',
      resposta: 'git switch -c',
      aceitas: ['git checkout -b'],
      explicacao: 'git switch -c minha-feature',
    },
  ],
};

export const AI_PROMPT = `Gere 20 flash cards sobre [ASSUNTO], nível [NÍVEL].
Responda só com um JSON neste formato:

${JSON.stringify(EXAMPLE, null, 2)}

Regras: "categoria" é "ingles", "programacao" ou "outro". "aceitas" e "explicacao" são opcionais.
As respostas devem ser curtas, para eu conseguir digitá-las.`;

const CATEGORIES = ['ingles', 'programacao', 'outro'];
export const questionKey = (front) => front.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * Devolve { deck, cards, errors, repeated }. Cards com problema ficam de fora
 * e aparecem em `errors`; um arquivo ilegível lança Error.
 */
export function parseImport(source, existingQuestions = []) {
  if (new TextEncoder().encode(source).length > MAX_BYTES) throw new Error('O arquivo passa de 1 MB.');

  // IAs costumam embrulhar a resposta em ```json ... ```.
  const fenced = source.match(/```(?:json)?\s*\n([\s\S]*?)```/i);
  let data;
  try {
    data = JSON.parse((fenced ? fenced[1] : source).trim());
  } catch {
    throw new Error('Isso não é um JSON válido. Peça à IA para responder só com o JSON.');
  }
  if (!data || !Array.isArray(data.cards)) throw new Error('O JSON precisa ter uma lista chamada "cards".');
  if (data.cards.length === 0) throw new Error('A lista "cards" está vazia.');
  if (data.cards.length > MAX_CARDS) throw new Error(`Máximo de ${MAX_CARDS} cards por vez.`);

  const seen = new Set(existingQuestions.map(questionKey));
  const cards = [];
  const errors = [];
  let repeated = 0;

  data.cards.forEach((item, index) => {
    const fail = (reason) => errors.push(`Card ${index + 1}: ${reason}`);
    const text = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');
    const front = text(item?.pergunta);
    const back = text(item?.resposta);
    const note = text(item?.explicacao);
    const accepted = (Array.isArray(item?.aceitas) ? item.aceitas : [item?.aceitas]).map(text).filter(Boolean).join('\n');

    if (!front) return fail('falta "pergunta".');
    if (!back) return fail('falta "resposta".');
    if (front.length > 1000) return fail('pergunta longa demais (máximo 1000).');
    if (back.length > 500) return fail('resposta longa demais (máximo 500).');
    if (note.length > 2000 || accepted.length > 2000) return fail('texto longo demais (máximo 2000).');
    if (seen.has(questionKey(front))) return void repeated++;
    seen.add(questionKey(front));
    cards.push({ front, back, accepted, note });
  });

  const deck = {
    name: (typeof data.baralho === 'string' ? data.baralho.trim() : '').slice(0, 100),
    category: CATEGORIES.includes(data.categoria) ? data.categoria : 'outro',
    caseSensitive: data.diferenciarMaiusculas === true,
  };
  return { deck, cards, errors, repeated };
}
