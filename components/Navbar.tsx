'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '../lib/supabase';

export default function Navbar() {
  const [user, setUser] = useState<any>(null); 
  const [balance, setBalance] = useState<number>(0);
  const [showModal, setShowModal] = useState(false);
  
  const pathname = usePathname();

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        if (session.user.email) fetchBalance(session.user.email); 
      }
    };
    getSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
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
      const { data } = await supabase.from('users_wallet').select('balance').eq('email', userEmail).single();
      if (data) setBalance(data.balance);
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

  // ✨ 3D Glassmorphism Style Tokens ✨
  const glassNavCapsule =
    'bg-white/[0.06] backdrop-blur-2xl border border-white/25 shadow-[0_20px_45px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.4)]';
  const activeNavPill =
    'bg-gradient-to-r from-indigo-500/65 via-purple-500/55 to-pink-500/55 text-white border border-white/40 shadow-[0_8px_20px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.55)]';
  const inactiveNavPill =
    'text-white/70 hover:text-white hover:bg-white/[0.08] border border-transparent';

  return (
    <>
      <nav className="sticky top-4 mx-auto w-[95%] max-w-6xl z-50 mb-6">
        
        {/* Main 3D Glass Navbar Capsule */}
        <div className={`relative rounded-full px-3 py-2 md:px-6 md:py-3 flex items-center justify-between overflow-hidden ${glassNavCapsule}`}>
          
          {/* Subtle Ambient Specular Glow inside Navbar */}
          <div className="pointer-events-none absolute -left-10 -top-10 w-36 h-36 rounded-full bg-indigo-500/25 blur-2xl"></div>
          <div className="pointer-events-none absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-purple-500/25 blur-2xl"></div>

          {/* Left Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 relative z-10 group">
             <div className="w-9 h-9 md:w-11 md:h-11 relative rounded-full overflow-hidden border border-white/40 bg-white/10 shadow-[0_6px_18px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.5)] flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                <img 
                  src="/painggyi-logo-clear.png" 
                  alt="PG"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.parentElement!.innerHTML = '<span class="text-indigo-200 font-black text-xs md:text-sm">PG</span>';
                  }}
                />
             </div>
             <span className="hidden sm:inline-block font-black text-xs md:text-sm tracking-wider uppercase bg-gradient-to-r from-white via-indigo-100 to-purple-200 bg-clip-text text-transparent">
               PAING GYI
             </span>
          </Link>

          {/* Center Desktop Navigation Pills */}
          <div className="hidden md:flex items-center bg-white/[0.04] backdrop-blur-xl rounded-full p-1 border border-white/15 gap-1 relative z-10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)]">
            <Link 
              href="/" 
              className={`px-4 py-2 rounded-full text-[13px] font-bold transition-all duration-300 ${
                pathname === '/' ? activeNavPill : inactiveNavPill
              }`}
            >
              Home
            </Link>
            
            <Link 
              href="/all-games" 
              className={`px-4 py-2 rounded-full text-[13px] font-bold transition-all duration-300 ${
                pathname === '/all-games' ? activeNavPill : inactiveNavPill
              }`}
            >
              All Games
            </Link>
            
            <Link 
              href="/check-region" 
              className={`px-4 py-2 rounded-full text-[13px] font-bold transition-all duration-300 whitespace-nowrap ${
                pathname === '/check-region' ? activeNavPill : inactiveNavPill
              }`}
            >
               Region Check
            </Link>
          </div>

          {/* Right Action Pills (Track Order, Wallet Balance, Sign In / Profile) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 relative z-10">
            <Link 
              href="/history" 
              className={`border px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-[9px] sm:text-[11px] font-bold transition-all whitespace-nowrap ${
                pathname === '/history'
                  ? activeNavPill
                  : 'bg-white/[0.07] border-white/20 text-white/85 hover:bg-white/[0.15] hover:text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]'
              }`}
            >
              Track Order
            </Link>
            
            <button 
              onClick={() => setShowModal(true)}
              className="bg-gradient-to-r from-indigo-500/35 via-purple-500/30 to-amber-500/25 hover:from-indigo-500/50 hover:to-purple-500/50 border border-white/30 text-white px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-[9px] sm:text-[11px] md:text-xs font-black transition-all shadow-[0_6px_18px_rgba(99,102,241,0.25),inset_0_1px_1px_rgba(255,255,255,0.4)] whitespace-nowrap"
            >
              💳 {user ? `${balance.toLocaleString()} Ks` : '0 Ks'}
            </button>
            
            {user ? (
              <button
                onClick={() => setShowModal(true)}
                className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white font-black text-[10px] md:text-xs border border-white/45 shadow-[0_8px_20px_rgba(168,85,247,0.45),inset_0_1px_1px_rgba(255,255,255,0.6)] flex-shrink-0 hover:scale-105 transition-transform"
              >
                {getUserInitials(user.user_metadata?.full_name, user.email)}
              </button>
            ) : (
              <Link
                href="/login"
                className="bg-gradient-to-r from-indigo-500/85 via-purple-500/85 to-pink-500/80 hover:from-indigo-500 hover:to-pink-500 text-white px-3.5 py-1.5 sm:px-4 sm:py-2 md:px-5 md:py-2 rounded-full text-[9px] sm:text-[11px] md:text-xs font-black transition-all shadow-[0_8px_22px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)] border border-white/35 whitespace-nowrap"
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
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap backdrop-blur-xl transition-all ${
              pathname === '/' ? activeNavPill : 'bg-white/[0.06] text-white/70 border border-white/15'
            }`}
          >
            Home
          </Link>
          <Link
            href="/all-games"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap backdrop-blur-xl transition-all ${
              pathname === '/all-games' ? activeNavPill : 'bg-white/[0.06] text-white/70 border border-white/15'
            }`}
          >
            All Games
          </Link>
          <Link
            href="/check-region"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap backdrop-blur-xl transition-all ${
              pathname === '/check-region' ? activeNavPill : 'bg-white/[0.06] text-white/70 border border-white/15'
            }`}
          >
            Region Check
          </Link>
        </div>
      </nav>

      {/* ==================== Home Banner & Live Announcement Bar ==================== */}
      {pathname === '/' && (
        <div className="mx-auto w-[95%] max-w-5xl z-40 mb-4 mt-2 relative">
          
          {/* 3D Glass Banner Container */}
          <div className="w-full mb-6 md:mb-8 rounded-3xl overflow-hidden shadow-[0_22px_50px_rgba(0,0,0,0.75),inset_0_1px_2px_rgba(255,255,255,0.4)] border border-white/25 relative group bg-white/[0.04] backdrop-blur-xl">
             <img 
               src="https://via.placeholder.com/1200x400/131326/a5b4fc?text=PAING+GYI+SHOP+•+3D+AUTO+TOPUP" 
               alt="Main Banner" 
               className="w-full h-[150px] sm:h-[200px] md:h-[320px] object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
             />
             <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06060c]/60 via-transparent to-white/10" />

             <button className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-white/10 backdrop-blur-xl border border-white/30 rounded-full flex items-center justify-center text-white hover:bg-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] transition hidden md:flex font-bold">
               ❮
             </button>
             <button className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-white/10 backdrop-blur-xl border border-white/30 rounded-full flex items-center justify-center text-white hover:bg-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] transition hidden md:flex font-bold">
               ❯
             </button>
             
             <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 bg-black/30 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/15">
                <div className="w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_8px_#818cf8]"></div>
                <div className="w-2 h-2 rounded-full bg-white/35"></div>
                <div className="w-2 h-2 rounded-full bg-white/35"></div>
             </div>
          </div>

          {/* Admin Online + Marquee Bar (3D Glass) */}
          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-center mb-4">
            <div className="flex items-center gap-2.5 bg-white/[0.06] backdrop-blur-2xl border border-white/20 px-4 py-2.5 rounded-full whitespace-nowrap shadow-[0_10px_25px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.3)]">
              <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_10px_#34d399]"></div>
              <span className="text-white/90 text-xs font-extrabold tracking-wide">Admin online</span>
            </div>

            <div className="flex-1 bg-white/[0.06] backdrop-blur-2xl border border-white/20 rounded-full overflow-hidden flex items-center px-4 py-2.5 w-full shadow-[0_10px_25px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.3)]">
              <span className="text-indigo-300 mr-3 text-sm">📢</span>
              <div 
                className="flex-1 overflow-hidden flex items-center"
                dangerouslySetInnerHTML={{
                  __html: '<marquee scrollamount="4" class="text-xs text-white/85 font-bold mt-0.5 tracking-wide">ငွေကြိုဖြည့်စရာမလိုဘဲ ငွေစာရင်းလွှဲပြေစာပြ၍ တိုက်ရိုက်ဝယ်ယူနိုင်ပါသည်။ &nbsp; • &nbsp; Wallet ထဲ ငွေဖြည့်ထားပါက 24 နာရီလုံး အချိန်မရွေး Auto Topup စနစ်ဖြင့် စက္ကန့်ပိုင်းအတွင်း ရရှိပါမည်။</marquee>'
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3D GLASS MY ACCOUNT MODAL ==================== */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#06060c]/75 px-4 backdrop-blur-xl">
          <div className="bg-[#0e0e1a]/90 backdrop-blur-2xl p-6 rounded-3xl border border-white/25 w-full max-w-sm shadow-[0_25px_60px_rgba(0,0,0,0.85),inset_0_1px_2px_rgba(255,255,255,0.4)] relative text-white overflow-hidden">
            {/* Ambient Glow inside Modal */}
            <div className="pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full bg-indigo-500/30 blur-3xl"></div>
            <div className="pointer-events-none absolute -bottom-16 -left-16 w-40 h-40 rounded-full bg-purple-500/25 blur-3xl"></div>

            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 border border-white/20 text-white/70 hover:text-white hover:bg-white/20 flex items-center justify-center text-sm transition-all"
            >
              ✕
            </button>
            <h3 className="text-lg font-black bg-gradient-to-r from-white to-indigo-200 bg-clip-text text-transparent mb-4">
              My Account
            </h3>
            
            {user ? (
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-5 bg-white/[0.05] p-3.5 rounded-2xl border border-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white font-black text-sm flex-shrink-0 border border-white/40 shadow-md">
                    {getUserInitials(user.user_metadata?.full_name, user.email)}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-white text-sm font-bold truncate">{user.user_metadata?.full_name || 'Member'}</p>
                    <p className="text-white/50 text-[11px] truncate">{user.email}</p>
                  </div>
                </div>

                <div>
                  <div className="bg-gradient-to-br from-indigo-500/25 via-purple-500/20 to-amber-500/15 border border-white/30 p-5 rounded-2xl mb-5 text-center shadow-[0_12px_30px_rgba(99,102,241,0.25),inset_0_1px_1px_rgba(255,255,255,0.4)]">
                     <p className="text-indigo-200 text-[10px] uppercase tracking-widest mb-1 font-bold">Current Balance</p>
                     <p className="text-white text-3xl font-black mb-1">{balance.toLocaleString()} <span className="text-sm font-semibold text-white/70">Ks</span></p>
                  </div>
                  <div className="flex gap-2.5">
                    <Link
                      href="/wallet"
                      onClick={() => setShowModal(false)}
                      className="flex-1 bg-gradient-to-r from-indigo-500/85 via-purple-500/85 to-pink-500/80 hover:from-indigo-500 hover:to-pink-500 text-white flex items-center justify-center py-3 rounded-xl text-xs font-black border border-white/35 shadow-[0_8px_20px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)] transition-all"
                    >
                      Top Up Wallet
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="px-4 bg-white/[0.08] hover:bg-rose-500/30 border border-white/20 hover:border-rose-400/40 text-white/80 hover:text-white text-xs font-bold rounded-xl transition-all"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 relative z-10">
                <p className="text-white/60 text-xs mb-6 font-medium leading-relaxed">
                  Please log in to check your wallet balance and manage your account.
                </p>
                <Link
                  href="/login"
                  onClick={() => setShowModal(false)}
                  className="block w-full bg-gradient-to-r from-indigo-500/85 via-purple-500/85 to-pink-500/80 hover:from-indigo-500 hover:to-pink-500 text-white py-3.5 rounded-xl text-xs font-black border border-white/35 shadow-[0_8px_20px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)] transition-all"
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