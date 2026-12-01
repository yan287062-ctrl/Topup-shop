'use client';

import { useState, useEffect, useRef } from 'react';
import Navbar from '../../components/Navbar';
import BottomNav from '../../components/BottomNav';
import Link from 'next/link';

export default function CheckRegionPage() {
  const [userId, setUserId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [isCheckingId, setIsCheckingId] = useState(false);
  const [idCheckResult, setIdCheckResult] = useState<{ status: 'idle' | 'success' | 'error', name: string, region: string, flag: string }>({ status: 'idle', name: '', region: '', flag: '' });
  
  const checkTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setIdCheckResult({ status: 'idle', name: '', region: '', flag: '' });

    if (userId.trim() && zoneId.trim()) {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
      setIsCheckingId(true);

      checkTimeoutRef.current = setTimeout(async () => {
        try {
          const response = await fetch(`https://api.isan.eu.org/nickname/ml?id=${userId}&zone=${zoneId}`);
          if (!response.ok) throw new Error('API Error');
          
          const data = await response.json();
          
          if (!data.name || data.name === "User not found" || data.error) {
            setIdCheckResult({ status: 'error', name: '', region: '', flag: '' });
          } else {
            const flagMap: Record<string, string> = { "MM": "🇲🇲", "ID": "🇮🇩", "PH": "🇵🇭", "MY": "🇲🇾", "SG": "🇸🇬", "TH": "🇹🇭", "VN": "🇻🇳", "GLOBAL": "🌐" };
            const regionCode = data.region?.toUpperCase() || "GLOBAL";
            const emoji = flagMap[regionCode] || "🌐";
            
            setIdCheckResult({ 
              status: 'success', 
              name: data.name, 
              region: regionCode,
              flag: emoji
            });
          }
        } catch (error) {
          setIdCheckResult({ status: 'error', name: '', region: '', flag: '' });
        } finally {
          setIsCheckingId(false);
        }
      }, 1000); 
    } else {
      setIsCheckingId(false);
    }

    return () => {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
    };
  }, [userId, zoneId]);

  // ==========================================
  // ✨ 3D Glassmorphism Reusable Style Tokens ✨
  // ==========================================
  const glassCard =
    'bg-white/[0.06] backdrop-blur-2xl border border-white/20 rounded-3xl shadow-[0_20px_45px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.35)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-indigo-500/30 via-purple-500/20 to-amber-500/20 backdrop-blur-2xl border border-white/35 rounded-3xl shadow-[0_22px_50px_rgba(99,102,241,0.35),inset_0_1px_2px_rgba(255,255,255,0.5)]';
  const glassInput =
    'w-full bg-white/[0.07] border border-white/20 rounded-xl px-4 py-3.5 text-white placeholder-white/40 text-sm font-semibold focus:outline-none focus:border-indigo-400 focus:bg-white/[0.11] focus:ring-2 focus:ring-indigo-400/30 transition-all shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]';
  const primaryGlassBtn =
    'bg-gradient-to-r from-indigo-500/90 via-purple-500/90 to-pink-500/85 hover:from-indigo-500 hover:to-pink-500 text-white border border-white/40 shadow-[0_10px_25px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)]';

  return (
    <main className="min-h-screen pb-28 relative bg-[#06060c] text-white font-sans overflow-x-hidden selection:bg-indigo-500/40">
      
      {/* 🌟 3D Ambient Light Orbs (Behind Glass Layers) 🌟 */}
      <div className="fixed -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-indigo-600/30 blur-[140px] z-0 pointer-events-none"></div>
      <div className="fixed top-[20%] right-[-8%] w-[420px] h-[420px] rounded-full bg-purple-600/25 blur-[140px] z-0 pointer-events-none"></div>
      <div className="fixed bottom-[-10%] left-[25%] w-[440px] h-[440px] rounded-full bg-amber-500/15 blur-[140px] z-0 pointer-events-none"></div>

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-3xl mx-auto px-4 mt-6 md:mt-10 text-center">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.08] backdrop-blur-xl text-indigo-200 text-xs font-black tracking-wide mb-4 border border-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]">
            <span>🎯</span> Official API Check
          </span>
          <h1 className="text-3xl md:text-4xl font-black text-white mb-3 tracking-tight">
            MLBB{' '}
            <span className="bg-gradient-to-r from-indigo-300 via-purple-300 to-amber-200 bg-clip-text text-transparent italic">
              Region Checker
            </span>
          </h1>
          <p className="text-white/60 text-xs md:text-sm mb-8 max-w-lg mx-auto leading-relaxed">
            Check your Mobile Legends account&apos;s region &amp; nickname using just the User ID and Server (Zone) ID. Data comes straight from the official server.
          </p>

          {/* ==================== 3D GLASS CHECKER BOX ==================== */}
          <div className={`p-6 md:p-8 mb-8 text-left relative overflow-hidden ${glassIridescentCard}`}>
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="w-full sm:w-1/2">
                <label className="text-[10px] font-bold text-white/75 mb-2 block uppercase tracking-wider">User ID</label>
                <input 
                  type="text" 
                  placeholder="e.g. 123456789" 
                  className={glassInput} 
                  value={userId} 
                  onChange={(e) => setUserId(e.target.value)} 
                />
              </div>
              <div className="w-full sm:w-1/2">
                <label className="text-[10px] font-bold text-white/75 mb-2 block uppercase tracking-wider">Server (Zone) ID</label>
                <input 
                  type="text" 
                  placeholder="e.g. 1234" 
                  className={glassInput} 
                  value={zoneId} 
                  onChange={(e) => setZoneId(e.target.value)} 
                />
              </div>
            </div>

            {/* 🌟 Auto Checking Indicator 🌟 */}
            {isCheckingId && (
              <div className="w-full p-5 rounded-2xl border border-indigo-300/30 bg-indigo-500/15 backdrop-blur-xl flex flex-col items-center justify-center gap-2.5 text-indigo-200 text-xs font-bold h-28 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]">
                 <svg className="animate-spin h-6 w-6 text-indigo-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                 Checking Account Info...
              </div>
            )}

            {/* 🌟 Result Box 🌟 */}
            {!isCheckingId && idCheckResult.status !== 'idle' && (
              <div className={`w-full p-5 rounded-2xl border backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] ${idCheckResult.status === 'success' ? 'bg-emerald-500/15 border-emerald-400/40' : 'bg-rose-500/15 border-rose-400/40'}`}>
                {idCheckResult.status === 'success' ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <span className="text-4xl drop-shadow-lg">{idCheckResult.flag}</span>
                      <div className="flex flex-col">
                        <span className="text-white font-black text-lg">{idCheckResult.name}</span>
                        <span className="text-emerald-300 text-xs font-black uppercase tracking-wider">{idCheckResult.region}</span>
                      </div>
                    </div>
                    <span className="bg-emerald-500/30 border border-emerald-300/45 text-emerald-200 text-[10px] font-black px-3.5 py-1.5 rounded-full flex items-center gap-1 shadow-[0_0_15px_rgba(52,211,153,0.3)] shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg> VALID
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">❌</span>
                      <span className="text-rose-300 font-black text-base">Account not found</span>
                    </div>
                    <span className="bg-rose-500/30 border border-rose-300/45 text-rose-200 text-[10px] font-black px-3.5 py-1.5 rounded-full flex items-center gap-1 shadow-[0_0_15px_rgba(244,63,94,0.3)] shrink-0">
                      INVALID
                    </span>
                  </div>
                )}
                
                <div className="flex justify-between items-center mt-4 pt-4 border-t border-white/15">
                   <div className="flex flex-col">
                     <span className="text-white/45 text-[10px] uppercase font-bold tracking-wider">User ID</span>
                     <span className="text-white text-sm font-bold">{userId || '-'}</span>
                   </div>
                   <div className="flex flex-col text-right">
                     <span className="text-white/45 text-[10px] uppercase font-bold tracking-wider">Server (Zone) ID</span>
                     <span className="text-white text-sm font-bold">{zoneId || '-'}</span>
                   </div>
                </div>
              </div>
            )}
            
            {/* Empty State when no ID is entered */}
            {!isCheckingId && idCheckResult.status === 'idle' && (
               <div className="w-full p-5 rounded-2xl border border-dashed border-white/25 bg-white/[0.04] flex flex-col items-center justify-center gap-2 text-white/50 text-xs font-medium h-24">
                 Enter your User ID and Zone ID above to auto-check.
               </div>
            )}
          </div>

          {/* ==================== INFO CARDS (3D GLASS) ==================== */}
          <div className="space-y-4 text-left">
            <div className={`p-5 flex gap-4 items-start transition-all hover:border-white/30 ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-300/35 flex items-center justify-center text-indigo-300 shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              </div>
              <div>
                <h3 className="text-white font-black text-sm mb-1">How to find your User ID &amp; Server</h3>
                <p className="text-white/60 text-xs leading-relaxed">
                  Open MLBB &gt; tap your profile in the top-left. Your account ID is shown under your name in the format <b className="text-indigo-200">123456789 (1234)</b>.
                </p>
              </div>
            </div>

            <div className={`p-5 flex gap-4 items-start transition-all hover:border-white/30 ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-300/35 flex items-center justify-center text-emerald-300 shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
              </div>
              <div>
                <h3 className="text-white font-black text-sm mb-1">Safe &amp; no login</h3>
                <p className="text-white/60 text-xs leading-relaxed">
                  We only read public data (nickname &amp; region). No password needed, nothing is stored.
                </p>
              </div>
            </div>

            <div className={`p-5 flex gap-4 items-start transition-all hover:border-white/30 ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-300/35 flex items-center justify-center text-amber-300 shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
              </div>
              <div className="flex-1">
                <h3 className="text-white font-black text-sm mb-1">Want to top up too?</h3>
                <p className="text-white/60 text-xs mb-3 leading-relaxed">Found your account? Top up MLBB diamonds delivered in seconds.</p>
                <Link
                  href="/topup/mobile-legends"
                  className={`inline-block px-5 py-2.5 text-xs font-black rounded-xl transition-all hover:-translate-y-0.5 ${primaryGlassBtn}`}
                >
                  Top up MLBB
                </Link>
              </div>
            </div>
          </div>
          
        </div>
      </div>
      
      <div className="relative z-50">
        <BottomNav />
      </div>
    </main>
  );
}