'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import CleanNavIcon from './CleanNavIcon';
import { useLocale } from './LocaleProvider';

export default function BottomNav() {
  const { t } = useLocale();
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

  if (pathname.startsWith('/account')) {
    return null;
  }

  const navItems = [
    { label: t('bottomHome'), href: '/', baseName: 'nav-home', sizeClass: 'w-[25px] h-[25px]' },
    { label: t('bottomHistory'), href: '/history', baseName: 'nav-history', sizeClass: 'w-[25px] h-[25px]' },
    { label: t('bottomWallet'), href: '/wallet', baseName: 'nav-wallet', sizeClass: 'w-[28px] h-[28px]' },
    { label: t('bottomInbox'), href: '/inbox', baseName: 'nav-inbox', sizeClass: 'w-[26px] h-[26px]' },
    { label: t('bottomAccount'), href: '/account', baseName: 'nav-account', sizeClass: 'w-[28px] h-[28px]' },
  ];

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[94%] max-w-[430px] z-50"
      style={{ contain: 'layout style' }}
    >
      <nav
        aria-label="Bottom Navigation"
        className="relative h-[74px] rounded-full bg-[#241C61]/95 border border-[#C3A9E0]/50 shadow-[0_12px_28px_rgba(14,10,48,0.8),inset_0_1px_1px_rgba(245,240,220,0.3)] px-1.5 transform-gpu"
      >
        <div className="relative grid grid-cols-5 h-full w-full items-center">
          <div
            className="pointer-events-none absolute top-0 left-0 w-1/5 h-full flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translate3d(${activeIndex * 100}%, 0, 0)` }}
          >
            <div className="w-[64px] h-[64px] rounded-full bg-gradient-to-b from-[#5A47B5]/70 via-[#281E76]/65 to-[#C3A9E0]/25 border border-[#C3A9E0]/75 shadow-[inset_0_1.5px_2px_rgba(245,240,220,0.45)]" />
          </div>

          {navItems.map((item, idx) => {
            const isActive = activeIndex === idx;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setActiveIndex(idx)}
                className="relative z-10 flex flex-col items-center justify-center gap-1 h-full select-none active:scale-95 transition-transform duration-150"
              >
                <div className="h-[28px] flex items-center justify-center">
                  <CleanNavIcon
                    baseName={item.baseName}
                    alt={item.label}
                    className={`${item.sizeClass} transition-transform duration-200 ${
                      isActive ? 'scale-110' : 'scale-100 opacity-95'
                    }`}
                  />
                </div>
                <span
                  className={`text-[10px] sm:text-[11px] font-bold tracking-tight leading-none transition-colors duration-200 truncate max-w-full px-0.5 ${
                    isActive ? 'text-[#F5F0DC]' : 'text-[#F5F0DC]/75'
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