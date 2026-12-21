// Escolhe o turno mais provável a partir de várias leituras imperfeitas do OCR.
import { normalizeCell } from './normalize.js';

// Turnos já vistos nas escalas. Outros também são aceitos se lidos igual ao menos duas vezes.
export const KNOWN_SHIFTS = [
  '6-12', '6-230', '630-3', '930-6', '12-630', '10-630', '4-1230',
  '5-930', '12-830', '4-9', '1-430', '8-1', '430-8', '11-4'
];

export function distance(a, b, cost = () => 1) {
  let prev = [0];
  for (let j = 1; j <= b.length; j++) prev[j] = prev[j - 1] + cost(b[j - 1]);
  for (let i = 1; i <= a.length; i++) {
    const row = [prev[0] + cost(a[i - 1])];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        prev[j] + cost(a[i - 1]),
        row[j - 1] + cost(b[j - 1]),
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = row;
  }
  return prev[b.length];
}

// Horas de 1 a 12, minutos redondos e duração entre 3 e 10 horas.
export function plausible(text) {
  const m = /^(\d{1,2}?)(00|15|30|45)?-(\d{1,2}?)(00|15|30|45)?$/.exec(text);
  if (!m || +m[1] < 1 || +m[1] > 12 || +m[3] < 1 || +m[3] > 12) return false;
  const cell = normalizeCell(text);
  if (cell.type !== 'work' || !cell.start || !cell.end) return false;
  const minutes = (cell.end.h - cell.start.h + 24 * (cell.endDayOffset || 0)) * 60 + cell.end.m - cell.start.m;
  return minutes >= 180 && minutes <= 600;
}

export function decodeShift(readings) {
  const texts = readings.map((t) => String(t || '').replace(/^-+|-+$/g, '')).filter((t) => /\d/.test(t));
  if (!texts.length) return { text: '', certain: false };
  const candidates = new Set([...KNOWN_SHIFTS, ...texts.filter((t, i) => plausible(t) && texts.indexOf(t) !== i)]);
  const ranked = [...candidates].map((text) => ({
    text,
    exact: texts.filter((t) => t === text).length,
    score: texts.reduce((sum, t) =>
      sum + Math.exp(-1.3 * distance(t, text, (ch) => (ch === '-' ? 0.3 : 1))), 0) *
      (KNOWN_SHIFTS.includes(text) ? 1 : 0.6)
  })).sort((a, b) => b.score - a.score);
  const [best, second] = ranked;
  // Horário fora da lista sempre pede conferência.
  const certain = KNOWN_SHIFTS.includes(best.text) && best.exact >= 2 && best.score > second.score * 1.8;
  return { text: best.text, certain };
}
