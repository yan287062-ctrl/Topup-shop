'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

function HomeSolidIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-[23px] h-[23px] transition-transform duration-200 ${
        active ? 'scale-105' : 'opacity-85'
      }`}
      fill="none"
    >
      <defs>
        <linearGradient id="pg_home_grad" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D7CCF2" />
        </linearGradient>
      </defs>
      <path
        d="M11.35 2.75a1 1 0 0 1 1.3 0l8.7 7.45a1 1 0 0 1-1.3 1.52l-.55-.47V19.5A1.5 1.5 0 0 1 18 21h-3.75a.75.75 0 0 1-.75-.75v-4.5a1.5 1.5 0 0 0-3 0v4.5a.75.75 0 0 1-.75.75H6a1.5 1.5 0 0 1-1.5-1.5v-8.25l-.55.47a1 1 0 1 1-1.3-1.52l8.7-7.45Z"
        fill="url(#pg_home_grad)"
      />
      <rect x="15.5" y="4" width="2.6" height="4.2" rx="0.7" fill="url(#pg_home_grad)" />
    </svg>
  );
}

function HistoryReceiptIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-[22px] h-[22px] transition-transform duration-200 ${
        active ? 'scale-105 text-white' : 'text-[#B5ADD6]'
      }`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v13.5a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5A1.5 1.5 0 0 1 6 3.5Z" />
      <path d="M8.5 8h6" />
      <path d="M8.5 11.5h4.5" />
      <path d="M14.5 16.5h4" />
    </svg>
  );
}

function Wallet3DIcon({ active }: { active: boolean }) {
  return (
    <div className="relative flex items-center justify-center">
      {/* Subtle pastel aura behind 3D wallet */}
      <span
        className={`pointer-events-none absolute w-7 h-7 rounded-full blur-[5px] transition-opacity duration-200 ${
          active
            ? 'opacity-95 bg-gradient-to-tr from-[#FF9EBB] via-[#A78BFA] to-[#38BDF8]'
            : 'opacity-55 bg-gradient-to-tr from-[#FF9EBB] via-[#A78BFA] to-[#38BDF8]'
        }`}
      />
      <svg
        viewBox="0 0 28 28"
        className={`relative w-[25px] h-[25px] transition-transform duration-200 ${
          active ? 'scale-110' : 'scale-100'
        }`}
        fill="none"
      >
        <defs>
          <linearGradient id="pg_wallet_flap" x1="4" y1="3" x2="22" y2="11" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F9A8D4" />
            <stop offset="50%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <linearGradient id="pg_wallet_body" x1="2" y1="6" x2="25" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFB5C5" />
            <stop offset="35%" stopColor="#9B87F5" />
            <stop offset="75%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#FDBA74" />
          </linearGradient>
          <linearGradient id="pg_wallet_clasp" x1="16" y1="12" x2="26" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
          <radialGradient id="pg_wallet_dot" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="60%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#2563EB" />
          </radialGradient>
        </defs>
        {/* Top back flap */}
        <path
          d="M5.5 8.5L19.2 4.6C20.5 4.2 21.8 5.2 21.8 6.5V9.5H5.5V8.5Z"
          fill="url(#pg_wallet_flap)"
        />
        {/* Main rounded 3D wallet body */}
        <rect x="3" y="7.8" width="21" height="16.2" rx="4.5" fill="url(#pg_wallet_body)" />
        {/* Soft top highlight */}
        <path
          d="M7.5 8.4H19.5"
          stroke="#FFFFFF"
          strokeOpacity="0.65"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* Right clasp strap */}
        <path
          d="M17.5 12.2H24.2C25.1 12.2 25.8 12.9 25.8 13.8V18.2C25.8 19.1 25.1 19.8 24.2 19.8H17.5C15.4 19.8 13.7 18.1 13.7 16C13.7 13.9 15.4 12.2 17.5 12.2Z"
          fill="url(#pg_wallet_clasp)"
          stroke="#FFFFFF"
          strokeOpacity="0.45"
          strokeWidth="0.8"
        />
        {/* Clasp button */}
        <circle cx="17.8" cy="16" r="2.1" fill="url(#pg_wallet_dot)" />
      </svg>
    </div>
  );
}

function InboxGlassIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`w-[24px] h-[24px] transition-transform duration-200 ${
        active ? 'scale-105' : 'opacity-90'
      }`}
      fill="none"
    >
      <defs>
        <linearGradient id="pg_inbox_body" x1="4" y1="5" x2="24" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#BAE6FD" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="pg_inbox_flap" x1="4" y1="5" x2="22" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      {/* Translucent glass envelope base */}
      <rect
        x="3"
        y="5"
        width="22"
        height="18"
        rx="4.5"
        fill="url(#pg_inbox_body)"
        stroke="#FFFFFF"
        strokeOpacity="0.7"
        strokeWidth="1.1"
      />
      {/* Bottom fold lines */}
      <path
        d="M4.5 21.5L11.2 15.2M23.5 21.5L16.8 15.2"
        stroke="#3B82F6"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Deep sapphire top flap */}
      <path
        d="M4.2 6.8C4.8 5.7 6 5 7.3 5H20.7C22 5 23.2 5.7 23.8 6.8L15.4 14.3C14.6 15 13.4 15 12.6 14.3L4.2 6.8Z"
        fill="url(#pg_inbox_flap)"
      />
      {/* Glass edge highlight on flap */}
      <path
        d="M5.2 7.2L12.8 13.9C13.5 14.5 14.5 14.5 15.2 13.9L22.8 7.2"
        stroke="#E0F2FE"
        strokeOpacity="0.75"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Account3DGroupIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`w-[25px] h-[25px] transition-transform duration-200 ${
        active ? 'scale-105' : 'opacity-90'
      }`}
      fill="none"
    >
      <defs>
        <radialGradient id="pg_acc_side" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="60%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#5B21B6" />
        </radialGradient>
        <radialGradient id="pg_acc_center" cx="38%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#EDE9FE" />
          <stop offset="100%" stopColor="#A78BFA" />
        </radialGradient>
      </defs>

      {/* Left person */}
      <circle cx="7.2" cy="10.2" r="3.1" fill="url(#pg_acc_side)" />
      <path
        d="M2.4 19.6C2.4 16.9 4.5 14.8 7.2 14.8C9.9 14.8 12 16.9 12 19.6C12 20.5 11.2 21.2 10.2 21.2H4.2C3.2 21.2 2.4 20.5 2.4 19.6Z"
        fill="url(#pg_acc_side)"
      />

      {/* Right person */}
      <circle cx="20.8" cy="10.2" r="3.1" fill="url(#pg_acc_side)" />
      <path
        d="M16 19.6C16 16.9 18.1 14.8 20.8 14.8C23.5 14.8 25.6 16.9 25.6 19.6C25.6 20.5 24.8 21.2 23.8 21.2H17.8C16.8 21.2 16 20.5 16 19.6Z"
        fill="url(#pg_acc_side)"
      />

      {/* Center foreground person */}
      <circle cx="14" cy="8.8" r="4" fill="url(#pg_acc_center)" />
      <path
        d="M7.6 21.2C7.6 17.6 10.4 14.8 14 14.8C17.6 14.8 20.4 17.6 20.4 21.2C20.4 22.4 19.4 23.4 18.2 23.4H9.8C8.6 23.4 7.6 22.4 7.6 21.2Z"
        fill="url(#pg_acc_center)"
      />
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
    { label: 'Home', href: '/', renderIcon: (active: boolean) => <HomeSolidIcon active={active} /> },
    { label: 'History', href: '/history', renderIcon: (active: boolean) => <HistoryReceiptIcon active={active} /> },
    { label: 'Wallet', href: '/wallet', renderIcon: (active: boolean) => <Wallet3DIcon active={active} /> },
    { label: 'Inbox', href: '/inbox', renderIcon: (active: boolean) => <InboxGlassIcon active={active} /> },
    { label: 'Account', href: '/account', renderIcon: (active: boolean) => <Account3DGroupIcon active={active} /> },
  ];

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[94%] max-w-[430px] z-50 md:hidden">
      <nav
        aria-label="Bottom Navigation"
        className="relative h-[72px] rounded-full bg-[#241D4B]/90 backdrop-blur-md border border-[#C3A9E0]/25 shadow-[0_16px_38px_rgba(10,7,36,0.78),inset_0_1px_1px_rgba(255,255,255,0.22)] px-1.5 transform-gpu"
      >
        <div className="relative grid grid-cols-5 h-full w-full items-center">
          {/* Sliding Circular Glass Orb Indicator */}
          <div
            className="pointer-events-none absolute top-0 left-0 w-1/5 h-full flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translate3d(${activeIndex * 100}%, 0, 0)` }}
          >
            <div className="w-[62px] h-[62px] rounded-full bg-gradient-to-b from-white/22 via-[#8B7CE8]/22 to-white/6 border border-white/28 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.45),0_6px_16px_rgba(14,10,48,0.5)]" />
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
                {item.renderIcon(isActive)}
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