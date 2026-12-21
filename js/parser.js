// Localiza primeiro o nome e, em seguida, associa o cabeçalho mais próximo acima.
import { normalizeCell } from './normalize.js';

const ORDER = ['SUN', 'MON', 'TUE', 'WED', 'THUR', 'FRI', 'SAT'];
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
  return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return d[a.length][b.length];
}

function matchDay(text) {
  const token = clean(text);
  // Esta anotação aparece embaixo de THUR/FRI e não pode virar SAT.
  if (token === 'STAT' || token.length < 3) return null;

  for (const day of ORDER) {
    if (ALIASES[day].includes(token)) return { day, dist: 0 };
  }

  let best = null;
  let bestDist = Infinity;
  for (const day of ORDER) {
    for (const alias of ALIASES[day]) {
      if (alias.length > 5) continue;
      const dist = lev(token, alias);
      if (dist < bestDist) {
        bestDist = dist;
        best = day;
      }
    }
  }
  return bestDist <= 1 ? { day: best, dist: bestDist } : null;
}

function headerHits(words) {
  const hits = [];
  for (const word of words) {
    const match = matchDay(word.text);
    if (match) hits.push({ ...word, ...match });
  }
  return hits;
}

function fitColumns(found) {
  const pts = Object.entries(found).map(([day, word]) => [ORDER.indexOf(day), word.cx]);
  const n = pts.length;
  if (n < 3) return null;
  const sx = pts.reduce((sum, p) => sum + p[0], 0);
  const sy = pts.reduce((sum, p) => sum + p[1], 0);
  const sxx = pts.reduce((sum, p) => sum + p[0] * p[0], 0);
  const sxy = pts.reduce((sum, p) => sum + p[0] * p[1], 0);
  const denominator = n * sxx - sx * sx;
  if (!denominator) return null;
  const pitch = (n * sxy - sx * sy) / denominator;
  const intercept = (sy - pitch * sx) / n;
  if (!(pitch > 20)) return null;

  const residuals = pts.map(([i, x]) => Math.abs(x - (intercept + pitch * i)));
  if (residuals.some((residual) => residual > pitch * 0.45)) return null;
  const cy = Object.values(found).reduce((sum, word) => sum + word.cy, 0) / n;
  const cols = {};
  ORDER.forEach((day, i) => {
    const observed = found[day];
    cols[day] = observed
      ? { ...observed, inferred: false }
      : { day, cx: intercept + pitch * i, cy, x0: 0, x1: 0, y0: cy, y1: cy, inferred: true };
  });
  return { cols, pitch, headerY: cy, observedDays: n };
}

function findHeaderRows(words) {
  const hits = headerHits(words).sort((a, b) => a.cy - b.cy);
  const bands = [];
  for (const hit of hits) {
    let band = bands.find((item) => Math.abs(item.cy - hit.cy) < 40);
    if (!band) {
      band = { hits: [], cy: hit.cy };
      bands.push(band);
    }
    band.hits.push(hit);
    band.cy = band.hits.reduce((sum, item) => sum + item.cy, 0) / band.hits.length;
  }

  const headers = [];
  for (const band of bands) {
    const found = {};
    for (const hit of band.hits) {
      const old = found[hit.day];
      if (!old || hit.dist < old.dist || (hit.dist === old.dist && hit.conf > old.conf)) {
        found[hit.day] = hit;
      }
    }
    const fitted = fitColumns(found);
    if (!fitted) continue;

    const duplicate = headers.find((header) =>
      Math.abs(header.headerY - fitted.headerY) < 28 &&
      Math.abs(header.cols.SUN.cx - fitted.cols.SUN.cx) < Math.min(header.pitch, fitted.pitch) * 0.45);
    if (!duplicate) headers.push(fitted);
    else if (fitted.observedDays > duplicate.observedDays) Object.assign(duplicate, fitted);
  }
  return headers.sort((a, b) => a.headerY - b.headerY);
}

function findNameBands(words) {
  const nameWords = words
    .filter((word) => /^\p{L}[\p{L}.'-]*$/u.test(word.text))
    .sort((a, b) => a.cy - b.cy || a.x0 - b.x0);
  const bands = [];
  for (const word of nameWords) {
    let band = bands.find((item) => Math.abs(item.cy - word.cy) < Math.max(18, (word.y1 - word.y0) * 1.4));
    if (!band) {
      band = { words: [], cy: word.cy };
      bands.push(band);
    }
    band.words.push(word);
    band.cy = band.words.reduce((sum, item) => sum + item.cy, 0) / band.words.length;
  }
  // Um nome é um bloco de palavras vizinhas; texto distante é de outra coluna.
  const groups = bands.flatMap((band) => {
    const out = [];
    for (const word of band.words.sort((a, b) => a.x0 - b.x0)) {
      const last = out.at(-1)?.at(-1);
      const height = last ? Math.min(last.y1 - last.y0, word.y1 - word.y0) : 0;
      if (last && word.x0 - last.x1 <= height * 2.5) out.at(-1).push(word);
      else out.push([word]);
    }
    return out;
  });
  return groups.map((rowWords) => {
    return {
      name: rowWords.map((word) => word.text).join(' ').trim(),
      cy: rowWords.reduce((sum, word) => sum + word.cy, 0) / rowWords.length,
      y0: Math.min(...rowWords.map((word) => word.y0)),
      y1: Math.max(...rowWords.map((word) => word.y1)),
      x0: Math.min(...rowWords.map((word) => word.x0)),
      x1: Math.max(...rowWords.map((word) => word.x1))
    };
  });
}

function nameMatches(row, userName) {
  const name = clean(row.name);
  const target = clean(userName);
  return name === target || (target.length >= 3 && name.includes(target)) ||
    (name.length >= 3 && target.includes(name));
}

function headerForName(row, headers) {
  return headers
    .filter((header) => {
      const gap = header.cols.SUN.cx - row.x1;
      return header.headerY < row.cy - 25 && gap > 0 && gap < header.pitch * 1.6;
    })
    .sort((a, b) => b.headerY - a.headerY ||
      Math.abs(a.cols.SUN.cx - row.x1) - Math.abs(b.cols.SUN.cx - row.x1))[0] || null;
}

function sameGrid(a, b) {
  const shared = ORDER.filter((day) => a.cols[day] && b.cols[day]);
  return shared.length >= 5 && shared.every((day) =>
    Math.abs(a.cols[day].cx - b.cols[day].cx) < Math.min(a.pitch, b.pitch) * 0.55);
}

function cellRegions(row, header, tableRows, nextHeader) {
  const siblings = tableRows.filter((item) => item !== row).sort((a, b) => a.cy - b.cy);
  const above = siblings.filter((item) => item.cy < row.cy).at(-1);
  const below = siblings.find((item) => item.cy > row.cy);
  const top = above ? (above.cy + row.cy) / 2 : (header.headerY + row.cy) / 2;
  const bottom = below ? (below.cy + row.cy) / 2 : (row.cy + (nextHeader?.headerY || row.cy + 220)) / 2;
  return Object.fromEntries(ORDER.map((day, index) => {
    const cx = header.cols[day].cx;
    const left = index === 0 ? cx - header.pitch / 2 : (header.cols[ORDER[index - 1]].cx + cx) / 2;
    const right = index === ORDER.length - 1 ? cx + header.pitch / 2 : (cx + header.cols[ORDER[index + 1]].cx) / 2;
    const mx = (right - left) * 0.08;
    const my = (bottom - top) * 0.08;
    return [day, { x0: left + mx, x1: right - mx, y0: top + my, y1: bottom - my }];
  }));
}

function findDates(words, cols, pitch) {
  const dates = {};
  for (const day of ORDER) {
    const col = cols[day];
    const candidates = words
      .filter((word) => /^\d{1,2}$/.test(word.text) && word.cy < col.cy && col.cy - word.cy < 150)
      .filter((word) => Math.abs(word.cx - col.cx) < pitch * 0.45)
      .sort((a, b) => Math.abs(a.cx - col.cx) - Math.abs(b.cx - col.cx));
    if (candidates.length) dates[day] = Number.parseInt(candidates[0].text, 10);
  }
  return dates;
}

function previewForRow(words, row, cells) {
  return ORDER.map((day) => words
    .filter((word) => word.cx >= cells[day].x0 && word.cx <= cells[day].x1 &&
      word.cy >= cells[day].y0 && word.cy <= cells[day].y1)
    .sort((a, b) => a.x0 - b.x0)
    .map((word) => word.text).join('')).join(' · ');
}

export function parseSchedule(words, userName, selectedRow = null, fullName = '') {
  const names = findNameBands(words);
  const matchedNames = names.filter((row) => nameMatches(row, userName));
  if (!matchedNames.length) return { error: 'Couldn\'t find the name "' + userName + '" in the image.' };

  // O nome é localizado antes. Para cada ocorrência, procura o cabeçalho mais próximo acima.
  const headers = findHeaderRows(words);
  const candidates = [];
  for (const nameRow of matchedNames) {
    const header = headerForName(nameRow, headers);
    if (!header) continue;
    const nextHeader = headers
      .filter((item) => item.headerY > header.headerY + 40 && sameGrid(header, item))
      .sort((a, b) => a.headerY - b.headerY)[0];
    const tableRows = names.filter((row) =>
      row.cy > header.headerY + 25 && row.cy < (nextHeader?.headerY ?? Infinity) &&
      header.cols.SUN.cx > row.x1 && header.cols.SUN.cx - row.x1 < header.pitch * 1.6);
    const cells = cellRegions(nameRow, header, tableRows, nextHeader);
    const dates = findDates(words, header.cols, header.pitch);
    const candidate = {
      ...nameRow,
      cols: header.cols,
      headerY: header.headerY,
      pitch: header.pitch,
      dates,
      cellRegions: cells
    };
    candidate.preview = previewForRow(words, nameRow, cells);
    candidates.push(candidate);
  }

  if (!candidates.length) {
    const tokens = headerHits(words).map((word) => word.text).slice(0, 20);
    return {
      error: 'Couldn\'t find a header above the row for "' + userName + '".',
      debug: { wordCount: words.length, weekdayTokens: tokens,
        words: words.map((word) => ({ text: word.text, x0: word.x0, y0: word.y0, x1: word.x1, y1: word.y1 })) }
    };
  }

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
  const inRow = words.filter((word) => Math.abs(word.cy - row.cy) < rowHeight * 0.9 && word.x0 > row.x1);
  const days = ORDER.map((day) => {
    const col = row.cols[day];
    const text = inRow.filter((word) => Math.abs(word.cx - col.cx) < row.pitch * 0.48)
      .sort((a, b) => a.x0 - b.x0).map((word) => word.text).join('');
    const cell = normalizeCell(text);
    return {
      weekday: day,
      date: row.dates[day] || null,
      rawText: text,
      ...cell,
      // Dúvida sobre a data ou a coluna; continua valendo após reler a célula.
      layoutUncertain: !row.dates[day] || col.inferred,
      uncertain: cell.uncertain || !row.dates[day] || col.inferred
    };
  });

  return { days, rowName: row.name, cellRegions: row.cellRegions };
}
