'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '../lib/supabase';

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

  const avatarUrl = !avatarError
    ? user?.user_metadata?.avatar_url || user?.user_metadata?.picture || ''
    : '';

  const glassNavCapsule =
    'bg-[#413C8F]/45 backdrop-blur-xl border border-[#C3A9E0]/35 shadow-[0_20px_45px_rgba(14,10,48,0.65),inset_0_1px_1px_rgba(195,169,224,0.45)]';
  const activeNavPill =
    'bg-gradient-to-r from-[#4C9AB2]/75 via-[#413C8F]/80 to-[#C3A9E0]/65 text-white border border-[#C3A9E0]/55 shadow-[0_8px_20px_rgba(76,154,178,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)]';
  const inactiveNavPill =
    'text-[#C3A9E0]/80 hover:text-white hover:bg-[#C3A9E0]/15 border border-transparent';

  return (
    <>
      <nav className="sticky top-4 mx-auto w-[95%] max-w-6xl z-50 mb-6">
        <div className={`relative rounded-full px-3 py-2 md:px-6 md:py-3 flex items-center justify-between overflow-hidden ${glassNavCapsule}`}>
          <div className="pointer-events-none absolute -left-8 -top-8 w-32 h-32 rounded-full bg-[#C3A9E0]/25 blur-2xl"></div>
          <div className="pointer-events-none absolute -right-8 -bottom-8 w-32 h-32 rounded-full bg-[#4C9AB2]/25 blur-2xl"></div>

          {/* Left Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 relative z-10 group">
             <div className="w-9 h-9 md:w-11 md:h-11 relative rounded-full overflow-hidden border-2 border-[#C3A9E0]/55 bg-[#281E76]/80 shadow-[0_6px_18px_rgba(14,10,48,0.5)] flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                <img 
                  src="/painggyi-logo-clear.png" 
                  alt="PG"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.parentElement!.innerHTML = '<span class="text-[#F5F0DC] font-black text-xs md:text-sm">PG</span>';
                  }}
                />
             </div>
             <span className="hidden sm:inline-block font-black text-xs md:text-sm tracking-wider uppercase bg-gradient-to-r from-[#F5F0DC] via-white to-[#C3A9E0] bg-clip-text text-transparent">
               PAING GYI
             </span>
          </Link>

          {/* Center Desktop Navigation Pills */}
          <div className="hidden md:flex items-center bg-[#191252]/55 backdrop-blur-xl rounded-full p-1 border border-[#C3A9E0]/25 gap-1 relative z-10">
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
                  : 'bg-[#281E76]/65 border-[#C3A9E0]/30 text-[#F5F0DC] hover:bg-[#413C8F] hover:text-white'
              }`}
            >
              Track Order
            </Link>
            
            <button 
              onClick={() => setShowModal(true)}
              className="bg-gradient-to-r from-[#281E76]/85 via-[#413C8F]/85 to-[#4C9AB2]/55 hover:opacity-95 border border-[#C3A9E0]/45 text-[#F5F0DC] px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-[9px] sm:text-[11px] md:text-xs font-black transition-all shadow-[0_6px_18px_rgba(76,154,178,0.28)] whitespace-nowrap"
            >
              💳 {user ? `${balance.toLocaleString()} Ks` : '0 Ks'}
            </button>
            
            {user ? (
              <button
                onClick={() => setShowModal(true)}
                className="w-8 h-8 md:w-10 md:h-10 rounded-full overflow-hidden bg-gradient-to-br from-[#4C9AB2] to-[#C3A9E0] flex items-center justify-center text-[#191252] font-black text-[10px] md:text-xs border-2 border-[#F5F0DC]/80 shadow-[0_8px_18px_rgba(195,169,224,0.4)] flex-shrink-0 hover:scale-105 transition-transform"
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
                className="bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white px-3.5 py-1.5 sm:px-4 sm:py-2 md:px-5 md:py-2 rounded-full text-[9px] sm:text-[11px] md:text-xs font-black transition-all shadow-[0_8px_20px_rgba(76,154,178,0.4)] border border-[#C3A9E0]/55 whitespace-nowrap"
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
              pathname === '/' ? activeNavPill : 'bg-[#413C8F]/50 text-[#C3A9E0] border border-[#C3A9E0]/25'
            }`}
          >
            Home
          </Link>
          <Link
            href="/all-games"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap backdrop-blur-xl transition-all ${
              pathname === '/all-games' ? activeNavPill : 'bg-[#413C8F]/50 text-[#C3A9E0] border border-[#C3A9E0]/25'
            }`}
          >
            All Games
          </Link>
          <Link
            href="/check-region"
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap backdrop-blur-xl transition-all ${
              pathname === '/check-region' ? activeNavPill : 'bg-[#413C8F]/50 text-[#C3A9E0] border border-[#C3A9E0]/25'
            }`}
          >
            Region Check
          </Link>
        </div>
      </nav>

      {/* Home Banner & Live Announcement Bar */}
      {pathname === '/' && (
        <div className="mx-auto w-[95%] max-w-5xl z-40 mb-4 mt-2 relative">
          <div className="w-full mb-6 md:mb-8 rounded-3xl overflow-hidden shadow-[0_22px_50px_rgba(14,10,48,0.75),inset_0_1px_2px_rgba(195,169,224,0.45)] border border-[#C3A9E0]/35 relative group bg-[#413C8F]/35 backdrop-blur-xl">
             <img 
               src="https://via.placeholder.com/1200x400/281E76/F5F0DC?text=PAING+GYI+SHOP+•+CELESTIAL+AUTO+TOPUP" 
               alt="Main Banner" 
               className="w-full h-[150px] sm:h-[200px] md:h-[320px] object-cover transition-transform duration-700 group-hover:scale-105 opacity-95"
             />
             <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#191252]/65 via-transparent to-[#C3A9E0]/10" />

             <button className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-[#281E76]/65 backdrop-blur-xl border border-[#C3A9E0]/40 rounded-full flex items-center justify-center text-[#F5F0DC] hover:bg-[#413C8F] shadow-md transition hidden md:flex font-bold">
               ❮
             </button>
             <button className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-[#281E76]/65 backdrop-blur-xl border border-[#C3A9E0]/40 rounded-full flex items-center justify-center text-[#F5F0DC] hover:bg-[#413C8F] shadow-md transition hidden md:flex font-bold">
               ❯
             </button>
             
             <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 bg-[#191252]/55 backdrop-blur-md px-3 py-1.5 rounded-full border border-[#C3A9E0]/25">
                <div className="w-2 h-2 rounded-full bg-[#4C9AB2] shadow-[0_0_8px_#4C9AB2]"></div>
                <div className="w-2 h-2 rounded-full bg-[#C3A9E0]/40"></div>
                <div className="w-2 h-2 rounded-full bg-[#C3A9E0]/40"></div>
             </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-center mb-4">
            <div className="flex items-center gap-2.5 bg-[#413C8F]/45 backdrop-blur-xl border border-[#C3A9E0]/30 px-4 py-2.5 rounded-full whitespace-nowrap shadow-[0_10px_25px_rgba(14,10,48,0.45)]">
              <div className="w-2.5 h-2.5 bg-[#4C9AB2] rounded-full animate-pulse shadow-[0_0_10px_#4C9AB2]"></div>
              <span className="text-[#F5F0DC] text-xs font-extrabold tracking-wide">Admin online</span>
            </div>

            <div className="flex-1 bg-[#413C8F]/45 backdrop-blur-xl border border-[#C3A9E0]/30 rounded-full overflow-hidden flex items-center px-4 py-2.5 w-full shadow-[0_10px_25px_rgba(14,10,48,0.45)]">
              <span className="text-[#C3A9E0] mr-3 text-sm">✦</span>
              <div 
                className="flex-1 overflow-hidden flex items-center"
                dangerouslySetInnerHTML={{
                  __html: '<marquee scrollamount="4" class="text-xs text-[#F5F0DC] font-bold mt-0.5 tracking-wide">ငွေကြိုဖြည့်စရာမလိုဘဲ ငွေစာရင်းလွှဲပြေစာပြ၍ တိုက်ရိုက်ဝယ်ယူနိုင်ပါသည်။ &nbsp; • &nbsp; Wallet ထဲ ငွေဖြည့်ထားပါက 24 နာရီလုံး အချိန်မရွေး Auto Topup စနစ်ဖြင့် စက္ကန့်ပိုင်းအတွင်း ရရှိပါမည်။</marquee>'
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* MY ACCOUNT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#191252]/80 px-4 backdrop-blur-xl">
          <div className="bg-gradient-to-br from-[#281E76]/95 via-[#413C8F]/90 to-[#191252]/95 backdrop-blur-2xl p-6 rounded-3xl border border-[#C3A9E0]/45 w-full max-w-sm shadow-[0_25px_60px_rgba(14,10,48,0.85),inset_0_1px_2px_rgba(255,255,255,0.4)] relative text-white overflow-hidden">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#191252]/70 border border-[#C3A9E0]/35 text-[#C3A9E0] hover:text-white flex items-center justify-center text-sm transition-all"
            >
              ✕
            </button>
            <h3 className="text-lg font-black bg-gradient-to-r from-[#F5F0DC] to-[#C3A9E0] bg-clip-text text-transparent mb-4">
              My Account
            </h3>
            
            {user ? (
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-5 bg-[#191252]/65 p-3.5 rounded-2xl border border-[#C3A9E0]/25">
                  <div className="w-11 h-11 rounded-full overflow-hidden bg-gradient-to-br from-[#4C9AB2] to-[#C3A9E0] flex items-center justify-center text-[#191252] font-black text-sm flex-shrink-0 border-2 border-[#F5F0DC]/80 shadow-md">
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
                    <p className="text-[#C3A9E0]/75 text-[11px] truncate">{user.email}</p>
                  </div>
                </div>

                <div>
                  <div className="bg-gradient-to-br from-[#4C9AB2]/25 via-[#413C8F]/50 to-[#C3A9E0]/25 border border-[#C3A9E0]/40 p-5 rounded-2xl mb-5 text-center shadow-[0_12px_30px_rgba(14,10,48,0.45)]">
                     <p className="text-[#C3A9E0] text-[10px] uppercase tracking-widest mb-1 font-bold">Current Balance</p>
                     <p className="text-[#F5F0DC] text-3xl font-black mb-1">{balance.toLocaleString()} <span className="text-sm font-semibold text-[#8ee3fc]">Ks</span></p>
                  </div>
                  <div className="flex gap-2.5">
                    <Link
                      href="/wallet"
                      onClick={() => setShowModal(false)}
                      className="flex-1 bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] hover:opacity-95 text-[#191252] flex items-center justify-center py-3 rounded-xl text-xs font-black border border-white/45 shadow-[0_8px_20px_rgba(76,154,178,0.4)] transition-all"
                    >
                      Top Up Wallet
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="px-4 bg-[#191252]/75 hover:bg-rose-500/35 border border-[#C3A9E0]/30 hover:border-rose-400/50 text-[#C3A9E0] hover:text-white text-xs font-bold rounded-xl transition-all"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 relative z-10">
                <p className="text-[#C3A9E0]/80 text-xs mb-6 font-medium leading-relaxed">
                  Please log in to check your wallet balance and manage your account.
                </p>
                <Link
                  href="/login"
                  onClick={() => setShowModal(false)}
                  className="block w-full bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white py-3.5 rounded-xl text-xs font-black border border-[#C3A9E0]/50 shadow-[0_8px_20px_rgba(76,154,178,0.4)] transition-all"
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