'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import BottomNav from '../../components/BottomNav';
import CelestialBackground from '../../components/CelestialBackground';
import { supabase } from '@/lib/supabase';

export default function AccountPage() {
  // Supabase User Data States
  const [userName, setUserName] = useState('Loading...');
  const [userEmail, setUserEmail] = useState('Loading...');
  const [userAvatar, setUserAvatar] = useState('');

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email || 'No Email');
        const name = user.user_metadata?.full_name || user.email?.split('@')[0] || 'User';
        setUserName(name);
        setUserAvatar(user.user_metadata?.avatar_url || '');
      } else {
        setUserName('Guest');
        setUserEmail('Not logged in');
      }
    };
    fetchUser();
  }, []);

  const menuItems = [
    { name: 'Home', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6', link: '/' },
    { name: 'Dashboard', icon: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z', link: '/account', active: true },
    { name: 'Payment History', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z', link: '/history' },
    { name: 'Messages', icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z', link: '/inbox' },
    { name: 'Top Up Balance', icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z', link: '/wallet' },
    { name: 'Balance History', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', link: '/history' },
    { name: 'Upgrade Tier', icon: 'M5 10l7-7m0 0l7 7m-7-7v18', link: '#' },
    { name: 'Settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z', link: '/account/settings' },
  ];

  // ✨ Celestial Dreams 3D Glassmorphism Tokens ✨
  const glassCard =
    'bg-[#413C8F]/40 backdrop-blur-2xl border border-[#C3A9E0]/30 rounded-3xl shadow-[0_20px_45px_rgba(14,10,48,0.65),inset_0_1px_1px_rgba(195,169,224,0.4)]';
  const glassSubCard =
    'bg-[#281E76]/50 backdrop-blur-xl border border-[#C3A9E0]/25 rounded-2xl shadow-[0_12px_28px_rgba(14,10,48,0.45),inset_0_1px_1px_rgba(195,169,224,0.25)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#C3A9E0]/30 via-[#413C8F]/50 to-[#4C9AB2]/35 backdrop-blur-2xl border border-[#C3A9E0]/45 rounded-3xl shadow-[0_22px_50px_rgba(40,30,118,0.55),inset_0_1px_2px_rgba(255,255,255,0.45)]';

  return (
    <main className="min-h-screen pb-28 relative bg-[#191252] text-white font-sans overflow-x-hidden selection:bg-[#C3A9E0]/40">
      
      {/* 🌟 Animated Shooting Stars, Twinkling Sky & Crescent Moon 🌟 */}
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-6 flex flex-col md:flex-row gap-6">
          
          {/* ==================== SIDEBAR / MENU LIST ==================== */}
          <div className="w-full md:w-64 flex-shrink-0">
            <div className={`overflow-hidden ${glassCard}`}>
              
              {/* Profile Header */}
              <div className="p-5 flex items-center gap-3.5 border-b border-[#C3A9E0]/20 bg-[#281E76]/50">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#4C9AB2] to-[#C3A9E0] text-[#191252] font-black text-lg border-2 border-[#F5F0DC]/80 shadow-[0_8px_20px_rgba(76,154,178,0.35)] shrink-0">
                  {userAvatar ? (
                    <img src={userAvatar} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="uppercase">{userName.substring(0, 2)}</span>
                  )}
                </div>
                <div className="overflow-hidden">
                  <h2 className="text-white font-black text-sm truncate capitalize">{userName}</h2>
                  <p className="text-[#C3A9E0]/75 font-semibold text-[10px] truncate">{userEmail}</p>
                </div>
              </div>

              {/* Navigation Links */}
              <div className="p-3 space-y-1.5">
                {menuItems.map((item, index) => (
                  <Link 
                    key={index} 
                    href={item.link}
                    className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all duration-200 ${
                      item.active 
                        ? 'bg-gradient-to-r from-[#4C9AB2]/75 via-[#413C8F]/80 to-[#C3A9E0]/65 text-white border border-[#C3A9E0]/55 shadow-[0_8px_20px_rgba(76,154,178,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)]' 
                        : 'text-[#C3A9E0]/80 hover:bg-[#C3A9E0]/15 hover:text-white border border-transparent'
                    }`}
                  >
                    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d={item.icon}></path>
                    </svg>
                    {item.name}
                  </Link>
                ))}
              </div>

            </div>
          </div>

          {/* ==================== DASHBOARD CONTENT AREA ==================== */}
          <div className="flex-1 space-y-6">
            
            {/* Welcome Banner Header */}
            <div className={`p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${glassIridescentCard}`}>
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#281E76]/75 border border-[#C3A9E0]/40 text-[#8ee3fc] text-[10px] font-black uppercase tracking-wider mb-2">
                  <span className="w-2 h-2 rounded-full bg-[#4C9AB2] shadow-[0_0_8px_#4C9AB2]"></span> Member Dashboard
                </span>
                <h1 className="text-2xl font-black text-white tracking-tight">
                  Welcome back,{' '}
                  <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent capitalize">
                    {userName}
                  </span>
                  !
                </h1>
              </div>
              <Link
                href="/wallet"
                className="inline-flex items-center justify-center px-5 py-3 rounded-2xl bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider border border-[#C3A9E0]/55 shadow-[0_10px_25px_rgba(76,154,178,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)] transition-all hover:-translate-y-0.5 shrink-0"
              >
                + Top Up Wallet
              </Link>
            </div>
            
            {/* 4 Stat Glass Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className={`p-5 transition-all hover:-translate-y-0.5 ${glassCard}`}>
                <div className="w-8 h-8 rounded-xl bg-[#4C9AB2]/25 border border-[#4C9AB2]/45 flex items-center justify-center text-[#8ee3fc] text-sm font-black mb-2.5">
                  💳
                </div>
                <p className="text-[#C3A9E0]/75 text-[10px] font-black uppercase tracking-wider mb-1">Total Payments</p>
                <p className="text-white text-2xl font-black">0</p>
              </div>

              <div className={`p-5 transition-all hover:-translate-y-0.5 ${glassCard}`}>
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 text-sm font-black mb-2.5">
                  💰
                </div>
                <p className="text-[#C3A9E0]/75 text-[10px] font-black uppercase tracking-wider mb-1">Total Spent</p>
                <p className="text-white text-2xl font-black">0 <span className="text-xs font-bold text-[#8ee3fc]">Ks</span></p>
              </div>

              <div className={`p-5 transition-all hover:-translate-y-0.5 ${glassCard}`}>
                <div className="w-8 h-8 rounded-xl bg-[#C3A9E0]/20 border border-[#C3A9E0]/40 flex items-center justify-center text-[#C3A9E0] text-sm font-black mb-2.5">
                  📊
                </div>
                <p className="text-[#C3A9E0]/75 text-[10px] font-black uppercase tracking-wider mb-1">Average / Errors</p>
                <p className="text-white text-2xl font-black">0</p>
              </div>

              <div className={`p-5 transition-all hover:-translate-y-0.5 ${glassCard}`}>
                <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-200 text-sm font-black mb-2.5">
                  ⭐
                </div>
                <p className="text-[#C3A9E0]/75 text-[10px] font-black uppercase tracking-wider mb-1">Account Tier</p>
                <p className="text-[#F5F0DC] text-xl font-black">Standard</p>
              </div>
            </div>

            {/* Recent Transactions Card */}
            <div className={`p-6 mt-6 ${glassCard}`}>
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-white text-sm font-black uppercase tracking-wide">Recent Transactions</h3>
                <Link
                  href="/history"
                  className="px-3.5 py-1.5 rounded-full bg-[#281E76]/75 hover:bg-[#413C8F] border border-[#C3A9E0]/35 text-[#8ee3fc] text-[11px] font-black transition-all"
                >
                  View All →
                </Link>
              </div>
              
              <div className={`p-8 text-center ${glassSubCard}`}>
                 <p className="text-[#C3A9E0]/75 font-semibold text-xs">
                   No recent transactions found, or try resetting your filters. →
                 </p>
              </div>
            </div>
            
          </div>

        </div>
      </div>

      <BottomNav />
    </main>
  );
}