/** Compara a resposta digitada com a certa e com as alternativas (uma por linha). */
export function isCorrect(typed, card, caseSensitive) {
  const normalize = (text) => {
    const clean = text.trim().replace(/\s+/g, ' ');
    if (caseSensitive) return clean;
    // Fora de código, ignora maiúsculas, acentos e ponto final.
    return clean.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\.+$/, '');
  };
  const answer = normalize(typed);
  if (!answer) return false;
  return [card.back, ...card.accepted.split('\n')].some((option) => normalize(option) === answer);
}
