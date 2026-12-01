'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';
import BottomNav from '../../../components/BottomNav';
import CelestialBackground from '../../../components/CelestialBackground';
import { supabase } from '../../../lib/supabase';

export default function AccountSettingsPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarError, setAvatarError] = useState(false);
  const [whatsapp, setWhatsapp] = useState('');
  const [saved, setSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        const userEmail = session.user.email || '';
        const userName = session.user.user_metadata?.full_name || session.user.user_metadata?.name || 'Member';
        const userPic = session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture || '';
        
        setEmail(userEmail);
        setFullName(userName);
        setAvatarUrl(userPic);
        setUsername(session.user.user_metadata?.username || userEmail.split('@')[0] || 'User');
      }
      setIsLoading(false);
    };

    fetchUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setEmail(session.user.email || '');
        setFullName(session.user.user_metadata?.full_name || session.user.user_metadata?.name || 'Member');
        setAvatarUrl(session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture || '');
        setAvatarError(false);
      } else {
        setEmail('');
        setFullName('');
        setUsername('');
        setAvatarUrl('');
      }
    });

    return () => { authListener.subscription.unsubscribe(); };
  }, []);

  const menuItems = [
    { name: 'Home', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6', link: '/' },
    { name: 'Dashboard', icon: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z', link: '/account' },
    { name: 'Payment History', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z', link: '/history' },
    { name: 'Messages', icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z', link: '/inbox' },
    { name: 'Top Up Balance', icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z', link: '/wallet' },
    { name: 'Balance History', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', link: '/history' },
    { name: 'Upgrade Tier', icon: 'M5 10l7-7m0 0l7 7m-7-7v18', link: '#' },
    { name: 'Settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z', link: '/account/settings', active: true },
  ];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const getUserInitials = () => {
    if (fullName) return fullName.substring(0, 2).toUpperCase();
    if (email) return email.substring(0, 2).toUpperCase();
    return 'PG';
  };

  const displayAvatar = !avatarError ? avatarUrl : '';

  const glassCard =
    'bg-[#413C8F]/40 backdrop-blur-xl border border-[#C3A9E0]/30 rounded-3xl shadow-[0_20px_45px_rgba(14,10,48,0.65),inset_0_1px_1px_rgba(195,169,224,0.4)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#C3A9E0]/30 via-[#413C8F]/50 to-[#4C9AB2]/35 backdrop-blur-xl border border-[#C3A9E0]/45 rounded-3xl shadow-[0_22px_50px_rgba(40,30,118,0.55),inset_0_1px_2px_rgba(255,255,255,0.45)]';
  const glassInput =
    'w-full bg-[#191252]/65 border border-[#C3A9E0]/30 rounded-xl px-4 py-3 text-white placeholder-[#C3A9E0]/50 text-sm font-semibold focus:outline-none focus:border-[#4C9AB2] focus:bg-[#191252]/85 focus:ring-2 focus:ring-[#4C9AB2]/35 transition-all';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white border border-[#C3A9E0]/55 shadow-[0_12px_30px_rgba(76,154,178,0.45)]';

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#191252] flex items-center justify-center font-sans relative overflow-hidden">
        <CelestialBackground />
        <div className="relative z-10 px-6 py-3 rounded-full bg-[#413C8F]/50 backdrop-blur-xl border border-[#C3A9E0]/35 text-[#F5F0DC] text-sm font-bold animate-pulse">
          Loading...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pb-28 relative bg-[#191252] text-white font-sans overflow-x-hidden selection:bg-[#C3A9E0]/40">
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-6 flex flex-col md:flex-row gap-6">
          {/* SIDEBAR / MENU LIST */}
          <div className="w-full md:w-64 flex-shrink-0">
            <div className={`overflow-hidden ${glassCard}`}>
              <div className="p-5 flex items-center gap-3.5 border-b border-[#C3A9E0]/20 bg-[#281E76]/50">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#4C9AB2] to-[#C3A9E0] text-[#191252] font-black text-lg border-2 border-[#F5F0DC]/80 shadow-[0_8px_20px_rgba(76,154,178,0.35)] shrink-0">
                  {displayAvatar ? (
                    <img
                      src={displayAvatar}
                      alt="Profile"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={() => setAvatarError(true)}
                    />
                  ) : (
                    <span>{getUserInitials()}</span>
                  )}
                </div>
                <div className="overflow-hidden">
                  <h2 className="text-white font-black text-sm truncate capitalize">{fullName || 'Member'}</h2>
                  <p className="text-[#C3A9E0]/75 font-semibold text-[10px] truncate">{email || 'Not logged in'}</p>
                </div>
              </div>

              <div className="p-3 space-y-1.5">
                {menuItems.map((item, index) => (
                  <Link 
                    key={index} 
                    href={item.link}
                    className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all duration-200 ${
                      item.active 
                        ? 'bg-gradient-to-r from-[#4C9AB2]/75 via-[#413C8F]/80 to-[#C3A9E0]/65 text-white border border-[#C3A9E0]/55 shadow-[0_8px_20px_rgba(76,154,178,0.4)]' 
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

          {/* SETTINGS MAIN CONTENT AREA */}
          <div className="flex-1 space-y-6">
            <div>
              <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-[#F5F0DC] via-white to-[#C3A9E0] bg-clip-text text-transparent mb-1">
                Account Settings
              </h1>
              <p className="text-[#C3A9E0]/80 text-xs font-medium">
                Manage personal info &amp; account security.
              </p>
            </div>

            <div className="flex gap-2 bg-[#281E76]/60 backdrop-blur-xl p-1.5 rounded-2xl border border-[#C3A9E0]/30 w-fit">
              <button 
                onClick={() => setActiveTab('profile')}
                className={`px-5 py-2 rounded-xl text-xs font-black transition-all ${
                  activeTab === 'profile'
                    ? 'bg-gradient-to-r from-[#4C9AB2]/80 via-[#413C8F]/85 to-[#C3A9E0]/70 text-white border border-[#C3A9E0]/60 shadow-[0_6px_18px_rgba(76,154,178,0.4)]'
                    : 'text-[#C3A9E0]/80 hover:text-white'
                }`}
              >
                Profile
              </button>
              <button 
                onClick={() => setActiveTab('security')}
                className={`px-5 py-2 rounded-xl text-xs font-black transition-all ${
                  activeTab === 'security'
                    ? 'bg-gradient-to-r from-[#4C9AB2]/80 via-[#413C8F]/85 to-[#C3A9E0]/70 text-white border border-[#C3A9E0]/60 shadow-[0_6px_18px_rgba(76,154,178,0.4)]'
                    : 'text-[#C3A9E0]/80 hover:text-white'
                }`}
              >
                Security
              </button>
            </div>

            <div className={`p-6 md:p-7 space-y-6 ${glassCard}`}>
              {activeTab === 'profile' ? (
                <form onSubmit={handleSave} className="space-y-6">
                  <div>
                    <h3 className="text-white text-sm font-black mb-1">Profile Information</h3>
                    <p className="text-[#C3A9E0]/70 text-[11px]">Update your personal data.</p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gradient-to-br from-[#4C9AB2] to-[#C3A9E0] flex items-center justify-center text-[#191252] font-black text-2xl border-2 border-[#F5F0DC]/80 shadow-[0_12px_25px_rgba(76,154,178,0.35)]">
                      {displayAvatar ? (
                        <img
                          src={displayAvatar}
                          alt="Profile"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          onError={() => setAvatarError(true)}
                        />
                      ) : (
                        getUserInitials()
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-2">Username</label>
                      <input 
                        type="text" 
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className={glassInput}
                      />
                      <p className="text-[10px] text-[#C3A9E0]/60 mt-1.5">Username cannot be changed.</p>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-2">Full Name</label>
                      <input 
                        type="text" 
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className={glassInput}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-2">Email</label>
                      <div className="relative">
                        <input 
                          type="email" 
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className={`${glassInput} pr-24 opacity-90 cursor-not-allowed`}
                          readOnly
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-emerald-500/25 text-emerald-200 text-[10px] font-black px-2.5 py-1 rounded-lg border border-emerald-400/40">
                          ✓ Verified
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-2">Whatsapp Number</label>
                      <input 
                        type="text" 
                        placeholder="Add via form below"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        className={glassInput}
                      />
                      <p className="text-[10px] text-[#C3A9E0]/60 mt-1.5">OTP will be sent via WhatsApp.</p>
                    </div>
                  </div>

                  <div>
                    <button 
                      type="submit"
                      className={`font-black text-xs uppercase tracking-wider px-6 py-3.5 rounded-xl transition-all hover:-translate-y-0.5 ${
                        saved
                          ? 'bg-emerald-500/30 border border-emerald-300/50 text-emerald-200'
                          : primaryGlassBtn
                      }`}
                    >
                      {saved ? 'Saved Successfully ✓' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-white text-sm font-black">Security Settings</h3>
                  <p className="text-[#C3A9E0]/75 text-xs">Update your password and security credentials.</p>
                  <div className="space-y-4 pt-2">
                    <div>
                      <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-2">Current Password</label>
                      <input type="password" placeholder="••••••••" className={glassInput} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-2">New Password</label>
                      <input type="password" placeholder="••••••••" className={glassInput} />
                    </div>
                    <button className={`font-black text-xs uppercase tracking-wider px-6 py-3.5 rounded-xl transition-all hover:-translate-y-0.5 mt-2 ${primaryGlassBtn}`}>
                      Update Password
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className={`p-6 flex flex-col sm:flex-row items-center justify-between gap-4 ${glassIridescentCard}`}>
              <div>
                <h4 className="text-white font-black text-sm mb-1 flex items-center gap-2">
                  <span className="text-[#8ee3fc]">✈️</span> Telegram
                </h4>
                <p className="text-[#C3A9E0]/85 text-xs">Connect your Telegram to check balance, orders &amp; status from our bot.</p>
              </div>
              <button className={`font-black text-xs uppercase tracking-wider px-5 py-3.5 rounded-xl transition-all hover:-translate-y-0.5 whitespace-nowrap ${primaryGlassBtn}`}>
                Connect Telegram
              </button>
            </div>
          </div>

        </div>
      </div>

      <BottomNav />
    </main>
  );
}