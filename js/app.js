import { loadConfig, saveConfig } from './storage.js';
import { initCapture } from './capture.js';
import { preprocess } from './preprocess.js';
import { runOcr } from './ocr.js';
import { parseSchedule } from './parser.js';
import { renderReview, readReview, renderSummary } from './review.js';
import { buildIcs, downloadIcs } from './ics.js';

const $ = (id) => document.getElementById(id);
let days = [];
let ocrWords = [];
let pendingCandidates = [];

function show(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $('screen-' + name).classList.add('active');
  window.scrollTo(0, 0);
}

function pad(n) { return String(n).padStart(2, '0'); }

// Resolve a data completa (AAAA-MM-DD) de cada dia.
function resolveDates(list, firstDate) {
  if (firstDate) {
    const [y, m, d] = firstDate.split('-').map(Number);
    return list.map((item, i) => {
      const dt = new Date(Date.UTC(y, m - 1, d + i));
      return { ...item, fullDate: dt.getUTCFullYear() + '-' + pad(dt.getUTCMonth() + 1) + '-' + pad(dt.getUTCDate()) };
    });
  }

  // sem data inicial: usa o mês atual e trata virada de mês pelos números lidos
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1;
  let prev = null;
  return list.map((item) => {
    if (!item.date) return { ...item, fullDate: '' };
    if (prev !== null && item.date < prev) {
      month += 1;
      if (month > 12) { month = 1; year += 1; }
    }
    prev = item.date;
    return { ...item, fullDate: year + '-' + pad(month) + '-' + pad(item.date) };
  });
}

async function handleImage(file) {
  const cfg = loadConfig();
  const name = $('userName').value.trim();
  if (!name) {
    alert('Digite o seu nome como aparece na escala.');
    return;
  }

  saveConfig({
    ...cfg,
    userName: name,
    timezone: $('timezone').value.trim() || 'America/Regina'
  });

  show('processing');
  $('progress').value = 0;
  $('progressText').textContent = 'Preparando a imagem';

  try {
    const canvases = await preprocess(file);
    $('progressText').textContent = 'Lendo o texto';
    ocrWords = await runOcr(canvases.sourceCanvas, (p) => { $('progress').value = p; }, '11');

    let result = parseSchedule(ocrWords, name, null, cfg.fullName || '');
    if (result.error) {
      $('progressText').textContent = 'Tentando outra leitura da imagem';
      const alternateWords = await runOcr(canvases.enhancedCanvas, (p) => { $('progress').value = p; }, '6');
      const alternateResult = parseSchedule(alternateWords, name, null, cfg.fullName || '');
      const initialScore = (result.debug?.weekdayTokens.length || 0) * 100 + (result.debug?.wordCount || 0);
      const alternateScore = (alternateResult.debug?.weekdayTokens.length || 0) * 100 + (alternateResult.debug?.wordCount || 0);
      if (!alternateResult.error || alternateScore >= initialScore) {
        ocrWords = alternateWords;
        result = alternateResult;
      }
    }
    if (result.error) {
      const debug = result.debug;
      const details = debug
        ? '\n\nDiagnóstico: o OCR leu ' + debug.wordCount + ' palavras; rótulos de dias reconhecidos: ' +
          (debug.weekdayTokens.join(', ') || 'nenhum') + '.'
        : '';
      alert(result.error + ' Tente outra foto, mais reta e com boa luz.' + details);
      show('home');
      return;
    }

    if (result.choose) {
      pendingCandidates = result.choose;
      renderCandidates(result.choose);
      show('pick');
      return;
    }
    finishParsing(result.days, result.rowName);
  } catch (err) {
    console.error(err);
    alert('Erro ao ler a imagem. Tente novamente.');
    show('home');
  }
}

function finishParsing(parsedDays, fullName) {
  days = resolveDates(parsedDays, $('firstDate').value);
  renderReview(days, $('cards'));
  const cfg = loadConfig();
  saveConfig({ ...cfg, fullName: fullName || cfg.fullName || '' });
  $('btnClearName').hidden = !($('userName').value.trim() || cfg.fullName);
  show('review');
}

function renderCandidates(candidates) {
  const container = $('candidates');
  container.replaceChildren();
  candidates.forEach((candidate) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'candidate-button';
    const title = document.createElement('strong');
    title.textContent = candidate.name;
    button.appendChild(title);
    if (candidate.preview) {
      const detail = document.createElement('span');
      detail.className = 'muted candidate-preview';
      detail.textContent = candidate.preview;
      button.appendChild(detail);
    }
    button.addEventListener('click', () => {
      const result = parseSchedule(ocrWords, $('userName').value.trim(), candidate);
      if (result.error || !result.days) {
        alert(result.error || 'Não consegui ler essa linha.');
        return;
      }
      const cfg = loadConfig();
      saveConfig({ ...cfg, fullName: candidate.name });
      finishParsing(result.days, candidate.name);
    });
    container.appendChild(button);
  });
}

function init() {
  const cfg = loadConfig();
  $('userName').value = cfg.userName || '';
  $('timezone').value = cfg.timezone || 'America/Regina';
  $('btnClearName').hidden = !($('userName').value || cfg.fullName);

  initCapture(handleImage);

  $('btnClearName').addEventListener('click', () => {
    const current = loadConfig();
    delete current.userName;
    delete current.fullName;
    saveConfig(current);
    $('userName').value = '';
    $('btnClearName').hidden = true;
  });

  $('btnPickBack').addEventListener('click', () => show('home'));

  $('btnBackHome').addEventListener('click', () => show('home'));

  $('btnToConfirm').addEventListener('click', () => {
    days = readReview(days, $('cards'));
    const missing = days.some((d) => !d.fullDate);
    if (missing) {
      alert('Preencha a data de todos os dias antes de continuar.');
      return;
    }
    const bad = days.some((d) => d.type === 'work' && (!d.start || !d.end));
    if (bad) {
      alert('Há dias de trabalho sem horário de início ou fim.');
      return;
    }
    renderSummary(days, $('summary'));
    show('confirm');
  });

  $('btnBackReview').addEventListener('click', () => show('review'));

  $('btnApprove').addEventListener('click', () => {
    const cfg2 = loadConfig();
    const ics = buildIcs(days, cfg2.timezone || 'America/Regina', cfg2.userName || 'user');
    downloadIcs(ics, 'escala.ics');
    show('done');
  });

  $('btnNew').addEventListener('click', () => show('home'));

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

init();

