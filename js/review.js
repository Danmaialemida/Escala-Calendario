// Monta a tela de validação e a tela de confirmação.
import { fmt, parseHHMM } from './normalize.js';

const LABELS = {
  SUN: 'Sunday', MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday',
  THUR: 'Thursday', FRI: 'Friday', SAT: 'Saturday'
};

export function renderReview(days, container) {
  container.innerHTML = '';
  days.forEach((d, i) => {
    const card = document.createElement('div');
    card.className = 'card' + (d.uncertain ? ' uncertain' : '');
    card.dataset.index = i;

    const title = document.createElement('h3');
    title.textContent = LABELS[d.weekday] + (d.date ? ' · day ' + d.date : '');
    card.appendChild(title);

    if (!d.date) {
      const dl = document.createElement('input');
      dl.type = 'date';
      dl.className = 'f-date';
      dl.value = d.fullDate || '';
      card.appendChild(dl);
      if (i === 0) {
        const tip = document.createElement('p');
        tip.className = 'muted';
        tip.textContent = 'Enter the date of this Sunday; the other days fill in automatically.';
        card.appendChild(tip);
        dl.addEventListener('change', () => {
          if (!dl.value) return;
          const [y, m, day] = dl.value.split('-').map(Number);
          container.querySelectorAll('.card').forEach((other, k) => {
            const input = other.querySelector('.f-date');
            if (input && k > 0) input.value = new Date(Date.UTC(y, m - 1, day + k)).toISOString().slice(0, 10);
          });
        });
      }
    }

    const sel = document.createElement('select');
    sel.className = 'f-type';
    [['work', 'Work'], ['off', 'OFF (day off)'], ['vac', 'VAC (vacation)']].forEach(([v, t]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t;
      if (d.type === v) o.selected = true;
      sel.appendChild(o);
    });
    card.appendChild(sel);

    const times = document.createElement('div');
    times.className = 'times';
    const s = document.createElement('input');
    s.type = 'time';
    s.className = 'f-start';
    s.value = fmt(d.start);
    const e = document.createElement('input');
    e.type = 'time';
    e.className = 'f-end';
    e.value = fmt(d.end);
    times.appendChild(s);
    times.appendChild(e);
    card.appendChild(times);

    if (d.image) {
      const photo = document.createElement('img');
      photo.className = 'cell-photo';
      photo.src = d.image;
      photo.alt = 'Photo crop';
      card.appendChild(photo);
    }

    if (d.rawText) {
      const hint = document.createElement('p');
      hint.className = 'muted';
      hint.textContent = 'Read from image: ' + d.rawText;
      card.appendChild(hint);
    }

    const toggle = () => { times.style.display = sel.value === 'work' ? 'flex' : 'none'; };
    sel.addEventListener('change', toggle);
    toggle();

    container.appendChild(card);
  });
}

// Lê os valores editados de volta dos cartões.
export function readReview(days, container) {
  const cards = container.querySelectorAll('.card');
  return days.map((d, i) => {
    const card = cards[i];
    const type = card.querySelector('.f-type').value;
    const start = parseHHMM(card.querySelector('.f-start').value);
    const end = parseHHMM(card.querySelector('.f-end').value);
    const dateInput = card.querySelector('.f-date');
    return {
      ...d,
      type,
      start: type === 'work' ? start : null,
      end: type === 'work' ? end : null,
      endDayOffset: type === 'work' && start && end &&
        (end.h * 60 + end.m) <= (start.h * 60 + start.m) ? 1 : 0,
      fullDate: dateInput ? dateInput.value : d.fullDate
    };
  });
}

export function renderSummary(days, ul) {
  ul.innerHTML = '';
  days.forEach((d) => {
    const li = document.createElement('li');
    const when = d.fullDate || '';
    let what;
    if (d.type === 'off') what = 'OFF';
    else if (d.type === 'vac') what = 'VAC';
    else what = fmt(d.start) + ' to ' + fmt(d.end);
    li.textContent = LABELS[d.weekday] + ' ' + when + ': ' + what;
    ul.appendChild(li);
  });
}
