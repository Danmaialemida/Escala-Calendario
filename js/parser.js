// Recebe as palavras do OCR e devolve 7 dias da linha do usuário.
import { normalizeCell } from './normalize.js';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THUR', 'FRI', 'SAT'];
const ALIASES = {
  SUN: ['SUN', 'SUNDAY'],
  MON: ['MON', 'MONDAY'],
  TUE: ['TUE', 'TUES', 'TUESDAY'],
  WED: ['WED', 'WEDNESDAY'],
  THUR: ['THUR', 'THU', 'THURS', 'THURSDAY'],
  FRI: ['FRI', 'FRIDAY'],
  SAT: ['SAT', 'SATURDAY']
};

function clean(s) {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function oneEditAway(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      if (++edits > 1) return false;
      if (a.length >= b.length) i++;
      if (b.length >= a.length) j++;
    }
  }
  return edits + (i < a.length || j < b.length ? 1 : 0) <= 1;
}

function weekdayFor(text) {
  const token = clean(text);
  for (const day of WEEKDAYS) {
    if (ALIASES[day].includes(token)) return day;
  }
  // Tesseract às vezes troca ou perde um caractere nos cabeçalhos impressos.
  if (token.length >= 3 && token.length <= 5) {
    for (const day of WEEKDAYS) {
      if (ALIASES[day].some((alias) => alias.length <= 5 && oneEditAway(token, alias))) return day;
    }
  }
  return null;
}

function findHeaderCandidates(words) {
  // A foto pode conter várias tabelas na mesma altura. Agrupar só por Y
  // mistura os dias delas; avalia sequências ordenadas de cabeçalhos por X.
  const hits = [];
  for (const w of words) {
    const day = weekdayFor(w.text);
    if (day) hits.push({ day, ...w });
  }
  if (hits.length < 5) return [];

  const headers = [];
  for (const h of hits) {
    const row = hits.filter((o) => Math.abs(o.cy - h.cy) < 55)
      .sort((a, b) => a.cx - b.cx);
    // Tenta iniciar a sequência em cada ocorrência de domingo. Cabeçalhos
    // repetidos em quadros vizinhos deixam de sobrescrever a mesma coluna.
    for (let start = 0; start < row.length; start++) {
      const sequence = [row[start]];
      let last = row[start];
      for (let i = start + 1; i < row.length; i++) {
        const nextDay = WEEKDAYS[WEEKDAYS.indexOf(last.day) + 1];
        if (!nextDay) break;
        const candidate = row[i];
        const gap = candidate.cx - last.cx;
        if (candidate.day === nextDay && gap > 12) {
          sequence.push(candidate);
          last = candidate;
        }
      }
      if (sequence.length < 5) continue;
      const gaps = sequence.slice(1).map((item, i) => item.cx - sequence[i].cx);
      const spread = Math.max(...gaps) - Math.min(...gaps);
      const score = sequence.length * 100 - spread;
      const cols = Object.fromEntries(sequence.map((item) => [item.day, item]));
      const headerY = Math.max(...sequence.map((item) => item.cy));
      const duplicate = headers.find((header) =>
        Math.abs(header.headerY - headerY) < 30 &&
        Object.keys(cols).filter((day) => header.cols[day]).length ===
          Math.min(Object.keys(cols).length, Object.keys(header.cols).length) &&
        Object.keys(cols).filter((day) => header.cols[day])
          .every((day) => Math.abs(cols[day].cx - header.cols[day].cx) < 35));
      if (!duplicate) headers.push({ cols, headerY, score });
      else if (score > duplicate.score) Object.assign(duplicate, { cols, headerY, score });
    }
  }
  return headers.sort((a, b) => a.headerY - b.headerY);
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

function findUserRows(words, userName, headerY, cols, bottomY = Infinity) {
  const target = clean(userName);
  if (!target) return [];

  // O nome fica à esquerda das colunas dos dias. Agrupar por altura junta
  // nomes compostos (por exemplo, "Daniel" e "M") em uma única linha.
  const nameBoundary = Math.min(...Object.values(cols).map((c) => c.cx));
  const nameWords = words
    .filter((w) => w.cy > headerY && w.cy < bottomY && w.x0 < nameBoundary && /^\p{L}[\p{L}.'-]*$/u.test(w.text))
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
  const headers = findHeaderCandidates(words);
  if (!headers.length) {
    const weekdayTokens = words.filter((word) => weekdayFor(word.text)).map((word) => word.text).slice(0, 20);
    return {
      error: 'Não achei o cabeçalho com os dias da semana.',
      debug: { wordCount: words.length, weekdayTokens }
    };
  }

  const candidates = [];
  headers.forEach((header, index) => {
    const nextHeader = headers.slice(index + 1).find((item) =>
      item.headerY > header.headerY + 40 &&
      WEEKDAYS.filter((day) => item.cols[day] && header.cols[day]).length >= 5 &&
      WEEKDAYS.filter((day) => item.cols[day] && header.cols[day])
        .every((day) => Math.abs(item.cols[day].cx - header.cols[day].cx) < 120));
    const dates = findDates(words, header.cols);
    const rows = findUserRows(words, userName, header.headerY, header.cols, nextHeader?.headerY);
    rows.forEach((row) => candidates.push({ ...row, cols: header.cols, dates }));
  });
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
    const col = row.cols[day];
    let text = '';
    if (col) {
      const mine = inRow
        .filter((w) => {
          // coluna mais próxima
          let bestDay = null;
          let bestDist = Infinity;
          for (const d of Object.keys(row.cols)) {
            const dist = Math.abs(w.cx - row.cols[d].cx);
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
      date: row.dates[day] || null,
      rawText: text,
      ...cell,
      uncertain: cell.uncertain || !row.dates[day]
    };
  });

  return { days, rowName: row.name };
}

