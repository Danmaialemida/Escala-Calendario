// Recebe as palavras do OCR e devolve 7 dias da linha do usuário.
import { normalizeCell } from './normalize.js';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THUR', 'FRI', 'SAT'];
const ALIASES = {
  SUN: ['SUN'],
  MON: ['MON'],
  TUE: ['TUE', 'TUES'],
  WED: ['WED'],
  THUR: ['THUR', 'THU', 'THURS'],
  FRI: ['FRI'],
  SAT: ['SAT']
};

function clean(s) {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function findHeaderColumns(words) {
  // procura uma palavra por dia da semana, na mesma faixa vertical
  const hits = [];
  for (const w of words) {
    const c = clean(w.text);
    for (const day of WEEKDAYS) {
      if (ALIASES[day].includes(c)) hits.push({ day, ...w });
    }
  }
  if (hits.length < 5) return null;

  // agrupa por altura parecida e escolhe o grupo com mais dias distintos
  let best = null;
  for (const h of hits) {
    const group = hits.filter((o) => Math.abs(o.cy - h.cy) < 40);
    const days = new Set(group.map((g) => g.day));
    if (!best || days.size > best.days.size) best = { group, days };
  }
  if (!best || best.days.size < 5) return null;

  const cols = {};
  for (const g of best.group) cols[g.day] = g;
  return cols;
}

function findDates(words, cols) {
  // números logo acima de cada dia da semana
  const dates = {};
  for (const day of Object.keys(cols)) {
    const c = cols[day];
    const cand = words
      .filter((w) => /^\d{1,2}$/.test(w.text) && w.cy < c.cy && c.cy - w.cy < 120)
      .filter((w) => Math.abs(w.cx - c.cx) < 60)
      .sort((a, b) => Math.abs(a.cx - c.cx) - Math.abs(b.cx - c.cx));
    if (cand.length) dates[day] = parseInt(cand[0].text, 10);
  }
  return dates;
}

function findUserRows(words, userName, headerY, cols) {
  const target = clean(userName);
  if (!target) return [];

  // O nome fica à esquerda das colunas dos dias. Agrupar por altura junta
  // nomes compostos (por exemplo, "Daniel" e "M") em uma única linha.
  const nameBoundary = Math.min(...Object.values(cols).map((c) => c.cx));
  const nameWords = words
    .filter((w) => w.cy > headerY && w.x0 < nameBoundary && /^\p{L}[\p{L}.'-]*$/u.test(w.text))
    .sort((a, b) => a.cy - b.cy || a.x0 - b.x0);
  const bands = [];
  for (const word of nameWords) {
    let band = bands.find((b) => Math.abs(b.cy - word.cy) < Math.max(18, (word.y1 - word.y0) * 1.4));
    if (!band) {
      band = { words: [], cy: word.cy };
      bands.push(band);
    }
    band.words.push(word);
    band.cy = band.words.reduce((sum, item) => sum + item.cy, 0) / band.words.length;
  }

  return bands.map((band) => {
    const rowWords = band.words.sort((a, b) => a.x0 - b.x0);
    const name = rowWords.map((w) => w.text).join(' ').trim();
    const normalized = clean(name);
    const matches = normalized === target || (target.length >= 3 && normalized.includes(target)) ||
      (normalized.length >= 3 && target.includes(normalized));
    if (!matches) return null;
    const row = {
      name,
      cy: band.cy,
      y0: Math.min(...rowWords.map((w) => w.y0)),
      y1: Math.max(...rowWords.map((w) => w.y1)),
      x0: Math.min(...rowWords.map((w) => w.x0)),
      x1: Math.max(...rowWords.map((w) => w.x1))
    };
    row.preview = words
      .filter((w) => Math.abs(w.cy - row.cy) < Math.max(20, row.y1 - row.y0) && w.x0 > row.x1)
      .sort((a, b) => a.x0 - b.x0)
      .map((w) => w.text)
      .join(' · ');
    return row;
  }).filter(Boolean);
}

export function parseSchedule(words, userName, selectedRow = null, fullName = '') {
  const cols = findHeaderColumns(words);
  if (!cols) return { error: 'Não achei o cabeçalho com os dias da semana.' };

  const headerY = Math.max(...Object.values(cols).map((c) => c.cy));
  const dates = findDates(words, cols);
  const candidates = findUserRows(words, userName, headerY, cols);
  if (!candidates.length) return { error: 'Não achei o nome "' + userName + '" na imagem.' };
  const savedExact = fullName
    ? candidates.find((candidate) => clean(candidate.name) === clean(fullName))
    : null;
  const typedExact = /\s/.test(userName.trim())
    ? candidates.find((candidate) => clean(candidate.name) === clean(userName))
    : null;
  const row = selectedRow
    ? candidates.find((candidate) => Math.abs(candidate.cy - selectedRow.cy) < 1)
    : (savedExact || typedExact || (candidates.length === 1 ? candidates[0] : null));
  if (!row) return { choose: candidates };

  const rowHeight = Math.max(30, row.y1 - row.y0);
  const inRow = words.filter((w) => Math.abs(w.cy - row.cy) < rowHeight * 0.9 && w.x0 > row.x1);

  const days = WEEKDAYS.map((day) => {
    const col = cols[day];
    let text = '';
    if (col) {
      const mine = inRow
        .filter((w) => {
          // coluna mais próxima
          let bestDay = null;
          let bestDist = Infinity;
          for (const d of Object.keys(cols)) {
            const dist = Math.abs(w.cx - cols[d].cx);
            if (dist < bestDist) {
              bestDist = dist;
              bestDay = d;
            }
          }
          return bestDay === day;
        })
        .sort((a, b) => a.x0 - b.x0);
      text = mine.map((w) => w.text).join('');
    }
    const cell = normalizeCell(text);
    return {
      weekday: day,
      date: dates[day] || null,
      rawText: text,
      ...cell,
      uncertain: cell.uncertain || !dates[day]
    };
  });

  return { days, rowName: row.name };
}
