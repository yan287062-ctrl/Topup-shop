'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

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

  // Check if corners are already transparent
  const cornerIdx = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    (h * w - 1) * 4,
  ];
  const alreadyTransparent = cornerIdx.every((i) => data[i + 3] < 40);
  if (alreadyTransparent) {
    return img.src;
  }

  // Average the 4 corner RGB values as background reference color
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

  // Seed flood-fill from all 4 outer edges
  for (let x = 0; x < w; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(w - 1, y);
  }

  // Fast BFS flood-fill to clear outer background pixels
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

  // Soft edge feathering to remove dark 1px halo around icon borders
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (removed[p]) continue;
      if (
        removed[p - 1] ||
        removed[p + 1] ||
        removed[p - w] ||
        removed[p + w]
      ) {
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

function NavCustomImg({
  baseName,
  alt,
  active,
  sizeClass = 'w-[26px] h-[26px]',
}: {
  baseName: string;
  alt: string;
  active: boolean;
  sizeClass?: string;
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
        className={`${sizeClass} object-contain select-none pointer-events-none transition-transform duration-200 ${
          active ? 'scale-110 drop-shadow-[0_2px_6px_rgba(255,255,255,0.28)]' : 'scale-100 opacity-95'
        }`}
      />
    );
  }

  if (!rawSrc) {
    return (
      <span className="w-[22px] h-[22px] rounded-full bg-white/15 border border-white/25 inline-block" />
    );
  }

  return (
    <img
      key={rawSrc}
      ref={imgRef}
      src={rawSrc}
      alt={alt}
      onLoad={(e) => processLoadedImage(e.currentTarget)}
      onError={tryNextExt}
      className={`${sizeClass} opacity-0 pointer-events-none select-none`}
    />
  );
}

export default function BottomNav() {
  const pathname = usePathname() || '/';

  const getRouteIndex = (path: string) => {
    if (path === '/') return 0;
    if (path.startsWith('/history')) return 1;
    if (path.startsWith('/wallet')) return 2;
    if (path.startsWith('/inbox')) return 3;
    if (path.startsWith('/account') || path.startsWith('/login')) return 4;
    return 0;
  };

  const [activeIndex, setActiveIndex] = useState<number>(() => getRouteIndex(pathname));

  useEffect(() => {
    setActiveIndex(getRouteIndex(pathname));
  }, [pathname]);

  const navItems = [
    {
      label: 'Home',
      href: '/',
      renderIcon: (active: boolean) => (
        <NavCustomImg baseName="nav-home" alt="Home" active={active} sizeClass="w-[25px] h-[25px]" />
      ),
    },
    {
      label: 'History',
      href: '/history',
      renderIcon: (active: boolean) => (
        <NavCustomImg baseName="nav-history" alt="History" active={active} sizeClass="w-[25px] h-[25px]" />
      ),
    },
    {
      label: 'Wallet',
      href: '/wallet',
      renderIcon: (active: boolean) => (
        <NavCustomImg baseName="nav-wallet" alt="Wallet" active={active} sizeClass="w-[28px] h-[28px]" />
      ),
    },
    {
      label: 'Inbox',
      href: '/inbox',
      renderIcon: (active: boolean) => (
        <NavCustomImg baseName="nav-inbox" alt="Inbox" active={active} sizeClass="w-[26px] h-[26px]" />
      ),
    },
    {
      label: 'Account',
      href: '/account',
      renderIcon: (active: boolean) => (
        <NavCustomImg baseName="nav-account" alt="Account" active={active} sizeClass="w-[28px] h-[28px]" />
      ),
    },
  ];

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[94%] max-w-[430px] z-50"
      style={{ contain: 'layout style' }}
    >
      <nav
        aria-label="Bottom Navigation"
        className="relative h-[74px] rounded-full bg-[#211A48]/95 border border-[#C3A9E0]/30 shadow-[0_12px_28px_rgba(8,5,30,0.75),inset_0_1px_1px_rgba(255,255,255,0.22)] px-1.5 transform-gpu"
      >
        <div className="relative grid grid-cols-5 h-full w-full items-center">
          {/* Sliding Circular Glass Orb */}
          <div
            className="pointer-events-none absolute top-0 left-0 w-1/5 h-full flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translate3d(${activeIndex * 100}%, 0, 0)` }}
          >
            <div className="w-[64px] h-[64px] rounded-full bg-gradient-to-b from-white/24 via-[#8E7EEB]/24 to-white/6 border border-white/30 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.45)]" />
          </div>

          {navItems.map((item, idx) => {
            const isActive = activeIndex === idx;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setActiveIndex(idx)}
                className="relative z-10 flex flex-col items-center justify-center gap-1 h-full select-none active:scale-95 transition-transform duration-150"
              >
                <div className="h-[28px] flex items-center justify-center">
                  {item.renderIcon(isActive)}
                </div>
                <span
                  className={`text-[11px] font-bold tracking-tight leading-none transition-colors duration-200 ${
                    isActive ? 'text-white' : 'text-[#B5ADD6]'
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}