'use client';

import { useState, useEffect, useRef } from 'react';

const EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'jfif', 'avif', 'svg', 'PNG', 'JPG', 'JPEG', 'WEBP'];
const cleanedIconCache = new Map<string, string>();

function stripSolidBackground(img: HTMLImageElement): string {
  const maxDim = 128;
  const nw = img.naturalWidth || maxDim;
  const nh = img.naturalHeight || maxDim;
  const scale = Math.min(maxDim / nw, maxDim / nh, 1);
  const w = Math.max(1, Math.round(nw * scale));
  const h = Math.max(1, Math.round(nh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return img.src;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const cornerIdx = [0, (w - 1) * 4, (h - 1) * w * 4, (h * w - 1) * 4];
  const alreadyTransparent = cornerIdx.every((i) => data[i + 3] < 40);
  if (alreadyTransparent) {
    return img.src;
  }

  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const i of cornerIdx) {
    bgR += data[i];
    bgG += data[i + 1];
    bgB += data[i + 2];
  }
  bgR /= 4;
  bgG /= 4;
  bgB /= 4;

  const colorDist = (idx: number) => {
    const dr = data[idx] - bgR;
    const dg = data[idx + 1] - bgG;
    const db = data[idx + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const HARD_THRESHOLD = 72;
  const SOFT_THRESHOLD = 135;

  const total = w * h;
  const visited = new Uint8Array(total);
  const removed = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueueIfBg = (x: number, y: number) => {
    const p = y * w + x;
    if (visited[p]) return;
    const idx = p * 4;
    if (data[idx + 3] < 20 || colorDist(idx) <= HARD_THRESHOLD) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    removed[p] = 1;
    data[p * 4 + 3] = 0;

    const x = p % w;
    const y = (p - x) / w;

    if (x > 0) enqueueIfBg(x - 1, y);
    if (x < w - 1) enqueueIfBg(x + 1, y);
    if (y > 0) enqueueIfBg(x, y - 1);
    if (y < h - 1) enqueueIfBg(x, y + 1);
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (removed[p]) continue;
      if (removed[p - 1] || removed[p + 1] || removed[p - w] || removed[p + w]) {
        const idx = p * 4;
        const dist = colorDist(idx);
        if (dist < SOFT_THRESHOLD) {
          const factor = Math.max(0, (dist - HARD_THRESHOLD) / (SOFT_THRESHOLD - HARD_THRESHOLD));
          data[idx + 3] = Math.round(data[idx + 3] * factor);
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

export default function CleanNavIcon({
  baseName,
  alt,
  className = 'w-5 h-5',
}: {
  baseName: string;
  alt: string;
  className?: string;
}) {
  const [cleanedSrc, setCleanedSrc] = useState<string | null>(() => cleanedIconCache.get(baseName) || null);
  const [extIndex, setExtIndex] = useState(0);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const triedRef = useRef(-1);

  const rawSrc = extIndex < EXTENSIONS.length ? `/${baseName}.${EXTENSIONS[extIndex]}?v=3` : '';

  const tryNextExt = () => {
    if (triedRef.current === extIndex) return;
    triedRef.current = extIndex;
    setExtIndex((prev) => prev + 1);
  };

  const processLoadedImage = (img: HTMLImageElement) => {
    if (!img.complete || img.naturalWidth === 0) return;
    try {
      const result = stripSolidBackground(img);
      cleanedIconCache.set(baseName, result);
      setCleanedSrc(result);
    } catch {
      cleanedIconCache.set(baseName, img.src);
      setCleanedSrc(img.src);
    }
  };

  useEffect(() => {
    if (cleanedSrc) return;
    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth === 0) {
        tryNextExt();
      } else {
        processLoadedImage(img);
      }
    }
  }, [extIndex, cleanedSrc]);

  if (cleanedSrc) {
    return (
      <img
        src={cleanedSrc}
        alt={alt}
        decoding="async"
        className={`${className} object-contain select-none pointer-events-none shrink-0`}
      />
    );
  }

  if (!rawSrc) {
    return <span className={`${className} rounded-full bg-white/15 inline-block shrink-0`} />;
  }

  return (
    <img
      key={rawSrc}
      ref={imgRef}
      src={rawSrc}
      alt={alt}
      onLoad={(e) => processLoadedImage(e.currentTarget)}
      onError={tryNextExt}
      className={`${className} opacity-0 pointer-events-none select-none shrink-0`}
    />
  );
}