export const dayKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** `rows`: [{ day: 'AAAA-MM-DD', total, correct }] vindas do banco. */
export function summarize(rows, now = new Date()) {
  const byDay = new Map(rows.map((row) => [row.day, row]));
  const daysAgo = (n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const correct = rows.reduce((sum, row) => sum + row.correct, 0);

  // A sequência continua valendo se a pessoa ainda não estudou hoje.
  let offset = byDay.has(dayKey(now)) ? 0 : 1;
  let streak = 0;
  while (byDay.has(dayKey(daysAgo(offset++)))) streak++;

  const week = Array.from({ length: 7 }, (_, i) => {
    const date = daysAgo(6 - i);
    return { date, total: byDay.get(dayKey(date))?.total ?? 0 };
  });

  return { today: week[6].total, total, accuracy: total ? Math.round((correct / total) * 100) : null, streak, week };
}
