// Converte o texto de uma célula em um turno estruturado.
// Retorna { type: 'work'|'off'|'vac', start, end, uncertain }

const DASHES = /^[\-\u2013\u2014_~=.\u2022\s]+$/;

function fixDigits(s) {
  // erros comuns do OCR em letra de mão
  return s
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8');
}

function parseTime(raw) {
  const s = raw.replace(':', '').replace('.', '');
  if (!/^\d{1,4}$/.test(s)) return null;
  let h;
  let m = 0;
  if (s.length <= 2) {
    h = parseInt(s, 10);
  } else {
    h = parseInt(s.slice(0, s.length - 2), 10);
    m = parseInt(s.slice(-2), 10);
  }
  if (h < 0 || h > 24 || m < 0 || m > 59) return null;
  return { h, m };
}

function to24(start, end) {
  // regra: turnos de 1 a 11 como fim são da tarde
  let sh = start.h;
  let eh = end.h;
  // Inícios entre 1 e 5 representam turnos da tarde nesta escala.
  if (sh >= 1 && sh <= 5) sh += 12;
  if (eh <= sh) eh += 12;
  const endDayOffset = Math.floor(eh / 24);
  eh %= 24;
  return {
    start: { h: sh, m: start.m },
    end: { h: eh, m: end.m },
    endDayOffset
  };
}

export function normalizeCell(text) {
  const t = (text || '').trim();

  if (!t || DASHES.test(t)) {
    return { type: 'off', start: null, end: null, uncertain: !t };
  }

  if (/^v\s*a\s*c/i.test(t) || /vac/i.test(t)) {
    return { type: 'vac', start: null, end: null, uncertain: false };
  }

  const cleaned = fixDigits(t).replace(/\s+/g, '');
  const m = cleaned.match(/^(\d{1,4})[\-\u2013\u2014~_]+(\d{1,4})$/);
  if (!m) {
    return { type: 'work', start: null, end: null, uncertain: true, raw: t };
  }

  const a = parseTime(m[1]);
  const b = parseTime(m[2]);
  if (!a || !b) {
    return { type: 'work', start: null, end: null, uncertain: true, raw: t };
  }

  const full = to24(a, b);
  return { type: 'work', start: full.start, end: full.end, endDayOffset: full.endDayOffset, uncertain: false, raw: t };
}

// Junta a leitura da célula recortada com a da página inteira (day).
// Na dúvida marca incerto: um turno nunca pode virar folga sem aviso.
export function mergeCellReading(day, cellText, isDark = false) {
  const text = (cellText || '').trim();
  const doubt = Boolean(day.layoutUncertain) || isDark;
  // Recorte vazio: usa a leitura da página, mas pede conferência.
  if (!text) return { ...day, uncertain: true };

  const cell = normalizeCell(text);
  const conflict = Boolean(day.rawText) && day.type !== cell.type;
  return { ...day, ...cell, rawText: text, uncertain: cell.uncertain || doubt || conflict };
}

// Turno da noite: inícios lidos de manhã (1 a 11) passam para a noite, com o fim junto.
// Inícios ao meio-dia ou à tarde não mudam.
export function applyPeriod(day, period) {
  if (period !== 'night' || day.type !== 'work' || !day.start || !day.end || day.start.h >= 12) return day;
  const end = day.end.h + 24 * (day.endDayOffset || 0) + 12;
  return {
    ...day,
    start: { h: day.start.h + 12, m: day.start.m },
    end: { h: end % 24, m: day.end.m },
    endDayOffset: Math.floor(end / 24)
  };
}

export function fmt(t) {
  if (!t) return '';
  const hh = String(t.h).padStart(2, '0');
  const mm = String(t.m).padStart(2, '0');
  return hh + ':' + mm;
}

export function parseHHMM(str) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(str || '');
  if (!m) return null;
  return { h: parseInt(m[1], 10), m: parseInt(m[2], 10) };
}
