// Acha as células da tabela pelas linhas impressas, sem depender do OCR.

// 1 = tinta. Compara cada ponto com a média ao redor, para tolerar sombra.
export function inkMask(gray, w, h, radius, ratio) {
  const sums = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let line = 0;
    for (let x = 0; x < w; x++) {
      line += gray[y * w + x];
      sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1] + line;
    }
  }
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius), y1 = Math.min(h, y + radius + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius), x1 = Math.min(w, x + radius + 1);
      const sum = sums[y1 * (w + 1) + x1] - sums[y0 * (w + 1) + x1] -
        sums[y1 * (w + 1) + x0] + sums[y0 * (w + 1) + x0];
      if (gray[y * w + x] * (x1 - x0) * (y1 - y0) < sum * ratio) mask[y * w + x] = 1;
    }
  }
  return mask;
}

// Regiões conectadas com o valor pedido (vizinhança de 4 ou 8).
export function components(mask, w, h, value, diagonal = false) {
  const labels = new Int32Array(w * h);
  const stack = new Int32Array(w * h);
  const list = [];
  for (let start = 0; start < mask.length; start++) {
    if (mask[start] !== value || labels[start]) continue;
    const id = list.length + 1;
    const c = { id, x0: w, y0: h, x1: 0, y1: 0, area: 0 };
    let top = 0;
    stack[top++] = start;
    labels[start] = id;
    while (top) {
      const p = stack[--top];
      const x = p % w, y = (p - x) / w;
      c.area++;
      if (x < c.x0) c.x0 = x;
      if (x >= c.x1) c.x1 = x + 1;
      if (y < c.y0) c.y0 = y;
      if (y >= c.y1) c.y1 = y + 1;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if ((!dx && !dy) || (!diagonal && dx && dy)) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (mask[q] === value && !labels[q]) { labels[q] = id; stack[top++] = q; }
        }
      }
    }
    list.push(c);
  }
  return { labels, list };
}

export function grayOf(canvas) {
  const { width: w, height: h } = canvas;
  const d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const gray = new Uint8ClampedArray(w * h);
  for (let p = 0; p < gray.length; p++) gray[p] = 0.299 * d[p * 4] + 0.587 * d[p * 4 + 1] + 0.114 * d[p * 4 + 2];
  return gray;
}

export function findCells(canvas) {
  const { width: w, height: h } = canvas;
  const mask = inkMask(grayOf(canvas), w, h, Math.round(Math.max(w, h) / 100), 0.82);
  // Cada célula é uma área de papel cercada pelas linhas da tabela.
  return components(mask, w, h, 0).list.filter((c) => {
    const cw = c.x1 - c.x0, ch = c.y1 - c.y0;
    return cw > w * 0.03 && cw < w * 0.35 && ch > h * 0.01 && ch < h * 0.2 && c.area > cw * ch * 0.45;
  });
}

const width = (c) => c.x1 - c.x0;
const height = (c) => c.y1 - c.y0;

function nextCell(cell, cells) {
  const tolerance = Math.max(10, height(cell) * 0.3);
  return cells.find((c) => {
    if (c === cell || Math.abs(c.x0 - cell.x1) > tolerance || c.x1 <= cell.x1) return false;
    const overlap = Math.min(c.y1, cell.y1) - Math.max(c.y0, cell.y0);
    return overlap > Math.min(height(c), height(cell)) * 0.6 && overlap > height(cell) * 0.5;
  });
}

// Uma linha da escala tem 8 células: nome e sete dias.
export function findRows(cells) {
  const starts = cells.filter((cell) => !cells.some((c) => nextCell(c, cells) === cell));
  const full = [];
  const partial = [];
  for (const start of starts) {
    const chain = [start];
    while (chain.length < 10) {
      const next = nextCell(chain.at(-1), cells);
      if (!next) break;
      chain.push(next);
    }
    if (chain.length === 8) full.push({ name: chain[0], cells: chain.slice(1) });
    else partial.push(start);
  }
  // Rabisco pode partir uma célula: usa as colunas da linha completa mais próxima.
  const repaired = [];
  for (const start of partial) {
    const model = full
      .filter((row) => Math.abs(row.name.x0 - start.x0) < width(row.name) * 0.12 &&
        Math.abs(width(row.name) - width(start)) < width(row.name) * 0.12)
      .sort((a, b) => Math.abs(a.name.y0 - start.y0) - Math.abs(b.name.y0 - start.y0))[0];
    if (!model || Math.abs(model.name.y0 - start.y0) > height(start) * 4) continue;
    const dy = start.y0 - model.name.y0;
    repaired.push({
      name: start,
      cells: model.cells.map((c) => ({ x0: c.x0, x1: c.x1, y0: c.y0 + dy, y1: c.y0 + dy + height(start) }))
    });
  }
  return [...full, ...repaired].sort((a, b) => a.name.y0 - b.name.y0);
}

// Apaga restos das linhas da tabela: finos, longos e retos, colados na borda.
// A curva de um dígito é curta e fica.
function eraseBorders(mask, w, h) {
  const reach = Math.max(4, Math.round(h * 0.09));
  const thin = Math.max(3, Math.round(h * 0.06));
  const side = (length, depth, at) => {
    const runs = [];
    for (let i = 0; i < length; i++) {
      let from = 0;
      while (from < reach && !mask[at(i, from)]) from++;
      let to = from;
      while (to < depth && mask[at(i, to)]) to++;
      runs.push(from < reach && to - from <= thin ? { from, to } : null);
    }
    let start = 0;
    for (let i = 1; i <= length; i++) {
      const linked = i < length && runs[i] && runs[i - 1] && Math.abs(runs[i].from - runs[i - 1].from) <= 1;
      if (linked) continue;
      const long = i - start >= h * 0.35;
      for (let k = start; k < i; k++) {
        // Um fiapo de até 2 pontos encostado na borda também é resto de linha.
        if (runs[k] && (long || runs[k].to <= 2)) for (let d = runs[k].from; d < runs[k].to; d++) mask[at(k, d)] = 0;
      }
      start = i;
    }
  };
  side(w, h, (x, d) => d * w + x);
  side(w, h, (x, d) => (h - 1 - d) * w + x);
  side(h, w, (y, d) => y * w + d);
  side(h, w, (y, d) => y * w + w - 1 - d);
}

// Maior reta quase horizontal, para achar traço escrito por cima de rasura.
function longestStroke(mask, w, h) {
  let best = 0;
  for (let slope = -0.12; slope <= 0.121; slope += 0.02) {
    for (let y = Math.round(h * 0.2); y < h * 0.8; y++) {
      let run = 0, gap = 0;
      for (let x = 0; x < w; x++) {
        const at = Math.round(y + (x - w / 2) * slope);
        const ink = at > 0 && at < h - 1 && (mask[at * w + x] || mask[(at - 1) * w + x] || mask[(at + 1) * w + x]);
        if (ink) { run += gap + 1; gap = 0; if (run > best) best = run; }
        else if (++gap > 2) { run = 0; gap = 0; }
      }
    }
  }
  return best;
}

// Limpa uma célula: tira o fundo e marcas apagadas e diz se é traço, vazia ou texto.
export function cleanCell(source, region) {
  const x0 = Math.max(0, Math.round(region.x0)), y0 = Math.max(0, Math.round(region.y0));
  const w = Math.min(source.width, Math.round(region.x1)) - x0;
  const h = Math.min(source.height, Math.round(region.y1)) - y0;
  if (w < 10 || h < 10) return { kind: 'empty' };
  const crop = document.createElement('canvas');
  crop.width = w;
  crop.height = h;
  crop.getContext('2d').drawImage(source, x0, y0, w, h, 0, 0, w, h);
  const gray = grayOf(crop);
  const sorted = Uint8ClampedArray.from(gray).sort();
  const paper = sorted[Math.floor(sorted.length * 0.6)];
  const darkest = sorted[Math.floor(sorted.length * 0.01)];
  const contrast = paper - darkest;
  if (contrast < 45) return { kind: 'empty' };

  // Marca apagada é mais clara que o traço válido.
  const local = inkMask(gray, w, h, Math.round(h / 3), 0.88);
  const limit = paper - contrast * 0.42;
  const mask = local.map((v, p) => (v && gray[p] < limit ? 1 : 0));
  eraseBorders(mask, w, h);
  const { labels, list } = components(mask, w, h, 1, true);
  const kept = list.filter((c) => c.area >= h * 0.25 &&
    // restos das linhas da tabela, colados na borda
    !((c.x0 <= 2 || c.x1 >= w - 2) && width(c) < h * 0.09) &&
    !((c.y0 <= 2 || c.y1 >= h - 2) && height(c) < h * 0.09));
  if (!kept.length) return { kind: 'empty' };

  const box = {
    x0: Math.min(...kept.map((c) => c.x0)), x1: Math.max(...kept.map((c) => c.x1)),
    y0: Math.min(...kept.map((c) => c.y0)), y1: Math.max(...kept.map((c) => c.y1))
  };
  const total = kept.reduce((sum, c) => sum + c.area, 0);
  const dash = kept.filter((c) => width(c) > w * 0.28 && height(c) < h * 0.3 && width(c) > height(c) * 3);
  const dashArea = dash.reduce((sum, c) => sum + c.area, 0);
  if (dashArea > total * 0.6) return { kind: 'dash', clear: dashArea > total * 0.85 };

  if (longestStroke(mask, w, h) > w * 0.5) return { kind: 'dash', clear: false };

  const keep = new Set(kept.map((c) => c.id));
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  const tight = document.createElement('canvas');
  tight.width = bw;
  tight.height = bh;
  const ctx = tight.getContext('2d');
  const image = ctx.createImageData(bw, bh);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const v = keep.has(labels[(y + box.y0) * w + x + box.x0]) ? 0 : 255;
      const i = (y * bw + x) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  // Traço entre início e fim: baixo, no meio da altura e com texto dos dois lados.
  const hyphen = kept.filter((c) => {
    const mid = ((c.y0 + c.y1) / 2 - box.y0) / bh;
    return height(c) < bh * 0.3 && width(c) > height(c) * 1.1 && width(c) > bh * 0.12 &&
      mid > 0.25 && mid < 0.8 && c.x0 > box.x0 + bh * 0.1 && c.x1 < box.x1 - bh * 0.1;
  }).sort((a, b) => width(b) - width(a))[0];
  const part = (from, to) => {
    const out = document.createElement('canvas');
    out.width = to - from;
    out.height = bh;
    out.getContext('2d').drawImage(tight, from, 0, out.width, bh, 0, 0, out.width, bh);
    return out;
  };
  const parts = hyphen ? [part(0, hyphen.x0 - box.x0), part(hyphen.x1 - box.x0, bw)] : null;
  return { kind: 'text', canvas: tight, parts };
}

// Amplia para uma altura fixa, com margem branca, como o Tesseract prefere.
export function padded(canvas, target = 48, pad = 20) {
  const scale = target / canvas.height;
  const out = document.createElement('canvas');
  out.width = Math.round(canvas.width * scale) + pad * 2;
  out.height = target + pad * 2;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, pad, pad, canvas.width * scale, target);
  return out;
}
