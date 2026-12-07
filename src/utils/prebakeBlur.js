/**
 * Cross-browser, zero-GPU-shader heavy frosted-glass pre-baker (1 : 1.14 portrait card ratio).
 * Works identically on Safari, Chrome, Samsung Internet, and budget Android phones.
 *
 * Pipeline:
 * 1. Draw the 1:1 square cover art into the top 28x28 of a 28x32 offscreen canvas.
 * 2. Seamlessly mirror-extend the bottom 4 rows into rows 28..31 (the extra 14% card height).
 * 3. Run 2 passes of a 3x3 Gaussian kernel across the full 28x32 buffer so the cover art
 *    and its bottom extension fuse into one continuous, seamless blurred texture (<0.1ms CPU).
 * 4. Smoothly upscale to 192x219 PNG with high-quality smoothing -> silky, block-free frost.
 */

const blurCache = new Map();
const pendingCache = new Map();

function applyFrostedKernel(data, w, h) {
  const src = new Uint8ClampedArray(data);
  for (let y = 0; y < h; y++) {
    const ym = y > 0 ? y - 1 : 0;
    const yp = y < h - 1 ? y + 1 : h - 1;
    for (let x = 0; x < w; x++) {
      const xm = x > 0 ? x - 1 : 0;
      const xp = x < w - 1 ? x + 1 : w - 1;

      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const val =
          src[(ym * w + xm) * 4 + c] * 1 +
          src[(ym * w + x) * 4 + c] * 2 +
          src[(ym * w + xp) * 4 + c] * 1 +
          src[(y * w + xm) * 4 + c] * 2 +
          src[(y * w + x) * 4 + c] * 4 +
          src[(y * w + xp) * 4 + c] * 2 +
          src[(yp * w + xm) * 4 + c] * 1 +
          src[(yp * w + x) * 4 + c] * 2 +
          src[(yp * w + xp) * 4 + c] * 1;
        data[idx + c] = val >> 4;
      }
      data[idx + 3] = 255;
    }
  }
}

function liftGlassTone(data) {
  // Rich optical saturation (1.2x) without washing out dark covers into gray
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    r = lum + (r - lum) * 1.2;
    g = lum + (g - lum) * 1.2;
    b = lum + (b - lum) * 1.2;

    data[i] = Math.min(255, Math.max(0, r * 0.94 + 6));
    data[i + 1] = Math.min(255, Math.max(0, g * 0.94 + 6));
    data[i + 2] = Math.min(255, Math.max(0, b * 0.94 + 7));
  }
}

export function prebakeBlur(src) {
  if (!src) return Promise.resolve('');
  if (blurCache.has(src)) return Promise.resolve(blurCache.get(src));
  if (pendingCache.has(src)) return pendingCache.get(src);

  const promise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    img.onload = () => {
      try {
        const w = 28;
        const h = 32; // Exact 1 : 1.1428 ratio (28 square + 4 seamless bottom extension rows)
        const smallCanvas = document.createElement('canvas');
        smallCanvas.width = w;
        smallCanvas.height = h;
        const sCtx = smallCanvas.getContext('2d');
        if (!sCtx) {
          resolve('');
          return;
        }

        sCtx.imageSmoothingEnabled = true;
        sCtx.imageSmoothingQuality = 'high';

        // 1. Draw the 1:1 square artwork into top 28x28
        sCtx.drawImage(img, 0, 0, w, w);

        // 2. Mirror-extend the bottom rows of the cover art into rows 28..31
        const imgData = sCtx.getImageData(0, 0, w, h);
        const d = imgData.data;
        for (let y = w; y < h; y++) {
          const srcY = w - 1 - (y - w);
          for (let x = 0; x < w; x++) {
            const dstIdx = (y * w + x) * 4;
            const srcIdx = (srcY * w + x) * 4;
            d[dstIdx] = d[srcIdx];
            d[dstIdx + 1] = d[srcIdx + 1];
            d[dstIdx + 2] = d[srcIdx + 2];
            d[dstIdx + 3] = 255;
          }
        }

        // 3. Fuse artwork + extension with 2-pass Gaussian blur
        applyFrostedKernel(d, w, h);
        applyFrostedKernel(d, w, h);
        liftGlassTone(d);
        sCtx.putImageData(imgData, 0, 0);

        // 4. Smoothly upscale to 192x219 PNG
        const outW = 192;
        const outH = 219;
        const outCanvas = document.createElement('canvas');
        outCanvas.width = outW;
        outCanvas.height = outH;
        const oCtx = outCanvas.getContext('2d');
        if (!oCtx) {
          resolve('');
          return;
        }

        oCtx.imageSmoothingEnabled = true;
        oCtx.imageSmoothingQuality = 'high';
        oCtx.drawImage(smallCanvas, 0, 0, outW, outH);

        const dataUrl = outCanvas.toDataURL('image/png');
        blurCache.set(src, dataUrl);
        pendingCache.delete(src);
        resolve(dataUrl);
      } catch {
        pendingCache.delete(src);
        resolve('');
      }
    };

    img.onerror = () => {
      pendingCache.delete(src);
      resolve('');
    };

    img.src = src;
  });

  pendingCache.set(src, promise);
  return promise;
}
