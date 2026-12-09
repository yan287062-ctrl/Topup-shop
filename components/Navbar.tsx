'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '../lib/supabase';
import CleanNavIcon from './CleanNavIcon';
import LanguageSwitcher from './LanguageSwitcher';
import { useLocale } from './LocaleProvider';

export default function Navbar() {
  const { t, formatPrice } = useLocale();
  const [user, setUser] = useState<any>(null);
  const [balance, setBalance] = useState<number>(0);
  const [showModal, setShowModal] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const pathname = usePathname();

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        setAvatarError(false);
        if (session.user.email) fetchBalance(session.user.email);
      }
    };
    getSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        setAvatarError(false);
        if (session.user.email) fetchBalance(session.user.email);
      } else {
        setUser(null);
        setBalance(0);
      }
    });

    return () => { authListener.subscription.unsubscribe(); };
  }, []);

  const fetchBalance = async (userEmail: string) => {
    if (!userEmail) return;
    try {
      const { data } = await supabase
        .from('users_wallet')
        .select('balance')
        .eq('email', userEmail)
        .maybeSingle();

      if (data) {
        setBalance(data.balance);
      } else {
        setBalance(0);
        await supabase.from('users_wallet').insert([{ email: userEmail, balance: 0 }]);
      }
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setShowModal(false);
    window.location.reload();
  };

  const getUserInitials = (name?: string, email?: string) => {
    if (name) return name.substring(0, 2).toUpperCase();
    if (email) return email.substring(0, 2).toUpperCase();
    return 'PG';
  };

  const avatarUrl = !avatarError
    ? user?.user_metadata?.avatar_url || user?.user_metadata?.picture || ''
    : '';

  const glassNavCapsule =
    'bg-[#2E4A30]/95 border border-[#C9A04E]/50 shadow-[0_10px_28px_rgba(32,6,8,0.65),inset_0_1px_1px_rgba(239,227,200,0.28)] transform-gpu';
  const activeNavPill =
    'bg-gradient-to-r from-[#B5141B] via-[#9C1218] to-[#C9A04E] text-[#EFE3C8] border border-[#EFE3C8]/50';
  const inactiveNavPill =
    'text-[#EFE3C8]/85 hover:text-white hover:bg-[#C9A04E]/15 border border-transparent';

  return (
    <>
      <style>{`
        @keyframes pgSmoothTicker {
          0% { transform: translate3d(0%, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .pg-ticker-track {
          display: flex;
          width: max-content;
          animation: pgSmoothTicker 26s linear infinite;
          will-change: transform;
        }
        .pg-ticker-track:hover {
          animation-play-state: paused;
        }
      `}</style>

      <nav className="sticky top-4 mx-auto w-[95%] max-w-6xl z-50 mb-5">
        <div className={`relative rounded-full px-3 py-2 md:px-6 md:py-3 flex items-center justify-between gap-2 ${glassNavCapsule}`}>
          {/* Left Brand Logo with Santa Hat */}
          <Link href="/" className="flex items-center gap-2 relative z-10 group shrink-0">
            <div className="relative">
              <svg
                viewBox="0 0 36 28"
                className="w-6 h-5 md:w-7 md:h-6 absolute -top-2.5 -left-1.5 z-20 -rotate-12 pointer-events-none drop-shadow"
                fill="none"
              >
                <path d="M4 22C6 10 15 3 28 7C24 12 24 17 26 22H4Z" fill="#B5141B" />
                <rect x="2" y="20" width="26" height="5.5" rx="2.75" fill="#EFE3C8" />
                <circle cx="30" cy="8.5" r="3.6" fill="#EFE3C8" />
              </svg>
              <div className="w-9 h-9 md:w-11 md:h-11 relative rounded-full overflow-hidden border-2 border-[#C9A04E] bg-[#5A1014] flex items-center justify-center flex-shrink-0 transition-transform duration-150 group-hover:scale-105">
                <img
                  src="/painggyi-logo-clear.png"
                  alt="PG"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.parentElement!.innerHTML = '<span class="text-[#EFE3C8] font-black text-xs md:text-sm">PG</span>';
                  }}
                />
              </div>
            </div>
            <span className="hidden lg:inline-flex items-center gap-1 font-black text-xs md:text-sm tracking-wider uppercase bg-gradient-to-r from-[#EFE3C8] via-[#FFFFFF] to-[#C9A04E] bg-clip-text text-transparent">
              PAING GYI <span className="text-xs not-italic">🎄</span>
            </span>
          </Link>

          {/* Center Desktop Navigation Pills */}
          <div className="hidden md:flex items-center bg-[#1D301E]/90 rounded-full p-1 border border-[#C9A04E]/35 gap-1 relative z-10">
            <Link
              href="/"
              className={`px-3.5 py-2 rounded-full text-[12px] font-bold transition-colors duration-150 whitespace-nowrap ${
                pathname === '/' ? activeNavPill : inactiveNavPill
              }`}
            >
              {t('navHome')}
            </Link>
            <Link
              href="/all-games"
              className={`px-3.5 py-2 rounded-full text-[12px] font-bold transition-colors duration-150 whitespace-nowrap ${
                pathname === '/all-games' ? activeNavPill : inactiveNavPill
              }`}
            >
              {t('navAllGames')}
            </Link>
            <Link
              href="/check-region"
              className={`px-3.5 py-2 rounded-full text-[12px] font-bold transition-colors duration-150 whitespace-nowrap ${
                pathname === '/check-region' ? activeNavPill : inactiveNavPill
              }`}
            >
              {t('navRegionCheck')}
            </Link>
          </div>

          {/* Right Action Pills + Language/Currency Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2 relative z-20">
            <Link
              href="/history"
              className={`hidden sm:inline-block border px-3 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-[11px] font-bold transition-colors duration-150 whitespace-nowrap ${
                pathname === '/history'
                  ? activeNavPill
                  : 'bg-[#5A1014]/90 border-[#C9A04E]/45 text-[#EFE3C8] hover:bg-[#B5141B] hover:text-white'
              }`}
            >
              {t('navTrackOrder')}
            </Link>

            {/* 3-Language & Currency Dropdown */}
            <LanguageSwitcher />

            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 bg-gradient-to-r from-[#5A1014] via-[#B5141B] to-[#C9A04E]/90 hover:opacity-95 border border-[#EFE3C8]/50 text-[#EFE3C8] px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-full text-[10px] sm:text-[11px] font-black transition-opacity duration-150 whitespace-nowrap"
            >
              <CleanNavIcon baseName="nav-wallet" alt="Wallet" className="w-4 h-4" />
              <span>{formatPrice(user ? balance : 0)}</span>
            </button>

            {user ? (
              <button
                onClick={() => setShowModal(true)}
                className="w-8 h-8 md:w-9 md:h-9 rounded-full overflow-hidden bg-gradient-to-br from-[#B5141B] to-[#C9A04E] flex items-center justify-center text-[#EFE3C8] font-black text-[10px] md:text-xs border-2 border-[#EFE3C8]/85 flex-shrink-0 transition-transform duration-150 hover:scale-105"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Profile"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={() => setAvatarError(true)}
                  />
                ) : (
                  getUserInitials(user.user_metadata?.full_name, user.email)
                )}
              </button>
            ) : (
              <Link
                href="/login"
                className="bg-gradient-to-r from-[#B5141B] via-[#9C1218] to-[#C9A04E] hover:opacity-95 text-[#EFE3C8] px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-[10px] sm:text-[11px] font-black transition-opacity duration-150 border border-[#EFE3C8]/50 whitespace-nowrap"
              >
                {t('navSignIn')}
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Quick Nav Pills */}
        <div className="flex md:hidden items-center justify-center gap-2 mt-2.5 overflow-x-auto pb-1 scrollbar-hide">
          <Link
            href="/"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors duration-150 ${
              pathname === '/' ? activeNavPill : 'bg-[#2E4A30]/95 text-[#EFE3C8] border border-[#C9A04E]/40'
            }`}
          >
            {t('navHome')}
          </Link>
          <Link
            href="/all-games"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors duration-150 ${
              pathname === '/all-games' ? activeNavPill : 'bg-[#2E4A30]/95 text-[#EFE3C8] border border-[#C9A04E]/40'
            }`}
          >
            {t('navAllGames')}
          </Link>
          <Link
            href="/check-region"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors duration-150 ${
              pathname === '/check-region' ? activeNavPill : 'bg-[#2E4A30]/95 text-[#EFE3C8] border border-[#C9A04E]/40'
            }`}
          >
            {t('navRegionCheck')}
          </Link>
        </div>
      </nav>

      {/* Festive Announcement Ticker */}
      {pathname === '/' && (
        <div className="mx-auto w-[95%] max-w-4xl z-30 mb-4 mt-1 relative">
          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-center">
            <div className="flex items-center gap-2 bg-[#2E4A30]/95 border border-[#C9A04E]/45 px-4 py-2.5 rounded-full whitespace-nowrap">
              <div className="w-2.5 h-2.5 bg-[#C9A04E] rounded-full animate-pulse"></div>
              <span className="text-[#EFE3C8] text-xs font-extrabold tracking-wide">🎄 {t('adminOnline')}</span>
            </div>

            <div className="flex-1 bg-[#2E4A30]/95 border border-[#C9A04E]/45 rounded-full overflow-hidden flex items-center px-4 py-2.5 w-full">
              <span className="text-[#C9A04E] mr-3 text-sm shrink-0">✦</span>
              <div className="flex-1 overflow-hidden">
                <div className="pg-ticker-track text-xs text-[#EFE3C8] font-bold tracking-wide">
                  <span className="pr-12">🎅 {t('tickerText')}</span>
                  <span className="pr-12">🎅 {t('tickerText')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MY ACCOUNT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#240709]/85 px-4">
          <div className="bg-gradient-to-br from-[#2E4A30] via-[#3B2624] to-[#5A1014] p-6 rounded-3xl border border-[#C9A04E]/55 w-full max-w-sm shadow-2xl relative text-[#EFE3C8] overflow-hidden">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#5A1014]/90 border border-[#C9A04E]/45 text-[#EFE3C8] hover:text-white flex items-center justify-center text-sm"
            >
              ✕
            </button>
            <h3 className="text-lg font-black bg-gradient-to-r from-[#EFE3C8] to-[#C9A04E] bg-clip-text text-transparent mb-4">
              🎄 {t('myAccount')}
            </h3>

            {user ? (
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-5 bg-[#22090B]/75 p-3.5 rounded-2xl border border-[#C9A04E]/35">
                  <div className="w-11 h-11 rounded-full overflow-hidden bg-gradient-to-br from-[#B5141B] to-[#C9A04E] flex items-center justify-center text-[#EFE3C8] font-black text-sm flex-shrink-0 border-2 border-[#EFE3C8]/80">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Profile"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        onError={() => setAvatarError(true)}
                      />
                    ) : (
                      getUserInitials(user.user_metadata?.full_name, user.email)
                    )}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-white text-sm font-bold truncate">{user.user_metadata?.full_name || 'Member'}</p>
                    <p className="text-[#EFE3C8]/75 text-[11px] truncate">{user.email}</p>
                  </div>
                </div>

                <div>
                  <div className="bg-[#22090B]/75 border border-[#C9A04E]/45 p-5 rounded-2xl mb-5 text-center">
                    <p className="text-[#C9A04E] text-[10px] uppercase tracking-widest mb-1 font-bold">
                      {t('currentBalance')}
                    </p>
                    <p className="text-[#EFE3C8] text-3xl font-black mb-1">{formatPrice(balance)}</p>
                  </div>
                  <div className="flex gap-2.5">
                    <Link
                      href="/wallet"
                      onClick={() => setShowModal(false)}
                      className="flex-1 bg-gradient-to-r from-[#B5141B] to-[#C9A04E] hover:opacity-95 text-white flex items-center justify-center py-3 rounded-xl text-xs font-black border border-[#EFE3C8]/45"
                    >
                      {t('topUpWallet')}
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="px-4 bg-[#22090B]/90 hover:bg-[#B5141B]/60 border border-[#C9A04E]/40 text-[#EFE3C8] hover:text-white text-xs font-bold rounded-xl"
                    >
                      {t('logout')}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 relative z-10">
                <p className="text-[#EFE3C8]/85 text-xs mb-6 font-medium leading-relaxed">
                  {t('loginPrompt')}
                </p>
                <Link
                  href="/login"
                  onClick={() => setShowModal(false)}
                  className="block w-full bg-gradient-to-r from-[#B5141B] via-[#9C1218] to-[#C9A04E] hover:opacity-95 text-[#EFE3C8] py-3.5 rounded-xl text-xs font-black border border-[#EFE3C8]/50"
                >
                  {t('goToLogin')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}