import * as api from '../api.js';
import { h, icon, field, busy, plural, toast } from '../ui.js';

export async function deckView(id) {
  const [deck, initial] = await Promise.all([api.getDeck(id), api.listCards(id)]);
  let cards = initial;
  let selected = null;

  const count = h('span', { class: 'muted' });
  const list = h('ul', { class: 'panel list cards' });
  const editor = h('div', { class: 'editor' });
  const title = h('h1', {}, deck.name);

  function renderList() {
    count.textContent = plural(cards.length, 'card');
    list.replaceChildren(...cards.map((card) =>
      h('li', {},
        h('button', { class: `card-row ${card.id === selected ? 'selected' : ''}`, onClick: () => edit(card) },
          h('strong', {}, card.front),
          h('code', {}, card.back),
        ),
      ),
    ));
    if (!cards.length) list.append(h('li', { class: 'empty' }, 'Este baralho ainda não tem cards.'));
  }

  async function reload(nextCard) {
    cards = await api.listCards(id);
    edit(nextCard);
  }

  function edit(card) {
    selected = card?.id ?? null;
    const front = h('textarea', { required: true, maxLength: 1000, rows: 2, value: card?.front ?? '' });
    const back = h('input', { class: 'code', required: true, maxLength: 500, value: card?.back ?? '' });
    const accepted = h('textarea', { class: 'code', maxLength: 2000, rows: 3, value: card?.accepted ?? '' });
    const note = h('textarea', { class: 'code', maxLength: 2000, rows: 3, value: card?.note ?? '' });
    const save = h('button', { class: 'primary', type: 'submit' }, 'Salvar card');
    const remove = card && h('button', {
      class: 'link danger', type: 'button',
      onClick: () => confirm('Excluir este card?') && busy(remove, async () => { await api.deleteCard(card.id); await reload(); }),
    }, 'Excluir card');

    editor.replaceChildren(
      h('form', {
        class: 'panel',
        onSubmit: (event) => {
          event.preventDefault();
          busy(save, async () => {
            await api.saveCard({
              ...(card ? { id: card.id } : { deck_id: id }),
              front: front.value.trim(), back: back.value.trim(), accepted: accepted.value.trim(), note: note.value.trim(),
            });
            toast('Card salvo.');
            await reload();
          });
        },
      },
      h('h2', {}, card ? 'Editar card' : 'Novo card'),
      field('Pergunta', front),
      field('Resposta', back),
      field('Outras respostas aceitas (uma por linha)', accepted),
      field('Explicação (opcional)', note),
      h('div', { class: 'row' },
        save,
        card && h('button', { class: 'ghost', type: 'button', onClick: () => edit() }, 'Cancelar'),
        remove,
      )),
    );
    renderList();
    if (card && window.matchMedia('(max-width: 800px)').matches) editor.scrollIntoView();
  }

  const rename = h('button', {
    class: 'link accent',
    onClick: () => {
      const name = prompt('Novo nome do baralho', title.textContent)?.trim();
      if (name) busy(rename, async () => { await api.updateDeck(id, { name }); title.textContent = name; });
    },
  }, 'Renomear');
  const remove = h('button', {
    class: 'link',
    onClick: () => confirm(`Excluir o baralho "${title.textContent}" e todos os cards dele?`) &&
      busy(remove, async () => { await api.deleteDeck(id); window.location.hash = '#/'; }),
  }, 'Excluir baralho');

  edit();
  return [
    h('header', { class: 'page-head' },
      h('div', {}, title, h('div', { class: 'row' }, count, rename, remove)),
      h('div', { class: 'row' },
        h('a', { class: 'link', href: `#/importar/${id}` }, 'Importar JSON'),
        h('button', { class: 'primary', onClick: () => { edit(); editor.querySelector('textarea').focus(); } }, icon('plus'), 'Novo card'),
      ),
    ),
    h('div', { class: 'split' }, list, editor),
  ];
}
