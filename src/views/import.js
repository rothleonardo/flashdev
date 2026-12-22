import * as api from '../api.js';
import { parseImport, AI_PROMPT, MAX_BYTES } from '../lib/importer.js';
import { h, field, busy, plural, toast } from '../ui.js';

export async function importView(presetDeckId) {
  const decks = await api.listDecks();
  const source = h('textarea', { class: 'code', rows: 12, placeholder: '{ "baralho": "...", "cards": [ ... ] }', spellcheck: false });
  const file = h('input', {
    type: 'file', accept: '.json,application/json,text/plain',
    onChange: async () => {
      const [chosen] = file.files;
      if (!chosen) return;
      if (chosen.size > MAX_BYTES) return toast('O arquivo passa de 1 MB.');
      source.value = await chosen.text();
      preview();
    },
  });
  const destination = h('select', { onChange: () => source.value.trim() && preview() },
    h('option', { value: '' }, 'Criar um baralho novo'),
    decks.map((d) => h('option', { value: d.id }, d.name)),
  );
  destination.value = decks.some((d) => d.id === presetDeckId) ? presetDeckId : '';
  const result = h('div', { 'aria-live': 'polite' });
  source.addEventListener('input', () => result.replaceChildren());

  const copy = h('button', {
    class: 'ghost', type: 'button',
    onClick: () => busy(copy, async () => {
      await navigator.clipboard.writeText(AI_PROMPT);
      toast('Prompt copiado. Troque [ASSUNTO] e [NÍVEL] antes de enviar.');
    }),
  }, 'Copiar prompt para a IA');

  async function preview() {
    result.replaceChildren();
    try {
      const deckId = destination.value || null;
      const existing = deckId ? (await api.listCards(deckId)).map((c) => c.front) : [];
      const parsed = parseImport(source.value, existing);
      const name = h('input', { required: true, maxLength: 100, value: parsed.deck.name });
      const confirmButton = h('button', { class: 'primary', type: 'submit', disabled: !parsed.cards.length },
        `Importar ${plural(parsed.cards.length, 'card')}`);

      result.replaceChildren(
        h('form', {
          class: 'panel',
          onSubmit: (event) => {
            event.preventDefault();
            busy(confirmButton, async () => {
              const id = await api.importCards({ deckId, deck: { ...parsed.deck, name: name.value.trim() }, cards: parsed.cards });
              toast(`${plural(parsed.cards.length, 'card importado', 'cards importados')}.`);
              window.location.hash = `#/baralho/${id}`;
            });
          },
        },
        h('h2', {}, 'Confira antes de importar'),
        !deckId && field('Nome do baralho', name),
        parsed.repeated > 0 && h('p', { class: 'muted' }, `${plural(parsed.repeated, 'pergunta repetida ignorada', 'perguntas repetidas ignoradas')}.`),
        parsed.errors.length > 0 && h('ul', { class: 'errors' }, parsed.errors.slice(0, 20).map((e) => h('li', {}, e))),
        h('ul', { class: 'preview' }, parsed.cards.map((c) => h('li', {},
          h('strong', {}, c.front),
          h('code', {}, c.back),
          c.accepted && h('small', {}, `Também aceita: ${c.accepted.split('\n').join(', ')}`),
          c.note && h('small', {}, c.note),
        ))),
        confirmButton),
      );
    } catch (error) {
      result.replaceChildren(h('p', { class: 'errors', role: 'alert' }, error.message));
    }
  }

  const check = h('button', { class: 'primary', type: 'button', onClick: () => busy(check, preview) }, 'Ver prévia');

  return [
    h('header', { class: 'page-head' },
      h('div', {},
        h('h1', {}, 'Importar cards'),
        h('p', { class: 'muted' }, 'Peça os cards a uma IA e traga o JSON. Revise as respostas, porque a IA pode errar.'),
      ),
      copy,
    ),
    h('div', { class: 'panel' },
      field('Destino', destination),
      field('Arquivo .json', file),
      field('Ou cole o texto aqui', source),
      check,
    ),
    result,
  ];
}
