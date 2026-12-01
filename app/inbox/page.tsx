'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import BottomNav from '../../components/BottomNav';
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

  // ✨ Exact Palette Pastel 3D Glassmorphism Tokens ✨
  const glassCard =
    'bg-[#FEFDF9]/65 backdrop-blur-2xl border border-[#FEFDF9]/90 rounded-3xl shadow-[0_18px_40px_rgba(131,139,204,0.18),inset_0_1px_2px_rgba(254,253,249,1)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#FADCFE]/65 via-[#FEFDF9]/75 to-[#C7F3F6]/65 backdrop-blur-2xl border border-[#FEFDF9] rounded-3xl shadow-[0_20px_45px_rgba(131,139,204,0.22),inset_0_1px_2px_rgba(254,253,249,1)]';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] hover:opacity-95 text-[#FEFDF9] border border-[#FEFDF9]/75 shadow-[0_12px_28px_rgba(131,139,204,0.42),inset_0_1px_1px_rgba(254,253,249,0.75)]';

  return (
    <main className="min-h-screen pb-28 relative bg-gradient-to-br from-[#FADCFE] via-[#FEFDF9] to-[#C7F3F6] text-[#262A56] font-sans overflow-x-hidden selection:bg-[#B8AEE3]/50">
      
      {/* 🌟 Pastel Ambient Light Orbs (Exact Palette) 🌟 */}
      <div className="fixed -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-[#B8AEE3]/55 blur-[130px] z-0 pointer-events-none"></div>
      <div className="fixed top-[20%] right-[-8%] w-[440px] h-[440px] rounded-full bg-[#A4C6E9]/60 blur-[130px] z-0 pointer-events-none"></div>
      <div className="fixed bottom-[-10%] left-[25%] w-[460px] h-[460px] rounded-full bg-[#C7F3F6]/75 blur-[130px] z-0 pointer-events-none"></div>

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-3xl mx-auto px-4 mt-6 md:mt-10">
          
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6 md:mb-8">
            <div>
              <h1 className="text-2xl md:text-[32px] font-black tracking-tight text-[#262A56]">
                In<span className="text-[#838BCC]">box</span>
              </h1>
              <p className="text-xs md:text-sm text-[#565B89] font-semibold mt-1">
                Your notifications and announcements
              </p>
            </div>
            <div className="bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] border border-[#FEFDF9]/80 text-[#FEFDF9] text-[10px] md:text-xs font-black px-4 py-2 rounded-full shadow-[0_8px_20px_rgba(131,139,204,0.35)]">
              {notifications.length} Messages
            </div>
          </div>

          {/* Body Section */}
          {isLoading ? (
            <div className={`text-center py-14 text-[#565B89] animate-pulse text-sm font-bold ${glassCard}`}>
              Loading messages...
            </div>
          ) : !userEmail ? (
            <div className={`p-8 md:p-12 text-center mt-8 relative overflow-hidden ${glassIridescentCard}`}>
              <div className="w-16 h-16 md:w-20 md:h-20 bg-gradient-to-br from-[#FADCFE] to-[#C7F3F6] border-2 border-[#FEFDF9] rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-[0_12px_25px_rgba(131,139,204,0.25)]">
                <svg className="w-8 h-8 md:w-10 md:h-10 text-[#838BCC]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"></path>
                </svg>
              </div>
              <h2 className="text-lg md:text-xl font-black text-[#262A56] mb-2">Please Login First</h2>
              <p className="text-[#565B89] text-xs md:text-sm font-semibold mb-6 max-w-sm mx-auto leading-relaxed">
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
              <div className="w-16 h-16 bg-gradient-to-br from-[#FADCFE] to-[#C7F3F6] border-2 border-[#FEFDF9] rounded-2xl flex items-center justify-center mb-4 text-2xl shadow-sm">
                📭
              </div>
              <h3 className="text-[#262A56] font-black text-base mb-1">No New Messages</h3>
              <p className="text-[#565B89] font-semibold text-xs">You&apos;re all caught up! Check back later for promos and updates.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {notifications.map((notif) => {
                const isPromo = notif.type === 'promo';
                return (
                  <div
                    key={notif.id}
                    className={`relative p-5 md:p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#A4C6E9] ${
                      isPromo ? glassIridescentCard : glassCard
                    }`}
                  >
                    <div className="flex gap-3.5 md:gap-4 items-start">
                      <div
                        className={`w-11 h-11 md:w-12 md:h-12 rounded-2xl flex items-center justify-center flex-shrink-0 border-2 border-[#FEFDF9] shadow-sm mt-0.5 ${
                          isPromo
                            ? 'bg-gradient-to-br from-[#FADCFE] to-[#B8AEE3]/60 text-[#838BCC]'
                            : 'bg-gradient-to-br from-[#C7F3F6] to-[#A4C6E9]/60 text-[#838BCC]'
                        }`}
                      >
                        {isPromo ? (
                          <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"></path>
                          </svg>
                        ) : (
                          <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                          </svg>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm md:text-base font-black text-[#262A56]">{notif.title}</h3>
                            {isPromo && (
                              <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] text-[#FEFDF9]">
                                Promo
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] md:text-xs text-[#565B89] font-bold">
                            {formatDate(notif.created_at)}
                          </span>
                        </div>
                        <p className="text-xs md:text-sm text-[#494E7A] font-medium leading-relaxed whitespace-pre-wrap">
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