// Carrega o arquivo em um canvas, reduz se for gigante e melhora o contraste.
export async function preprocess(file) {
  const bitmap = await createImageBitmap(file);
  const MAX = 3400;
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

  // limiar simples pela média local aproximada (média global como ponto de partida)
  let sum = 0;
  for (let p = 0; p < gray.length; p++) sum += gray[p];
  const mean = sum / gray.length;
  const threshold = mean * 0.85;

  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const v = gray[p] > threshold ? 255 : 0;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  return { sourceCanvas, enhancedCanvas: canvas };
}

