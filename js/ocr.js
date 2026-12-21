// Roda o Tesseract.js no navegador e devolve palavras com posição.
const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (window.Tesseract) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Failed to load the OCR. Check your internet connection.'));
    document.head.appendChild(s);
  });
}

function parseTsv(tsv) {
  const words = [];
  const lines = (tsv || '').split(/\r?\n/);
  for (const line of lines.slice(1)) {
    const cells = line.split('\t');
    if (Number(cells[0]) !== 5 || !cells[11]?.trim()) continue;
    const x0 = Number(cells[6]);
    const y0 = Number(cells[7]);
    const x1 = x0 + Number(cells[8]);
    const y1 = y0 + Number(cells[9]);
    words.push({
      text: cells.slice(11).join('\t').trim(),
      conf: Number(cells[10]),
      x0, y0, x1, y1,
      cx: (x0 + x1) / 2,
      cy: (y0 + y1) / 2
    });
  }
  return words;
}

export async function createOcrSession(onProgress) {
  await loadScript(TESSERACT_URL);

  const worker = await window.Tesseract.createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) onProgress(Math.round(m.progress * 100));
    }
  });

  return {
    async read(canvas, pageSegMode = '11', whitelist = '') {
    await worker.setParameters({
      tessedit_pageseg_mode: String(pageSegMode),
      preserve_interword_spaces: '1',
      tessedit_char_whitelist: whitelist
    });

    // TSV conserva uma caixa por palavra de forma explícita.
    const result = await worker.recognize(canvas, {}, { tsv: true });
    const words = [];
    for (const w of result.data.words || []) {
      const text = (w.text || '').trim();
      if (!text) continue;
      words.push({
        text,
        conf: w.confidence,
        x0: w.bbox.x0,
        y0: w.bbox.y0,
        x1: w.bbox.x1,
        y1: w.bbox.y1,
        cx: (w.bbox.x0 + w.bbox.x1) / 2,
        cy: (w.bbox.y0 + w.bbox.y1) / 2
      });
    }
    return words.length ? words : parseTsv(result.data.tsv);
    },
    terminate: () => worker.terminate()
  };
}

export async function runOcr(canvas, onProgress, pageSegMode = '11') {
  const session = await createOcrSession(onProgress);
  try { return await session.read(canvas, pageSegMode); }
  finally { await session.terminate(); }
}
