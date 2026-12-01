'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import BottomNav from '../../components/BottomNav';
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

  // ==========================================
  // ✨ Exact Palette 3D Glassmorphism Tokens ✨
  // Green: #89BC62 | Cream: #EBEFE0 | Daisy: #DD88C1 | Sky: #407ADD
  // ==========================================
  const glassCard =
    'bg-[#EBEFE0]/70 backdrop-blur-2xl border-2 border-white/90 rounded-3xl shadow-[0_18px_40px_rgba(64,122,221,0.16),inset_0_1px_2px_rgba(255,255,255,1)]';
  const glassSubCard =
    'bg-[#EBEFE0]/60 backdrop-blur-xl border border-white/85 rounded-2xl shadow-[0_10px_25px_rgba(64,122,221,0.12),inset_0_1px_2px_rgba(255,255,255,0.95)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#EBEFE0]/85 via-[#DD88C1]/25 to-[#407ADD]/20 backdrop-blur-2xl border-2 border-white rounded-3xl shadow-[0_20px_45px_rgba(64,122,221,0.2),inset_0_1px_2px_rgba(255,255,255,1)]';

  return (
    <main className="min-h-screen pb-28 relative bg-gradient-to-br from-[#EBEFE0] via-[#407ADD]/15 to-[#DD88C1]/25 text-[#1E293B] font-sans overflow-x-hidden selection:bg-[#DD88C1]/40">
      
      {/* 🌟 3D Ambient Light Orbs (Exact Palette) 🌟 */}
      <div className="fixed -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-[#407ADD]/30 blur-[130px] z-0 pointer-events-none"></div>
      <div className="fixed top-[20%] right-[-8%] w-[440px] h-[440px] rounded-full bg-[#DD88C1]/35 blur-[130px] z-0 pointer-events-none"></div>
      <div className="fixed bottom-[-10%] left-[25%] w-[460px] h-[460px] rounded-full bg-[#89BC62]/30 blur-[130px] z-0 pointer-events-none"></div>

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-6 flex flex-col md:flex-row gap-6">
          
          {/* ==================== SIDEBAR / MENU LIST ==================== */}
          <div className="w-full md:w-64 flex-shrink-0">
            <div className={`overflow-hidden ${glassCard}`}>
              
              {/* Profile Header */}
              <div className="p-5 flex items-center gap-3.5 border-b border-[#407ADD]/15 bg-gradient-to-r from-[#407ADD]/10 via-[#EBEFE0]/50 to-[#DD88C1]/15">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#407ADD] to-[#DD88C1] text-white font-black text-lg border-2 border-white shadow-[0_8px_20px_rgba(64,122,221,0.35)] shrink-0">
                  {userAvatar ? (
                    <img src={userAvatar} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="uppercase">{userName.substring(0, 2)}</span>
                  )}
                </div>
                <div className="overflow-hidden">
                  <h2 className="text-[#1E293B] font-black text-sm truncate capitalize">{userName}</h2>
                  <p className="text-[#475569] font-semibold text-[10px] truncate">{userEmail}</p>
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
                        ? 'bg-gradient-to-r from-[#407ADD] to-[#407ADD]/85 text-white border border-white/70 shadow-[0_8px_20px_rgba(64,122,221,0.35),inset_0_1px_1px_rgba(255,255,255,0.6)]' 
                        : 'text-[#334155] hover:bg-white/70 hover:text-[#407ADD] border border-transparent'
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
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#89BC62]/25 border border-[#89BC62]/50 text-[#2E5A14] text-[10px] font-black uppercase tracking-wider mb-2">
                  <span className="w-2 h-2 rounded-full bg-[#89BC62]"></span> Member Dashboard
                </span>
                <h1 className="text-2xl font-black text-[#1E293B] tracking-tight">
                  Welcome back, <span className="text-[#407ADD] capitalize">{userName}</span>!
                </h1>
              </div>
              <Link
                href="/wallet"
                className="inline-flex items-center justify-center px-5 py-3 rounded-2xl bg-gradient-to-r from-[#89BC62] to-[#74A84D] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider border border-white/80 shadow-[0_10px_22px_rgba(137,188,98,0.4),inset_0_1px_1px_rgba(255,255,255,0.7)] transition-all hover:-translate-y-0.5 shrink-0"
              >
                + Top Up Wallet
              </Link>
            </div>
            
            {/* 4 Stat Glass Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className={`p-5 transition-all hover:-translate-y-0.5 ${glassCard}`}>
                <div className="w-8 h-8 rounded-xl bg-[#407ADD]/15 border border-[#407ADD]/30 flex items-center justify-center text-[#407ADD] text-sm font-black mb-2.5">
                  💳
                </div>
                <p className="text-[#475569] text-[10px] font-black uppercase tracking-wider mb-1">Total Payments</p>
                <p className="text-[#1E293B] text-2xl font-black">0</p>
              </div>

              <div className={`p-5 transition-all hover:-translate-y-0.5 ${glassCard}`}>
                <div className="w-8 h-8 rounded-xl bg-[#89BC62]/20 border border-[#89BC62]/40 flex items-center justify-center text-[#3A6B19] text-sm font-black mb-2.5">
                  💰
                </div>
                <p className="text-[#475569] text-[10px] font-black uppercase tracking-wider mb-1">Total Spent</p>
                <p className="text-[#1E293B] text-2xl font-black">0 <span className="text-xs font-bold text-[#89BC62]">Ks</span></p>
              </div>

              <div className={`p-5 transition-all hover:-translate-y-0.5 ${glassCard}`}>
                <div className="w-8 h-8 rounded-xl bg-[#DD88C1]/25 border border-[#DD88C1]/45 flex items-center justify-center text-[#9D3B7C] text-sm font-black mb-2.5">
                  📊
                </div>
                <p className="text-[#475569] text-[10px] font-black uppercase tracking-wider mb-1">Average / Errors</p>
                <p className="text-[#1E293B] text-2xl font-black">0</p>
              </div>

              <div className={`p-5 transition-all hover:-translate-y-0.5 ${glassCard}`}>
                <div className="w-8 h-8 rounded-xl bg-[#407ADD]/15 border border-[#407ADD]/30 flex items-center justify-center text-[#407ADD] text-sm font-black mb-2.5">
                  ⭐
                </div>
                <p className="text-[#475569] text-[10px] font-black uppercase tracking-wider mb-1">Account Tier</p>
                <p className="text-[#407ADD] text-xl font-black">Standard</p>
              </div>
            </div>

            {/* Recent Transactions Card */}
            <div className={`p-6 mt-6 ${glassCard}`}>
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-[#1E293B] text-sm font-black uppercase tracking-wide">Recent Transactions</h3>
                <Link
                  href="/history"
                  className="px-3.5 py-1.5 rounded-full bg-[#DD88C1]/25 hover:bg-[#DD88C1]/40 border border-[#DD88C1]/50 text-[#7A285E] text-[11px] font-black transition-all"
                >
                  View All →
                </Link>
              </div>
              
              <div className={`p-8 text-center ${glassSubCard}`}>
                 <p className="text-[#475569] font-semibold text-xs">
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