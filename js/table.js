// Lê a escala célula por célula, a partir das linhas impressas da tabela.
import { findCells, findRows, cleanCell, padded } from './grid.js';
import { normalizeCell } from './normalize.js';
import { decodeShift, distance } from './shifts.js';

const ORDER = ['SUN', 'MON', 'TUE', 'WED', 'THUR', 'FRI', 'SAT'];
const DIGITS = '0123456789-';
const letters = (s) => String(s || '').toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
const joined = (words, glue = '') => words.map((w) => w.text).join(glue).trim();

function sameName(read, wanted) {
  const a = letters(read), b = letters(wanted);
  if (!a || !b) return false;
  if (a === b || (b.length >= 3 && a.includes(b)) || (a.length >= 3 && b.includes(a))) return true;
  return b.length >= 5 && distance(a, b) <= 1;
}

// Devolve as linhas com o nome lido. Lista vazia: não achou tabela.
export async function readNames(canvas, session, onProgress) {
  const rows = findRows(findCells(canvas));
  const read = [];
  for (const [i, row] of rows.entries()) {
    onProgress?.(Math.round((i / rows.length) * 60));
    const cell = cleanCell(canvas, row.name);
    if (!cell.canvas) continue;
    const label = joined(await session.read(padded(cell.canvas), '7'), ' ')
      .replace(/^[^\p{L}]+|[^\p{L}.]+$/gu, '');
    if (label) read.push({ ...row, label });
  }
  return read;
}

export function matchRows(rows, userName, fullName = '') {
  const people = rows.filter((row) => letters(row.label) !== 'NAME');
  const found = people.filter((row) => sameName(row.label, userName));
  const wanted = letters(fullName);
  const exact = wanted ? found.filter((row) => letters(row.label) === wanted) : [];
  if (exact.length === 1) return exact;
  const typed = /\s/.test(userName.trim()) ? found.filter((row) => letters(row.label) === letters(userName)) : [];
  return typed.length === 1 ? typed : found;
}

function headerOf(row, rows) {
  return rows
    .filter((r) => distance(letters(r.label), 'NAME') <= 1 && r.name.y0 < row.name.y0 &&
      Math.abs(r.cells[0].x0 - row.cells[0].x0) < (row.cells[0].x1 - row.cells[0].x0) * 0.4)
    .sort((a, b) => b.name.y0 - a.name.y0)[0] || null;
}

async function headerIsValid(canvas, session, header) {
  let hits = 0;
  for (const [i, region] of header.cells.entries()) {
    const cell = cleanCell(canvas, region);
    if (!cell.canvas) continue;
    const text = letters(joined(await session.read(padded(cell.canvas), '7')));
    if (distance(text, ORDER[i]) <= 1) hits++;
  }
  return hits >= 4;
}

async function readShift(session, cell) {
  const readings = [];
  for (const [mode, size] of [['7', 36], ['7', 48], ['7', 60], ['6', 42]]) {
    readings.push(joined(await session.read(padded(cell.canvas, size), mode, DIGITS)));
  }
  if (cell.parts) {
    for (const [mode, size] of [['7', 36], ['7', 48], ['8', 42]]) {
      const start = joined(await session.read(padded(cell.parts[0], size), mode, DIGITS));
      const end = joined(await session.read(padded(cell.parts[1], size), mode, DIGITS));
      readings.push(start + '-' + end);
    }
  }
  return decodeShift(readings);
}

function snapshot(canvas, r) {
  const out = document.createElement('canvas');
  out.width = Math.round(r.x1 - r.x0);
  out.height = Math.round(r.y1 - r.y0);
  out.getContext('2d').drawImage(canvas, r.x0, r.y0, out.width, out.height, 0, 0, out.width, out.height);
  return out.toDataURL('image/jpeg', 0.8);
}

export async function readRow(canvas, session, row, rows, onProgress) {
  const header = headerOf(row, rows);
  const layoutOk = header ? await headerIsValid(canvas, session, header) : false;
  const days = [];
  for (const [i, weekday] of ORDER.entries()) {
    onProgress?.(70 + Math.round((i / 7) * 30));
    const cell = cleanCell(canvas, row.cells[i]);
    let result;
    let rawText = '';
    if (cell.kind === 'dash') {
      result = { ...normalizeCell('-'), uncertain: !cell.clear };
    } else if (cell.kind === 'empty') {
      result = { ...normalizeCell(''), uncertain: true };
    } else {
      const free = letters(joined(await session.read(padded(cell.canvas), '7')));
      if (/VAC|^V?AC$|^VA/.test(free)) {
        rawText = 'VAC';
        result = { ...normalizeCell('VAC'), uncertain: free !== 'VAC' };
      } else {
        const shift = await readShift(session, cell);
        rawText = shift.text;
        result = shift.text
          ? { ...normalizeCell(shift.text), uncertain: !shift.certain }
          : { type: 'work', start: null, end: null, uncertain: true };
      }
    }
    days.push({
      weekday,
      ...result,
      rawText,
      // Os números à mão do cabeçalho não são lidos com segurança: o usuário informa o domingo.
      date: null,
      uncertain: result.uncertain || !layoutOk,
      image: snapshot(canvas, row.cells[i])
    });
  }
  return days;
}
