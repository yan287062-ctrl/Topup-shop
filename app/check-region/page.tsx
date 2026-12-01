'use client';

import { useState, useEffect, useRef } from 'react';
import Navbar from '../../components/Navbar';
import BottomNav from '../../components/BottomNav';
import CelestialBackground from '../../components/CelestialBackground';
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

  // ✨ Celestial Dreams 3D Glassmorphism Tokens ✨
  const glassCard =
    'bg-[#413C8F]/40 backdrop-blur-2xl border border-[#C3A9E0]/30 rounded-3xl shadow-[0_20px_45px_rgba(14,10,48,0.65),inset_0_1px_1px_rgba(195,169,224,0.4)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#C3A9E0]/30 via-[#413C8F]/50 to-[#4C9AB2]/35 backdrop-blur-2xl border border-[#C3A9E0]/45 rounded-3xl shadow-[0_22px_50px_rgba(40,30,118,0.55),inset_0_1px_2px_rgba(255,255,255,0.45)]';
  const glassInput =
    'w-full bg-[#191252]/65 border border-[#C3A9E0]/30 rounded-xl px-4 py-3.5 text-white placeholder-[#C3A9E0]/50 text-sm font-semibold focus:outline-none focus:border-[#4C9AB2] focus:bg-[#191252]/85 focus:ring-2 focus:ring-[#4C9AB2]/35 transition-all shadow-[inset_0_1px_1px_rgba(195,169,224,0.2)]';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white border border-[#C3A9E0]/55 shadow-[0_10px_25px_rgba(76,154,178,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)]';

  return (
    <main className="min-h-screen pb-28 relative bg-[#191252] text-white font-sans overflow-x-hidden selection:bg-[#C3A9E0]/40">
      
      {/* 🌟 Animated Shooting Stars, Twinkling Sky & Crescent Moon 🌟 */}
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-3xl mx-auto px-4 mt-6 md:mt-10 text-center">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#281E76]/75 backdrop-blur-xl text-[#8ee3fc] text-xs font-black tracking-wide mb-4 border border-[#C3A9E0]/35">
            <span>🎯</span> Official API Check
          </span>
          <h1 className="text-3xl md:text-4xl font-black text-white mb-3 tracking-tight">
            MLBB{' '}
            <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent italic">
              Region Checker
            </span>
          </h1>
          <p className="text-[#C3A9E0]/80 text-xs md:text-sm mb-8 max-w-lg mx-auto leading-relaxed">
            Check your Mobile Legends account&apos;s region &amp; nickname using just the User ID and Server (Zone) ID. Data comes straight from the official server.
          </p>

          {/* ==================== CELESTIAL 3D GLASS CHECKER BOX ==================== */}
          <div className={`p-6 md:p-8 mb-8 text-left relative overflow-hidden ${glassIridescentCard}`}>
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="w-full sm:w-1/2">
                <label className="text-[10px] font-bold text-[#C3A9E0] mb-2 block uppercase tracking-wider">User ID</label>
                <input 
                  type="text" 
                  placeholder="e.g. 123456789" 
                  className={glassInput} 
                  value={userId} 
                  onChange={(e) => setUserId(e.target.value)} 
                />
              </div>
              <div className="w-full sm:w-1/2">
                <label className="text-[10px] font-bold text-[#C3A9E0] mb-2 block uppercase tracking-wider">Server (Zone) ID</label>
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
              <div className="w-full p-5 rounded-2xl border border-[#4C9AB2]/45 bg-[#4C9AB2]/15 backdrop-blur-xl flex flex-col items-center justify-center gap-2.5 text-[#8ee3fc] text-xs font-bold h-28">
                 <svg className="animate-spin h-6 w-6 text-[#8ee3fc]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                 Checking Account Info...
              </div>
            )}

            {/* 🌟 Result Box 🌟 */}
            {!isCheckingId && idCheckResult.status !== 'idle' && (
              <div className={`w-full p-5 rounded-2xl border backdrop-blur-xl ${idCheckResult.status === 'success' ? 'bg-emerald-500/15 border-emerald-400/45' : 'bg-rose-500/15 border-rose-400/45'}`}>
                {idCheckResult.status === 'success' ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <span className="text-4xl drop-shadow-lg">{idCheckResult.flag}</span>
                      <div className="flex flex-col">
                        <span className="text-white font-black text-lg">{idCheckResult.name}</span>
                        <span className="text-emerald-300 text-xs font-black uppercase tracking-wider">{idCheckResult.region}</span>
                      </div>
                    </div>
                    <span className="bg-emerald-500/30 border border-emerald-300/45 text-emerald-200 text-[10px] font-black px-3.5 py-1.5 rounded-full flex items-center gap-1 shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg> VALID
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">❌</span>
                      <span className="text-rose-200 font-black text-base">Account not found</span>
                    </div>
                    <span className="bg-rose-500/30 border border-rose-300/45 text-rose-200 text-[10px] font-black px-3.5 py-1.5 rounded-full flex items-center gap-1 shrink-0">
                      INVALID
                    </span>
                  </div>
                )}
                
                <div className="flex justify-between items-center mt-4 pt-4 border-t border-[#C3A9E0]/20">
                   <div className="flex flex-col">
                     <span className="text-[#C3A9E0]/65 text-[10px] uppercase font-bold tracking-wider">User ID</span>
                     <span className="text-white text-sm font-bold">{userId || '-'}</span>
                   </div>
                   <div className="flex flex-col text-right">
                     <span className="text-[#C3A9E0]/65 text-[10px] uppercase font-bold tracking-wider">Server (Zone) ID</span>
                     <span className="text-white text-sm font-bold">{zoneId || '-'}</span>
                   </div>
                </div>
              </div>
            )}
            
            {/* Empty State */}
            {!isCheckingId && idCheckResult.status === 'idle' && (
               <div className="w-full p-5 rounded-2xl border border-dashed border-[#C3A9E0]/35 bg-[#191252]/45 flex flex-col items-center justify-center gap-2 text-[#C3A9E0]/70 text-xs font-medium h-24">
                 Enter your User ID and Zone ID above to auto-check.
               </div>
            )}
          </div>

          {/* ==================== INFO CARDS (CELESTIAL 3D GLASS) ==================== */}
          <div className="space-y-4 text-left">
            <div className={`p-5 flex gap-4 items-start transition-all hover:border-[#C3A9E0]/45 ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-[#C3A9E0]/20 border border-[#C3A9E0]/35 flex items-center justify-center text-[#C3A9E0] shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              </div>
              <div>
                <h3 className="text-white font-black text-sm mb-1">How to find your User ID &amp; Server</h3>
                <p className="text-[#C3A9E0]/80 text-xs leading-relaxed">
                  Open MLBB &gt; tap your profile in the top-left. Your account ID is shown under your name in the format <b className="text-[#F5F0DC]">123456789 (1234)</b>.
                </p>
              </div>
            </div>

            <div className={`p-5 flex gap-4 items-start transition-all hover:border-[#C3A9E0]/45 ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-300/35 flex items-center justify-center text-emerald-300 shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
              </div>
              <div>
                <h3 className="text-white font-black text-sm mb-1">Safe &amp; no login</h3>
                <p className="text-[#C3A9E0]/80 text-xs leading-relaxed">
                  We only read public data (nickname &amp; region). No password needed, nothing is stored.
                </p>
              </div>
            </div>

            <div className={`p-5 flex gap-4 items-start transition-all hover:border-[#C3A9E0]/45 ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-[#4C9AB2]/25 border border-[#4C9AB2]/45 flex items-center justify-center text-[#8ee3fc] shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
              </div>
              <div className="flex-1">
                <h3 className="text-white font-black text-sm mb-1">Want to top up too?</h3>
                <p className="text-[#C3A9E0]/80 text-xs mb-3 leading-relaxed">Found your account? Top up MLBB diamonds delivered in seconds.</p>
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