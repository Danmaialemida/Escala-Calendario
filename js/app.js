import { loadConfig, saveConfig } from './storage.js';
import { initCapture } from './capture.js';
import { preprocess } from './preprocess.js';
import { createOcrSession } from './ocr.js';
import { readNames, matchRows, readRow } from './table.js';
import { parseSchedule } from './parser.js';
import { mergeCellReading } from './normalize.js';
import { renderReview, readReview, renderSummary } from './review.js';
import { buildIcs, downloadIcs } from './ics.js';

const $ = (id) => document.getElementById(id);
let days = [];
let ocrWords = [];
let pendingCandidates = [];
let processedCanvas = null;
let ocrSession = null;
let onOcrProgress = null;

async function endSession() {
  const session = ocrSession;
  ocrSession = null;
  await session?.terminate();
}

function showFailure(err) {
  console.error(err);
  $('errorMessage').textContent = 'Erro ao ler a imagem: ' + (err?.message || 'falha desconhecida');
  $('debugWords').textContent = '';
  endSession().catch(() => {});
  show('error');
}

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
    processedCanvas = canvases.enhancedCanvas;
    ocrSession = await createOcrSession((p) => onOcrProgress?.(p));

    // Caminho principal: lê célula por célula, pelas linhas da tabela.
    const progress = (p) => { $('progress').value = p; };
    onOcrProgress = null;
    const rows = await readNames(processedCanvas, ocrSession, progress);
    const matches = matchRows(rows, name, cfg.fullName || '');
    if (matches.length) {
      const openRow = async (row) => {
        show('processing');
        $('progressText').textContent = 'Lendo os horários de ' + row.label;
        const parsed = await readRow(processedCanvas, ocrSession, row, rows, progress);
        await endSession();
        finishParsing(parsed, row.label);
      };
      if (matches.length === 1) {
        await openRow(matches[0]);
      } else {
        renderCandidates(matches.map((row) => ({ name: row.label, open: () => openRow(row) })));
        show('pick');
      }
      return;
    }

    // Alternativa: sem tabela ou nome reconhecível, lê a página inteira.
    onOcrProgress = progress;
    ocrWords = await ocrSession.read(canvases.enhancedCanvas, '11');

    let result = parseSchedule(ocrWords, name, null, cfg.fullName || '');
    if (result.error) {
      $('progressText').textContent = 'Tentando outra leitura da imagem';
      const alternateWords = await ocrSession.read(canvases.sourceCanvas, '6');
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
      $('errorMessage').textContent = result.error + details;
      $('debugWords').textContent = (debug?.words || ocrWords).map((w) => `${w.text} [${Math.round(w.x0)},${Math.round(w.y0)}–${Math.round(w.x1)},${Math.round(w.y1)}]`).join('\n') || 'Nenhuma palavra reconhecida.';
      const debugCanvas = $('debugCanvas'); debugCanvas.width = processedCanvas.width; debugCanvas.height = processedCanvas.height;
      debugCanvas.getContext('2d').drawImage(processedCanvas, 0, 0);
      await ocrSession.terminate(); ocrSession = null;
      show('error');
      return;
    }

    if (result.choose) {
      pendingCandidates = result.choose;
      renderCandidates(result.choose);
      show('pick');
      return;
    }
    const readDays = await readCells(result, ocrSession);
    await ocrSession.terminate(); ocrSession = null;
    finishParsing(readDays, result.rowName);
  } catch (err) {
    showFailure(err);
  }
}

async function readCells(result, session) {
  if (!result.cellRegions || !session) return result.days;
  const source = processedCanvas;
  return Promise.all(result.days.map(async (day) => {
    const r = result.cellRegions[day.weekday];
    const x0 = Math.max(0, Math.floor(r.x0)), y0 = Math.max(0, Math.floor(r.y0));
    const x1 = Math.min(source.width, Math.ceil(r.x1)), y1 = Math.min(source.height, Math.ceil(r.y1));
    const crop = document.createElement('canvas'); crop.width = Math.max(1, (x1 - x0) * 2); crop.height = Math.max(1, (y1 - y0) * 2);
    crop.getContext('2d').drawImage(source, x0, y0, x1 - x0, y1 - y0, 0, 0, crop.width, crop.height);
    const words = await session.read(crop, '7', '0123456789-:VACvac');
    const rawText = words.map((w) => w.text).join('').trim();
    const image = source.getContext('2d').getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data;
    let dark = 0; for (let i = 0; i < image.length; i += 4) if (image[i] < 45) dark++;
    const isDark = dark / (image.length / 4) > 0.10;
    return mergeCellReading(day, rawText, isDark);
  }));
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
      if (candidate.open) {
        candidate.open().catch(showFailure);
        return;
      }
      const result = parseSchedule(ocrWords, $('userName').value.trim(), candidate);
      if (result.error || !result.days) {
        alert(result.error || 'Não consegui ler essa linha.');
        return;
      }
      const cfg = loadConfig();
      saveConfig({ ...cfg, fullName: candidate.name });
      readCells(result, ocrSession).then((parsed) => {
        ocrSession?.terminate(); ocrSession = null;
        finishParsing(parsed, candidate.name);
      }).catch((err) => alert('Falha ao ler as células: ' + err.message));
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

  $('btnPickBack').addEventListener('click', () => { endSession().catch(() => {}); show('home'); });
  $('btnErrorBack').addEventListener('click', () => show('home'));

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
