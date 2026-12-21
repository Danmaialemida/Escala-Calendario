// Carrega o arquivo em um canvas, reduz se for gigante e melhora o contraste.
export async function preprocess(file) {
  const bitmap = await createImageBitmap(file);
  const MAX = 2600;
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);

  // Mantém uma cópia original para o OCR alternativo e uma cópia tratada.
  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = w;
  sourceCanvas.height = h;
  sourceCanvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(sourceCanvas, 0, 0);

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const gray = new Uint8ClampedArray(w * h);

  // escala de cinza
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    gray[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  }

  // Estica o contraste entre os percentis 2 e 98 sem destruir traços finos.
  const histogram = new Uint32Array(256);
  for (const value of gray) histogram[value]++;
  const percentile = (target) => {
    let total = 0;
    for (let value = 0; value < 256; value++) {
      total += histogram[value];
      if (total >= gray.length * target) return value;
    }
    return 255;
  };
  const low = percentile(0.02);
  const high = percentile(0.98);
  const span = Math.max(1, high - low);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const v = Math.max(0, Math.min(255, Math.round((gray[p] - low) * 255 / span)));
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  return { sourceCanvas, enhancedCanvas: canvas };
}
