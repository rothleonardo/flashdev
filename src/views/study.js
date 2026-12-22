import * as api from '../api.js';
import { schedule, intervalLabel, GRADES } from '../lib/srs.js';
import { isCorrect } from '../lib/answer.js';
import { h, icon, busy, plural } from '../ui.js';

const LABELS = { again: 'Errei', hard: 'Difícil', good: 'Bom', easy: 'Fácil' };

/** Sessão de estudo. `signal` é abortado quando a pessoa sai da tela. */
export async function studyView(deckId, signal) {
  const cards = await api.dueCards(deckId);
  const screen = h('div', { class: 'study' });
  if (!cards.length) {
    screen.append(
      h('h1', {}, 'Nada para revisar agora'),
      h('a', { class: 'button primary', href: '#/' }, 'Voltar aos baralhos'),
    );
    return screen;
  }

  const title = deckId ? cards[0].decks.name : 'Todos os baralhos';
  let onKey = () => {};
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    onKey(event);
  }, { signal });

  function session(list, practice) {
    const queue = [...list];
    const missed = new Map();
    const seen = new Set();
    const startedAt = Date.now();
    let done = 0;

    function head() {
      return [
        h('div', { class: 'study-head' },
          h('a', { class: 'link', href: '#/' }, icon('back'), practice ? 'Treino dos errados (não conta)' : title),
          h('span', { class: 'muted' }, `${done + 1} de ${list.length}`),
        ),
        h('progress', { max: list.length, value: done, 'aria-label': 'Progresso da sessão' }),
      ];
    }

    function question() {
      if (!queue.length) return summary();
      const card = queue[0];
      const input = h('input', {
        class: 'code', placeholder: 'Digite sua resposta', 'aria-label': 'Sua resposta',
        autocomplete: 'off', autocapitalize: 'off', spellcheck: false,
      });
      onKey = () => {};
      screen.replaceChildren(
        ...head(),
        h('div', { class: 'card front' }, h('p', { class: 'question' }, card.front)),
        h('form', { class: 'answer-form', onSubmit: (e) => { e.preventDefault(); answer(card, input.value); } },
          input,
          h('button', { class: 'primary', type: 'submit' }, 'Conferir'),
        ),
        h('p', { class: 'hint' }, 'Enter confere. Com o campo vazio, Enter mostra a resposta.'),
      );
      input.focus();
    }

    function answer(card, typed) {
      const flipped = !typed.trim();
      const right = isCorrect(typed, card, card.decks.case_sensitive);
      let suggested = flipped || right ? 'good' : 'again';
      const buttons = new Map();

      const highlight = () => {
        for (const [grade, button] of buttons) button.classList.toggle('suggested', grade === suggested);
      };

      const choose = (grade) => busy(buttons.get(grade), async () => {
        const next = schedule(card, grade);
        onKey = () => {};
        buttons.forEach((b) => { if (b !== buttons.get(grade)) b.disabled = true; });
        try {
          if (!practice) await api.recordReview(card.id, grade, next);
        } catch (error) {
          buttons.forEach((b) => { b.disabled = false; });
          onKey = gradeKeys;
          throw error;
        }
        queue.shift();
        if (!seen.has(card.id) && grade === 'again') missed.set(card.id, card);
        seen.add(card.id);
        if (grade === 'again') queue.push(practice ? card : { ...card, ...next, due: next.due.toISOString() });
        else done++;
        question();
      });

      function gradeKeys(event) {
        const index = ['1', '2', '3', '4'].indexOf(event.key);
        if (index >= 0) choose(GRADES[index]);
        else if (event.key === 'Enter' && !event.target.closest('button, a')) {
          event.preventDefault();
          choose(suggested);
        }
      }

      for (const grade of GRADES) {
        buttons.set(grade, h('button', { class: `grade ${grade}`, onClick: () => choose(grade) },
          h('strong', {}, h('kbd', {}, String(GRADES.indexOf(grade) + 1)), LABELS[grade]),
          h('span', {}, practice ? '' : intervalLabel(card, grade)),
        ));
      }
      highlight();

      const override = h('button', {
        class: 'link',
        onClick: () => {
          suggested = 'good';
          highlight();
          override.replaceWith(h('p', { class: 'muted' }, 'Certo, vamos contar como acerto.'));
        },
      }, 'Minha resposta estava certa');

      screen.replaceChildren(
        ...head(),
        h('div', { class: 'card back', role: 'status' },
          h('p', { class: 'muted' }, card.front),
          !flipped && h('p', { class: `verdict ${right ? 'right' : 'wrong'}` }, icon(right ? 'check' : 'x'), right ? 'Você acertou' : 'Não foi dessa vez'),
          !flipped && !right
            ? h('div', { class: 'compare' },
                h('div', {}, h('span', { class: 'muted' }, 'Você escreveu'), h('code', { class: 'typed' }, typed)),
                h('div', {}, h('span', { class: 'muted' }, 'Resposta certa'), h('code', { class: 'solution' }, card.back)),
              )
            : h('code', { class: 'solution big' }, card.back),
          card.note && h('div', { class: 'note' }, h('pre', {}, card.note)),
          !flipped && !right && override,
        ),
        h('div', { class: 'grades' }, [...buttons.values()]),
        h('p', { class: 'hint' }, 'Teclas 1 a 4 escolhem. Enter aceita a opção destacada.'),
      );
      document.activeElement?.blur();
      onKey = gradeKeys;
    }

    async function summary() {
      onKey = () => {};
      const minutes = Math.max(1, Math.round((Date.now() - startedAt) / 60_000));
      const rows = [['Tempo de estudo', `${minutes} min`], ['Cards que você errou', String(missed.size)]];
      if (!practice) {
        const today = new Date();
        const endOfTomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2, 0, 0, -1);
        const count = await api.countDueBefore(endOfTomorrow).catch(() => null);
        if (count !== null) rows.push(['Para revisar até amanhã', plural(count, 'card')]);
      }
      if (signal.aborted) return;
      screen.replaceChildren(
        h('h1', {}, practice ? 'Treino concluído' : 'Revisão concluída'),
        h('p', { class: 'muted' }, `Você acertou ${list.length - missed.size} de ${list.length} na primeira tentativa.`),
        h('dl', { class: 'panel summary' }, rows.map(([term, value]) => h('div', {}, h('dt', {}, term), h('dd', {}, value)))),
        h('div', { class: 'row center' },
          h('a', { class: 'button primary', href: '#/' }, 'Voltar aos baralhos'),
          missed.size > 0 && h('button', { class: 'ghost', onClick: () => session([...missed.values()], true) },
            missed.size === 1 ? 'Rever o card errado' : `Rever os ${missed.size} errados`),
        ),
      );
    }

    question();
  }

  session(cards, false);
  // O foco só funciona depois que a tela entra na página.
  requestAnimationFrame(() => screen.querySelector('input')?.focus());
  return screen;
}
