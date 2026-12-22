// Repetição espaçada: versão simplificada do SM-2 (o algoritmo do Anki).
export const GRADES = ['again', 'hard', 'good', 'easy'];
const MIN_EASE = 1.3;
const MAX_INTERVAL = 365;

/** Calcula o novo agendamento. `card` usa os nomes das colunas do banco. */
export function schedule({ reps, interval_days: interval, ease }, grade, now = new Date()) {
  if (!GRADES.includes(grade)) throw new Error('nota inválida');

  if (grade === 'again') {
    return { reps: 0, interval_days: 0, ease: Math.max(MIN_EASE, ease - 0.2), due: new Date(now.getTime() + 60_000) };
  }

  if (grade === 'hard') {
    ease = Math.max(MIN_EASE, ease - 0.15);
    interval = Math.max(1, Math.round(interval * 1.2));
  } else if (grade === 'good') {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 3;
    else interval = Math.max(interval + 1, Math.round(interval * ease));
  } else {
    interval = reps === 0 ? 4 : Math.max(interval + 2, Math.round(interval * ease * 1.3));
    ease += 0.15;
  }
  interval = Math.min(interval, MAX_INTERVAL);

  // Vence à meia-noite local do dia, para aparecer em qualquer hora daquele dia.
  const due = new Date(now.getFullYear(), now.getMonth(), now.getDate() + interval);
  return { reps: reps + 1, interval_days: interval, ease, due };
}

export function intervalLabel(card, grade) {
  if (grade === 'again') return 'volta nesta sessão';
  const { interval_days: days } = schedule(card, grade);
  return days === 1 ? 'em 1 dia' : `em ${days} dias`;
}
