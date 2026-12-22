import * as api from '../api.js';
import { summarize } from '../lib/stats.js';
import { h } from '../ui.js';

export async function statsView() {
  const stats = summarize(await api.reviewDays());
  const max = Math.max(1, ...stats.week.map((d) => d.total));
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
  const numbers = [
    ['Revisões hoje', stats.today],
    ['Taxa de acerto', stats.accuracy === null ? 'sem dados' : `${stats.accuracy}%`],
    ['Dias seguidos', stats.streak],
    ['Total de revisões', stats.total],
  ];

  return [
    h('h1', {}, 'Estatísticas'),
    h('dl', { class: 'numbers' }, numbers.map(([term, value]) => h('div', {}, h('dt', {}, term), h('dd', {}, String(value))))),
    h('section', { class: 'panel' },
      h('h2', {}, 'Revisões nos últimos 7 dias'),
      h('ol', { class: 'chart' }, stats.week.map(({ date, total }, i) => {
        const bar = h('span', { class: 'bar' });
        // Estilo via CSSOM, permitido pela política de segurança.
        bar.style.height = `${(total / max) * 14}rem`;
        return h('li', { class: i === 6 ? 'today' : '' },
          h('strong', {}, String(total)),
          bar,
          h('span', {}, i === 6 ? 'hoje' : weekday.format(date).replace('.', '')),
        );
      })),
    ),
  ];
}
