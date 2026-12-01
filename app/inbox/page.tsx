'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import BottomNav from '../../components/BottomNav';
import CelestialBackground from '../../components/CelestialBackground';
import { supabase } from '../../lib/supabase';

export default function InboxPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    const fetchUserAndNotifs = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) {
        setUserEmail(session.user.email);
      }

      try {
        const { data, error } = await supabase
          .from('announcements')
          .select('*')
          .order('created_at', { ascending: false });
          
        if (!error && data) {
          setNotifications(data);
        }
      } catch (error) {
        console.error("Error fetching announcements:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserAndNotifs();
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // ✨ Celestial Dreams 3D Glassmorphism Tokens ✨
  const glassCard =
    'bg-[#413C8F]/40 backdrop-blur-2xl border border-[#C3A9E0]/30 rounded-3xl shadow-[0_20px_45px_rgba(14,10,48,0.65),inset_0_1px_1px_rgba(195,169,224,0.4)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#C3A9E0]/30 via-[#413C8F]/50 to-[#4C9AB2]/35 backdrop-blur-2xl border border-[#C3A9E0]/45 rounded-3xl shadow-[0_22px_50px_rgba(40,30,118,0.55),inset_0_1px_2px_rgba(255,255,255,0.45)]';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white border border-[#C3A9E0]/55 shadow-[0_12px_30px_rgba(76,154,178,0.45),inset_0_1px_1px_rgba(255,255,255,0.5)]';

  return (
    <main className="min-h-screen pb-28 relative bg-[#191252] text-white font-sans overflow-x-hidden selection:bg-[#C3A9E0]/40">
      
      {/* 🌟 Animated Shooting Stars, Twinkling Sky & Crescent Moon 🌟 */}
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-3xl mx-auto px-4 mt-6 md:mt-10">
          
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6 md:mb-8">
            <div>
              <h1 className="text-2xl md:text-[32px] font-black tracking-tight bg-gradient-to-r from-[#F5F0DC] via-white to-[#C3A9E0] bg-clip-text text-transparent">
                Inbox
              </h1>
              <p className="text-xs md:text-sm text-[#C3A9E0]/80 font-medium mt-1">
                Your notifications and announcements
              </p>
            </div>
            <div className="bg-[#281E76]/75 backdrop-blur-xl border border-[#C3A9E0]/35 text-[#8ee3fc] text-[10px] md:text-xs font-black px-3.5 py-2 md:px-4 md:py-2 rounded-full shadow-[0_10px_25px_rgba(14,10,48,0.45)]">
              {notifications.length} Messages
            </div>
          </div>

          {/* Body Section */}
          {isLoading ? (
            <div className={`text-center py-14 text-[#C3A9E0] animate-pulse text-sm font-bold ${glassCard}`}>
              Loading messages...
            </div>
          ) : !userEmail ? (
            <div className={`p-8 md:p-12 text-center mt-8 relative overflow-hidden ${glassIridescentCard}`}>
              <div className="w-16 h-16 md:w-20 md:h-20 bg-[#281E76]/70 border border-[#C3A9E0]/40 rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-[0_14px_30px_rgba(14,10,48,0.5)]">
                <svg className="w-8 h-8 md:w-10 md:h-10 text-[#8ee3fc]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"></path>
                </svg>
              </div>
              <h2 className="text-lg md:text-xl font-black text-white mb-2">Please Login First</h2>
              <p className="text-[#C3A9E0]/80 text-xs md:text-sm mb-6 max-w-sm mx-auto leading-relaxed">
                You need to login to view your personal inbox and order notifications.
              </p>
              <Link
                href="/login"
                className={`inline-block px-8 py-3.5 rounded-2xl text-xs md:text-sm font-black uppercase tracking-wider transition-all hover:-translate-y-0.5 ${primaryGlassBtn}`}
              >
                Go to Login
              </Link>
            </div>
          ) : notifications.length === 0 ? (
            <div className={`p-14 text-center flex flex-col items-center justify-center ${glassCard}`}>
              <div className="w-16 h-16 bg-[#281E76]/70 border border-[#C3A9E0]/30 rounded-2xl flex items-center justify-center mb-4 text-2xl">
                📭
              </div>
              <h3 className="text-white font-black text-base mb-1">No New Messages</h3>
              <p className="text-[#C3A9E0]/70 text-xs">You&apos;re all caught up! Check back later for promos and updates.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {notifications.map((notif) => {
                const isPromo = notif.type === 'promo';
                return (
                  <div
                    key={notif.id}
                    className={`relative p-5 md:p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C3A9E0]/55 ${
                      isPromo ? glassIridescentCard : glassCard
                    }`}
                  >
                    <div className="flex gap-3.5 md:gap-4 items-start">
                      <div
                        className={`w-11 h-11 md:w-12 md:h-12 rounded-2xl flex items-center justify-center flex-shrink-0 border mt-0.5 ${
                          isPromo
                            ? 'bg-amber-400/20 border-amber-300/40 text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.25)]'
                            : 'bg-[#4C9AB2]/25 border-[#4C9AB2]/45 text-[#8ee3fc] shadow-[0_0_20px_rgba(76,154,178,0.25)]'
                        }`}
                      >
                        {isPromo ? (
                          <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"></path>
                          </svg>
                        ) : (
                          <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                          </svg>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm md:text-base font-black text-white">{notif.title}</h3>
                            {isPromo && (
                              <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-amber-400/25 border border-amber-300/45 text-amber-200">
                                Promo
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] md:text-xs text-[#C3A9E0]/65 font-semibold">
                            {formatDate(notif.created_at)}
                          </span>
                        </div>
                        <p className="text-xs md:text-sm text-[#F5F0DC]/85 leading-relaxed whitespace-pre-wrap">
                          {notif.message}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </div>
      
      <div className="relative z-50">
        <BottomNav />
      </div>
      
    </main>
  );
}