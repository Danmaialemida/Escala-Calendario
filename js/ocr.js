// Roda o Tesseract.js no navegador e devolve palavras com posição.
const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (window.Tesseract) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Falha ao carregar o OCR'));
    document.head.appendChild(s);
  });
}

export async function runOcr(canvas, onProgress) {
  await loadScript(TESSERACT_URL);

  const result = await window.Tesseract.recognize(canvas, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    }
  });

  // cada palavra: texto, confiança e caixa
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
  return words;
}
