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

  // ✨ Exact Palette Pastel 3D Glass Tokens ✨
  const glassNavCapsule =
    'bg-[#FEFDF9]/70 backdrop-blur-2xl border border-[#FEFDF9] shadow-[0_14px_35px_rgba(131,139,204,0.22),inset_0_1px_2px_rgba(254,253,249,1)]';
  const activeNavPill =
    'bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] text-[#FEFDF9] border border-[#FEFDF9]/70 shadow-[0_8px_18px_rgba(131,139,204,0.38),inset_0_1px_1px_rgba(254,253,249,0.7)]';
  const inactiveNavPill =
    'text-[#3B4070] hover:text-[#838BCC] hover:bg-[#FEFDF9]/80 border border-transparent';

  return (
    <>
      <nav className="sticky top-4 mx-auto w-[95%] max-w-6xl z-50 mb-6">
        
        {/* Main Pastel 3D Glass Capsule */}
        <div className={`relative rounded-full px-3 py-2 md:px-6 md:py-3 flex items-center justify-between overflow-hidden ${glassNavCapsule}`}>
          
          {/* Pastel Specular Highlights */}
          <div className="pointer-events-none absolute -left-8 -top-8 w-32 h-32 rounded-full bg-[#FADCFE]/70 blur-2xl"></div>
          <div className="pointer-events-none absolute -right-8 -bottom-8 w-32 h-32 rounded-full bg-[#C7F3F6]/70 blur-2xl"></div>

          {/* Left Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 relative z-10 group">
             <div className="w-9 h-9 md:w-11 md:h-11 relative rounded-full overflow-hidden border-2 border-[#FEFDF9] bg-[#B8AEE3]/30 shadow-[0_6px_16px_rgba(131,139,204,0.3)] flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                <img 
                  src="/painggyi-logo-clear.png" 
                  alt="PG"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.parentElement!.innerHTML = '<span class="text-[#838BCC] font-black text-xs md:text-sm">PG</span>';
                  }}
                />
             </div>
             <span className="hidden sm:inline-block font-black text-xs md:text-sm tracking-wider uppercase text-[#262A56]">
               PAING <span className="text-[#838BCC]">GYI</span>
             </span>
          </Link>

          {/* Center Desktop Navigation Pills */}
          <div className="hidden md:flex items-center bg-[#A4C6E9]/20 backdrop-blur-xl rounded-full p-1 border border-[#FEFDF9]/85 gap-1 relative z-10 shadow-[inset_0_1px_2px_rgba(131,139,204,0.12)]">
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

          {/* Right Action Pills */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 relative z-10">
            <Link 
              href="/history" 
              className={`border px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-[9px] sm:text-[11px] font-bold transition-all whitespace-nowrap ${
                pathname === '/history'
                  ? activeNavPill
                  : 'bg-[#FEFDF9]/80 border-[#A4C6E9]/50 text-[#262A56] hover:bg-[#FEFDF9] hover:text-[#838BCC] shadow-sm'
              }`}
            >
              Track Order
            </Link>
            
            <button 
              onClick={() => setShowModal(true)}
              className="bg-gradient-to-r from-[#FADCFE]/90 via-[#FEFDF9]/90 to-[#C7F3F6]/90 hover:from-[#FADCFE] hover:to-[#C7F3F6] border border-[#FEFDF9] text-[#262A56] px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-[9px] sm:text-[11px] md:text-xs font-black transition-all shadow-[0_6px_16px_rgba(131,139,204,0.2)] whitespace-nowrap"
            >
              💳 {user ? `${balance.toLocaleString()} Ks` : '0 Ks'}
            </button>
            
            {user ? (
              <button
                onClick={() => setShowModal(true)}
                className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gradient-to-br from-[#838BCC] to-[#B8AEE3] flex items-center justify-center text-[#FEFDF9] font-black text-[10px] md:text-xs border-2 border-[#FEFDF9] shadow-[0_8px_18px_rgba(131,139,204,0.4)] flex-shrink-0 hover:scale-105 transition-transform"
              >
                {getUserInitials(user.user_metadata?.full_name, user.email)}
              </button>
            ) : (
              <Link
                href="/login"
                className="bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] hover:opacity-95 text-[#FEFDF9] px-3.5 py-1.5 sm:px-4 sm:py-2 md:px-5 md:py-2 rounded-full text-[9px] sm:text-[11px] md:text-xs font-black transition-all shadow-[0_8px_20px_rgba(131,139,204,0.4)] border border-[#FEFDF9]/70 whitespace-nowrap"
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
              pathname === '/' ? activeNavPill : 'bg-[#FEFDF9]/70 text-[#3B4070] border border-[#FEFDF9]'
            }`}
          >
            Home
          </Link>
          <Link
            href="/all-games"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap backdrop-blur-xl transition-all ${
              pathname === '/all-games' ? activeNavPill : 'bg-[#FEFDF9]/70 text-[#3B4070] border border-[#FEFDF9]'
            }`}
          >
            All Games
          </Link>
          <Link
            href="/check-region"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap backdrop-blur-xl transition-all ${
              pathname === '/check-region' ? activeNavPill : 'bg-[#FEFDF9]/70 text-[#3B4070] border border-[#FEFDF9]'
            }`}
          >
            Region Check
          </Link>
        </div>
      </nav>

      {/* ==================== Home Banner & Live Announcement Bar ==================== */}
      {pathname === '/' && (
        <div className="mx-auto w-[95%] max-w-5xl z-40 mb-4 mt-2 relative">
          
          {/* 3D Pastel Glass Banner Container */}
          <div className="w-full mb-6 md:mb-8 rounded-3xl overflow-hidden shadow-[0_20px_45px_rgba(131,139,204,0.25),inset_0_1px_2px_rgba(254,253,249,1)] border-2 border-[#FEFDF9] relative group bg-[#FEFDF9]/60 backdrop-blur-xl">
             <img 
               src="https://via.placeholder.com/1200x400/838BCC/FEFDF9?text=PAING+GYI+SHOP+•+AUTO+TOPUP" 
               alt="Main Banner" 
               className="w-full h-[150px] sm:h-[200px] md:h-[320px] object-cover transition-transform duration-700 group-hover:scale-105"
             />

             <button className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-[#FEFDF9]/70 backdrop-blur-xl border border-[#FEFDF9] rounded-full flex items-center justify-center text-[#838BCC] hover:bg-[#FEFDF9] shadow-md transition hidden md:flex font-bold">
               ❮
             </button>
             <button className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-[#FEFDF9]/70 backdrop-blur-xl border border-[#FEFDF9] rounded-full flex items-center justify-center text-[#838BCC] hover:bg-[#FEFDF9] shadow-md transition hidden md:flex font-bold">
               ❯
             </button>
             
             <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 bg-[#FEFDF9]/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-[#FEFDF9]">
                <div className="w-2 h-2 rounded-full bg-[#838BCC]"></div>
                <div className="w-2 h-2 rounded-full bg-[#838BCC]/35"></div>
                <div className="w-2 h-2 rounded-full bg-[#838BCC]/35"></div>
             </div>
          </div>

          {/* Admin Online + Marquee Bar */}
          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-center mb-4">
            <div className="flex items-center gap-2.5 bg-[#FEFDF9]/70 backdrop-blur-2xl border border-[#FEFDF9] px-4 py-2.5 rounded-full whitespace-nowrap shadow-[0_10px_24px_rgba(131,139,204,0.16),inset_0_1px_1px_rgba(254,253,249,1)]">
              <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_#34d399]"></div>
              <span className="text-[#262A56] text-xs font-extrabold tracking-wide">Admin online</span>
            </div>

            <div className="flex-1 bg-[#FEFDF9]/70 backdrop-blur-2xl border border-[#FEFDF9] rounded-full overflow-hidden flex items-center px-4 py-2.5 w-full shadow-[0_10px_24px_rgba(131,139,204,0.16),inset_0_1px_1px_rgba(254,253,249,1)]">
              <span className="text-[#838BCC] mr-3 text-sm">📢</span>
              <div 
                className="flex-1 overflow-hidden flex items-center"
                dangerouslySetInnerHTML={{
                  __html: '<marquee scrollamount="4" class="text-xs text-[#262A56] font-bold mt-0.5 tracking-wide">ငွေကြိုဖြည့်စရာမလိုဘဲ ငွေစာရင်းလွှဲပြေစာပြ၍ တိုက်ရိုက်ဝယ်ယူနိုင်ပါသည်။ &nbsp; • &nbsp; Wallet ထဲ ငွေဖြည့်ထားပါက 24 နာရီလုံး အချိန်မရွေး Auto Topup စနစ်ဖြင့် စက္ကန့်ပိုင်းအတွင်း ရရှိပါမည်။</marquee>'
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== PASTEL 3D GLASS MY ACCOUNT MODAL ==================== */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#262A56]/35 px-4 backdrop-blur-md">
          <div className="bg-gradient-to-br from-[#FEFDF9]/95 via-[#FADCFE]/60 to-[#C7F3F6]/60 backdrop-blur-2xl p-6 rounded-3xl border-2 border-[#FEFDF9] w-full max-w-sm shadow-[0_25px_60px_rgba(131,139,204,0.38),inset_0_1px_2px_rgba(254,253,249,1)] relative text-[#262A56] overflow-hidden">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#FEFDF9]/80 border border-[#A4C6E9]/40 text-[#565B89] hover:text-[#262A56] flex items-center justify-center text-sm font-bold transition-all"
            >
              ✕
            </button>
            <h3 className="text-lg font-black text-[#262A56] mb-4">My Account</h3>
            
            {user ? (
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-5 bg-[#FEFDF9]/75 p-3.5 rounded-2xl border border-[#FEFDF9] shadow-sm">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#838BCC] to-[#B8AEE3] flex items-center justify-center text-[#FEFDF9] font-black text-sm flex-shrink-0 border-2 border-[#FEFDF9] shadow-md">
                    {getUserInitials(user.user_metadata?.full_name, user.email)}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-[#262A56] text-sm font-black truncate">{user.user_metadata?.full_name || 'Member'}</p>
                    <p className="text-[#565B89] text-[11px] font-medium truncate">{user.email}</p>
                  </div>
                </div>

                <div>
                  <div className="bg-[#FEFDF9]/80 border border-[#FEFDF9] p-5 rounded-2xl mb-5 text-center shadow-[0_10px_25px_rgba(131,139,204,0.16)]">
                     <p className="text-[#838BCC] text-[10px] uppercase tracking-widest mb-1 font-black">Current Balance</p>
                     <p className="text-[#262A56] text-3xl font-black mb-1">{balance.toLocaleString()} <span className="text-sm font-bold text-[#838BCC]">Ks</span></p>
                  </div>
                  <div className="flex gap-2.5">
                    <Link
                      href="/wallet"
                      onClick={() => setShowModal(false)}
                      className="flex-1 bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] hover:opacity-95 text-[#FEFDF9] flex items-center justify-center py-3 rounded-xl text-xs font-black border border-[#FEFDF9]/70 shadow-[0_8px_20px_rgba(131,139,204,0.4)] transition-all"
                    >
                      Top Up Wallet
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="px-4 bg-[#FEFDF9]/85 hover:bg-[#FADCFE] border border-[#A4C6E9]/50 text-[#565B89] hover:text-[#262A56] text-xs font-bold rounded-xl transition-all"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 relative z-10">
                <p className="text-[#565B89] text-xs mb-6 font-semibold leading-relaxed">
                  Please log in to check your wallet balance and manage your account.
                </p>
                <Link
                  href="/login"
                  onClick={() => setShowModal(false)}
                  className="block w-full bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] hover:opacity-95 text-[#FEFDF9] py-3.5 rounded-xl text-xs font-black border border-[#FEFDF9]/70 shadow-[0_8px_20px_rgba(131,139,204,0.4)] transition-all"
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