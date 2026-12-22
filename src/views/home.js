import * as api from '../api.js';
import { h, icon, field, busy, plural, CATEGORY } from '../ui.js';

export async function homeView() {
  const decks = await api.listDecks();
  const due = decks.reduce((sum, d) => sum + d.due, 0);
  const examples = h('button', {
    class: 'ghost',
    onClick: () => busy(examples, async () => { await api.addExamples(); window.dispatchEvent(new Event('hashchange')); }),
  }, 'Adicionar baralhos de exemplo');

  const form = newDeckForm();
  const heading = !decks.length ? 'Crie seu primeiro baralho' : due ? `${plural(due, 'card')} para revisar hoje` : 'Tudo revisado por hoje';

  return [
    h('header', { class: 'page-head' },
      h('div', {},
        h('h1', {}, heading),
        due > 0 && h('p', { class: 'muted' }, `Cerca de ${plural(Math.max(1, Math.round(due / 4)), 'minuto')} de estudo`),
      ),
      due > 0 && h('a', { class: 'button primary large', href: '#/estudar' }, `Revisar os ${Math.min(due, 200)}`),
    ),
    h('div', { class: 'section-head' },
      h('h2', {}, 'Seus baralhos'),
      h('div', { class: 'row' },
        h('a', { class: 'link', href: '#/importar' }, 'Importar JSON'),
        h('button', { class: 'link accent', onClick: () => { form.hidden = !form.hidden; form.querySelector('input').focus(); } }, icon('plus'), 'Novo baralho'),
      ),
    ),
    form,
    decks.length
      ? h('ul', { class: 'panel list' }, decks.map(deckRow))
      : h('div', { class: 'panel empty' },
          h('p', {}, 'Comece com os exemplos, importe um JSON gerado por IA ou crie um baralho vazio.'),
          examples,
        ),
  ];
}

function deckRow(deck) {
  const percent = deck.total ? Math.round((deck.learned / deck.total) * 100) : 0;
  const category = CATEGORY[deck.category];
  return h('li', { class: 'deck' },
    h('div', {},
      h('h3', {}, deck.name),
      h('p', { class: 'muted' }, plural(deck.total, 'card') + (category ? ` de ${category}` : '')),
    ),
    h('p', { class: 'due' }, h('strong', {}, String(deck.due)), ' para revisar'),
    h('div', { class: 'learned' },
      h('progress', { max: 100, value: percent, 'aria-label': 'Aprendido' }),
      h('span', { class: 'muted' }, `${percent}% aprendido`),
    ),
    deck.due
      ? h('a', { class: 'button ghost', href: `#/estudar/${deck.id}` }, 'Estudar')
      : h('span', { class: 'muted done' }, deck.total ? 'Em dia' : 'Vazio'),
    h('a', { class: 'icon-button', href: `#/baralho/${deck.id}`, 'aria-label': `Editar ${deck.name}` }, icon('edit')),
  );
}

function newDeckForm() {
  const name = h('input', { required: true, maxLength: 100 });
  const category = h('select', {},
    h('option', { value: 'programacao' }, 'Programação'),
    h('option', { value: 'ingles' }, 'Inglês'),
    h('option', { value: 'outro' }, 'Outro'),
  );
  const caseSensitive = h('input', { type: 'checkbox' });
  const submit = h('button', { class: 'primary', type: 'submit' }, 'Criar baralho');
  return h('form', {
    class: 'panel inline-form',
    hidden: true,
    onSubmit: (event) => {
      event.preventDefault();
      busy(submit, async () => {
        const deck = await api.createDeck({ name: name.value.trim(), category: category.value, case_sensitive: caseSensitive.checked });
        window.location.hash = `#/baralho/${deck.id}`;
      });
    },
  },
  field('Nome', name),
  field('Categoria', category),
  h('label', { class: 'check' }, caseSensitive, 'Diferenciar maiúsculas (bom para código)'),
  submit);
}
