'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '../lib/supabase';
import CleanNavIcon from './CleanNavIcon';

export default function Navbar() {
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

  const scrollToGames = (e: React.MouseEvent) => {
    if (pathname === '/') {
      e.preventDefault();
      document.getElementById('games')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const avatarUrl = !avatarError
    ? user?.user_metadata?.avatar_url || user?.user_metadata?.picture || ''
    : '';

  // 🎄 Christmas Midnight Pine & Warm Gold Capsule
  const glassNavCapsule =
    'bg-[#0E2723]/95 border border-[#F7D774]/40 shadow-[0_10px_26px_rgba(4,14,13,0.65),inset_0_1px_1px_rgba(247,215,116,0.28)] transform-gpu';
  const activeNavPill =
    'bg-gradient-to-r from-[#DC2626] via-[#B91C1C] to-[#D97706] text-white border border-[#F7D774]/60';
  const inactiveNavPill =
    'text-[#E2F1EC]/80 hover:text-white hover:bg-[#F7D774]/12 border border-transparent';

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

      <nav className="sticky top-4 mx-auto w-[95%] max-w-6xl z-50 mb-5" style={{ contain: 'layout style' }}>
        <div className={`relative rounded-full px-3 py-2 md:px-6 md:py-3 flex items-center justify-between ${glassNavCapsule}`}>
          {/* Left Brand Logo with Cute Santa Hat */}
          <Link href="/" className="flex items-center gap-2.5 relative z-10 group">
             <div className="relative">
               {/* Santa Hat SVG */}
               <svg
                 viewBox="0 0 36 28"
                 className="w-6 h-5 md:w-7 md:h-6 absolute -top-2.5 -left-1.5 z-20 -rotate-12 pointer-events-none drop-shadow"
                 fill="none"
               >
                 <path d="M4 22C6 10 15 3 28 7C24 12 24 17 26 22H4Z" fill="#DC2626" />
                 <rect x="2" y="20" width="26" height="5.5" rx="2.75" fill="#FFFFFF" />
                 <circle cx="30" cy="8.5" r="3.6" fill="#FFFFFF" />
               </svg>
               <div className="w-9 h-9 md:w-11 md:h-11 relative rounded-full overflow-hidden border-2 border-[#F7D774]/70 bg-[#081A18] flex items-center justify-center flex-shrink-0 transition-transform duration-150 group-hover:scale-105">
                  <img 
                    src="/painggyi-logo-clear.png" 
                    alt="PG"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      e.currentTarget.parentElement!.innerHTML = '<span class="text-[#F7D774] font-black text-xs md:text-sm">PG</span>';
                    }}
                  />
               </div>
             </div>
             <span className="hidden sm:inline-flex items-center gap-1 font-black text-xs md:text-sm tracking-wider uppercase bg-gradient-to-r from-[#FFFDF5] via-[#F7D774] to-[#FCA5A5] bg-clip-text text-transparent">
               PAING GYI <span className="text-xs not-italic">🎄</span>
             </span>
          </Link>

          {/* Center Desktop Navigation Pills */}
          <div className="hidden md:flex items-center bg-[#081816]/85 rounded-full p-1 border border-[#F7D774]/25 gap-1 relative z-10">
            <Link 
              href="/" 
              className={`px-4 py-2 rounded-full text-[13px] font-bold transition-colors duration-150 ${
                pathname === '/' ? activeNavPill : inactiveNavPill
              }`}
            >
              Home
            </Link>
            <Link 
              href="/#games" 
              onClick={scrollToGames}
              className={`px-4 py-2 rounded-full text-[13px] font-bold transition-colors duration-150 ${inactiveNavPill}`}
            >
              All Games
            </Link>
            <Link 
              href="/check-region" 
              className={`px-4 py-2 rounded-full text-[13px] font-bold transition-colors duration-150 whitespace-nowrap ${
                pathname === '/check-region' ? activeNavPill : inactiveNavPill
              }`}
            >
              Region Check
            </Link>
          </div>

          {/* Right Action Pills */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 relative z-10">
            <Link 
              href="/history" 
              className={`border px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-[9px] sm:text-[11px] font-bold transition-colors duration-150 whitespace-nowrap ${
                pathname === '/history'
                  ? activeNavPill
                  : 'bg-[#091D1A]/90 border-[#F7D774]/30 text-[#FFFDF5] hover:bg-[#163A34] hover:text-white'
              }`}
            >
              Track Order
            </Link>
            
            <button 
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 bg-gradient-to-r from-[#13352F] via-[#7F1D1D]/85 to-[#B45309]/80 hover:opacity-95 border border-[#F7D774]/50 text-[#FFFDF5] px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-[9px] sm:text-[11px] md:text-xs font-black transition-opacity duration-150 whitespace-nowrap"
            >
              <CleanNavIcon baseName="nav-wallet" alt="Wallet" className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              <span>{user ? `${balance.toLocaleString()} Ks` : '0 Ks'}</span>
            </button>
            
            {user ? (
              <button
                onClick={() => setShowModal(true)}
                className="w-8 h-8 md:w-10 md:h-10 rounded-full overflow-hidden bg-gradient-to-br from-[#DC2626] to-[#F7D774] flex items-center justify-center text-[#071615] font-black text-[10px] md:text-xs border-2 border-[#F7D774]/85 flex-shrink-0 transition-transform duration-150 hover:scale-105"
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
                className="bg-gradient-to-r from-[#DC2626] via-[#B91C1C] to-[#D97706] hover:opacity-95 text-white px-3.5 py-1.5 sm:px-4 sm:py-2 md:px-5 md:py-2 rounded-full text-[9px] sm:text-[11px] md:text-xs font-black transition-opacity duration-150 border border-[#F7D774]/60 whitespace-nowrap"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Quick Nav Pills */}
        <div className="flex md:hidden items-center justify-center gap-2 mt-2.5 overflow-x-auto pb-1 scrollbar-hide">
          <Link
            href="/"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors duration-150 ${
              pathname === '/' ? activeNavPill : 'bg-[#0E2723]/95 text-[#E2F1EC] border border-[#F7D774]/30'
            }`}
          >
            Home
          </Link>
          <Link
            href="/#games"
            onClick={scrollToGames}
            className="px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors duration-150 bg-[#0E2723]/95 text-[#E2F1EC] border border-[#F7D774]/30"
          >
            All Games
          </Link>
          <Link
            href="/check-region"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors duration-150 ${
              pathname === '/check-region' ? activeNavPill : 'bg-[#0E2723]/95 text-[#E2F1EC] border border-[#F7D774]/30'
            }`}
          >
            Region Check
          </Link>
        </div>
      </nav>

      {/* Festive Christmas Announcement Ticker */}
      {pathname === '/' && (
        <div className="mx-auto w-[95%] max-w-4xl z-40 mb-4 mt-1 relative">
          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-center">
            <div className="flex items-center gap-2 bg-[#0E2723]/95 border border-[#F7D774]/35 px-4 py-2.5 rounded-full whitespace-nowrap">
              <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse"></div>
              <span className="text-[#F7D774] text-xs font-extrabold tracking-wide">🎄 Admin online</span>
            </div>

            <div className="flex-1 bg-[#0E2723]/95 border border-[#F7D774]/35 rounded-full overflow-hidden flex items-center px-4 py-2.5 w-full">
              <span className="text-[#F7D774] mr-3 text-sm shrink-0">❄️</span>
              <div className="flex-1 overflow-hidden">
                <div className="pg-ticker-track text-xs text-[#FFFDF5] font-bold tracking-wide">
                  <span className="pr-12">
                    🎅 Merry Christmas &amp; Happy Holidays! &nbsp; • &nbsp; ငွေကြိုဖြည့်စရာမလိုဘဲ ငွေစာရင်းလွှဲပြေစာပြ၍ တိုက်ရိုက်ဝယ်ယူနိုင်ပါသည်။ &nbsp; • &nbsp; Wallet ထဲ ငွေဖြည့်ထားပါက 24 နာရီလုံး Auto Topup စနစ်ဖြင့် စက္ကန့်ပိုင်းအတွင်း ရရှိပါမည်။
                  </span>
                  <span className="pr-12">
                    🎅 Merry Christmas &amp; Happy Holidays! &nbsp; • &nbsp; ငွေကြိုဖြည့်စရာမလိုဘဲ ငွေစာရင်းလွှဲပြေစာပြ၍ တိုက်ရိုက်ဝယ်ယူနိုင်ပါသည်။ &nbsp; • &nbsp; Wallet ထဲ ငွေဖြည့်ထားပါက 24 နာရီလုံး Auto Topup စနစ်ဖြင့် စက္ကန့်ပိုင်းအတွင်း ရရှိပါမည်။
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MY ACCOUNT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#040E0D]/85 px-4">
          <div className="bg-gradient-to-br from-[#0F2A26] via-[#1B2230] to-[#081715] p-6 rounded-3xl border border-[#F7D774]/45 w-full max-w-sm shadow-2xl relative text-white overflow-hidden">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#081816]/85 border border-[#F7D774]/35 text-[#F7D774] hover:text-white flex items-center justify-center text-sm"
            >
              ✕
            </button>
            <h3 className="text-lg font-black bg-gradient-to-r from-[#FFFDF5] to-[#F7D774] bg-clip-text text-transparent mb-4">
              🎄 My Account
            </h3>
            
            {user ? (
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-5 bg-[#081816]/80 p-3.5 rounded-2xl border border-[#F7D774]/25">
                  <div className="w-11 h-11 rounded-full overflow-hidden bg-gradient-to-br from-[#DC2626] to-[#F7D774] flex items-center justify-center text-[#071615] font-black text-sm flex-shrink-0 border-2 border-[#F7D774]/80">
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
                    <p className="text-[#E2F1EC]/70 text-[11px] truncate">{user.email}</p>
                  </div>
                </div>

                <div>
                  <div className="bg-[#081816]/75 border border-[#F7D774]/35 p-5 rounded-2xl mb-5 text-center">
                     <p className="text-[#F7D774] text-[10px] uppercase tracking-widest mb-1 font-bold">Current Balance</p>
                     <p className="text-[#FFFDF5] text-3xl font-black mb-1">{balance.toLocaleString()} <span className="text-sm font-semibold text-emerald-300">Ks</span></p>
                  </div>
                  <div className="flex gap-2.5">
                    <Link
                      href="/wallet"
                      onClick={() => setShowModal(false)}
                      className="flex-1 bg-gradient-to-r from-[#DC2626] to-[#D97706] hover:opacity-95 text-white flex items-center justify-center py-3 rounded-xl text-xs font-black border border-[#F7D774]/50"
                    >
                      Top Up Wallet
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="px-4 bg-[#081816]/90 hover:bg-rose-500/35 border border-[#F7D774]/30 text-[#E2F1EC] hover:text-white text-xs font-bold rounded-xl"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 relative z-10">
                <p className="text-[#E2F1EC]/80 text-xs mb-6 font-medium leading-relaxed">
                  Please log in to check your wallet balance and manage your account.
                </p>
                <Link
                  href="/login"
                  onClick={() => setShowModal(false)}
                  className="block w-full bg-gradient-to-r from-[#DC2626] via-[#B91C1C] to-[#D97706] hover:opacity-95 text-white py-3.5 rounded-xl text-xs font-black border border-[#F7D774]/55"
                >
                  Go to Login Page
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}