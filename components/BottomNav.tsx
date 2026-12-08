'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'jfif', 'avif', 'svg', 'PNG', 'JPG', 'JPEG', 'WEBP'];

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
  const [extIndex, setExtIndex] = useState(0);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const triedRef = useRef(-1);

  const src = extIndex < EXTENSIONS.length ? `/${baseName}.${EXTENSIONS[extIndex]}?v=2` : '';

  const tryNextExt = () => {
    if (triedRef.current === extIndex) return;
    triedRef.current = extIndex;
    setExtIndex((prev) => prev + 1);
  };

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      tryNextExt();
    }
  }, [extIndex]);

  if (!src) {
    return (
      <span className="w-[22px] h-[22px] rounded-full bg-white/15 border border-white/25 inline-block" />
    );
  }

  return (
    <img
      key={src}
      ref={imgRef}
      src={src}
      alt={alt}
      decoding="async"
      onError={tryNextExt}
      className={`${sizeClass} object-contain select-none pointer-events-none transition-transform duration-200 ${
        active ? 'scale-110' : 'scale-100 opacity-90'
      }`}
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
        <NavCustomImg baseName="nav-home" alt="Home" active={active} sizeClass="w-[24px] h-[24px]" />
      ),
    },
    {
      label: 'History',
      href: '/history',
      renderIcon: (active: boolean) => (
        <NavCustomImg baseName="nav-history" alt="History" active={active} sizeClass="w-[24px] h-[24px]" />
      ),
    },
    {
      label: 'Wallet',
      href: '/wallet',
      renderIcon: (active: boolean) => (
        <NavCustomImg baseName="nav-wallet" alt="Wallet" active={active} sizeClass="w-[27px] h-[27px]" />
      ),
    },
    {
      label: 'Inbox',
      href: '/inbox',
      renderIcon: (active: boolean) => (
        <NavCustomImg baseName="nav-inbox" alt="Inbox" active={active} sizeClass="w-[25px] h-[25px]" />
      ),
    },
    {
      label: 'Account',
      href: '/account',
      renderIcon: (active: boolean) => (
        <NavCustomImg baseName="nav-account" alt="Account" active={active} sizeClass="w-[27px] h-[27px]" />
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
                <div className="h-[27px] flex items-center justify-center">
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