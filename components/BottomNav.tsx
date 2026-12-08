'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

function NavCustomImg({
  baseName,
  alt,
  active,
  sizeClass = 'w-[26px] h-[26px]',
  fallback,
}: {
  baseName: string;
  alt: string;
  active: boolean;
  sizeClass?: string;
  fallback?: React.ReactNode;
}) {
  const [stage, setStage] = useState<'png' | 'jpg' | 'fallback'>('png');

  if (stage === 'fallback' && fallback) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={`/${baseName}.${stage}`}
      alt={alt}
      onError={() => {
        if (stage === 'png') setStage('jpg');
        else if (fallback) setStage('fallback');
      }}
      className={`${sizeClass} object-contain select-none pointer-events-none transition-transform duration-200 ${
        active ? 'scale-110 drop-shadow-[0_2px_8px_rgba(255,255,255,0.35)]' : 'scale-100 opacity-90'
      }`}
    />
  );
}

function HistoryFallbackIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-[23px] h-[23px] transition-transform duration-200 ${
        active ? 'scale-110 text-white' : 'text-[#B8B0D8]'
      }`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 3.5l1.5 1.2L10 3.5l1.5 1.2L13 3.5l1.5 1.2L16 3.5l1.5 1.2V17a2.5 2.5 0 0 1-2.5 2.5H6.5A2.5 2.5 0 0 1 4 17v-1.5h11" />
      <path d="M7 3.5v12" />
      <path d="M9.8 8.2h4.8" />
      <path d="M9.8 11.6h3.4" />
    </svg>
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
        <NavCustomImg
          baseName="nav-history"
          alt="History"
          active={active}
          sizeClass="w-[24px] h-[24px]"
          fallback={<HistoryFallbackIcon active={active} />}
        />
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
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[94%] max-w-[430px] z-50">
      <nav
        aria-label="Bottom Navigation"
        className="relative h-[74px] rounded-full bg-[#241D4B]/92 backdrop-blur-md border border-[#C3A9E0]/25 shadow-[0_16px_38px_rgba(10,7,36,0.8),inset_0_1px_1px_rgba(255,255,255,0.22)] px-1.5 transform-gpu"
      >
        <div className="relative grid grid-cols-5 h-full w-full items-center">
          {/* Sliding Circular Glass Orb */}
          <div
            className="pointer-events-none absolute top-0 left-0 w-1/5 h-full flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translate3d(${activeIndex * 100}%, 0, 0)` }}
          >
            <div className="w-[65px] h-[65px] rounded-full bg-gradient-to-b from-white/24 via-[#8E7EEB]/22 to-white/6 border border-white/30 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.5),0_6px_18px_rgba(14,10,48,0.55)]" />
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