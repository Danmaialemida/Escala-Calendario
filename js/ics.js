// Gera o arquivo ICS e dispara o download/abertura.
const pad = (n) => String(n).padStart(2, '0');

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function dateOnly(iso) {
  return iso.replace(/-/g, '');
}

function nextDay(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return dt.getUTCFullYear() + pad(dt.getUTCMonth() + 1) + pad(dt.getUTCDate());
}

function dateTime(iso, t) {
  return dateOnly(iso) + 'T' + pad(t.h) + pad(t.m) + '00';
}

function addDaysIso(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.getUTCFullYear() + '-' + pad(dt.getUTCMonth() + 1) + '-' + pad(dt.getUTCDate());
}

function stamp() {
  const n = new Date();
  return n.getUTCFullYear() + pad(n.getUTCMonth() + 1) + pad(n.getUTCDate()) +
    'T' + pad(n.getUTCHours()) + pad(n.getUTCMinutes()) + pad(n.getUTCSeconds()) + 'Z';
}

export function buildIcs(days, tz, userName) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Escala Calendario//PT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  for (const d of days) {
    if (!d.fullDate) continue;
    const uid = 'escala-' + dateOnly(d.fullDate) + '-' + userName.toLowerCase().replace(/\W/g, '') + '@escala-calendario';

    lines.push('BEGIN:VEVENT');
    lines.push('UID:' + uid);
    lines.push('DTSTAMP:' + stamp());

    if (d.type === 'work' && d.start && d.end) {
      lines.push('DTSTART;TZID=' + tz + ':' + dateTime(d.fullDate, d.start));
      const offset = d.endDayOffset ?? ((d.end.h * 60 + d.end.m) <= (d.start.h * 60 + d.start.m) ? 1 : 0);
      lines.push('DTEND;TZID=' + tz + ':' + dateTime(addDaysIso(d.fullDate, offset), d.end));
      lines.push('SUMMARY:' + esc('Trabalho'));
    } else {
      const label = d.type === 'vac' ? 'VAC' : 'OFF';
      lines.push('DTSTART;VALUE=DATE:' + dateOnly(d.fullDate));
      lines.push('DTEND;VALUE=DATE:' + nextDay(d.fullDate));
      lines.push('SUMMARY:' + esc(label));
      lines.push('TRANSP:TRANSPARENT');
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcs(text, filename) {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
