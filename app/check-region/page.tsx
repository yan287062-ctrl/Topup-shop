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

  // ✨ Exact Palette Pastel 3D Glassmorphism Tokens ✨
  const glassCard =
    'bg-[#FEFDF9]/65 backdrop-blur-2xl border border-[#FEFDF9]/90 rounded-3xl shadow-[0_18px_40px_rgba(131,139,204,0.18),inset_0_1px_2px_rgba(254,253,249,1)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#FADCFE]/65 via-[#FEFDF9]/75 to-[#C7F3F6]/65 backdrop-blur-2xl border border-[#FEFDF9] rounded-3xl shadow-[0_20px_45px_rgba(131,139,204,0.22),inset_0_1px_2px_rgba(254,253,249,1)]';
  const glassInput =
    'w-full bg-[#FEFDF9]/85 border border-[#A4C6E9]/60 rounded-xl px-4 py-3.5 text-[#262A56] placeholder-[#565B89]/60 text-sm font-semibold focus:outline-none focus:border-[#838BCC] focus:bg-[#FEFDF9] focus:ring-2 focus:ring-[#B8AEE3]/45 transition-all shadow-[inset_0_1px_2px_rgba(131,139,204,0.1)]';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] hover:opacity-95 text-[#FEFDF9] border border-[#FEFDF9]/75 shadow-[0_10px_25px_rgba(131,139,204,0.4),inset_0_1px_1px_rgba(254,253,249,0.75)]';

  return (
    <main className="min-h-screen pb-28 relative bg-gradient-to-br from-[#FADCFE] via-[#FEFDF9] to-[#C7F3F6] text-[#262A56] font-sans overflow-x-hidden selection:bg-[#B8AEE3]/50">
      
      {/* 🌟 Pastel Ambient Light Orbs (Exact Palette) 🌟 */}
      <div className="fixed -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-[#B8AEE3]/55 blur-[130px] z-0 pointer-events-none"></div>
      <div className="fixed top-[20%] right-[-8%] w-[440px] h-[440px] rounded-full bg-[#A4C6E9]/60 blur-[130px] z-0 pointer-events-none"></div>
      <div className="fixed bottom-[-10%] left-[25%] w-[460px] h-[460px] rounded-full bg-[#C7F3F6]/75 blur-[130px] z-0 pointer-events-none"></div>

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-3xl mx-auto px-4 mt-6 md:mt-10 text-center">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FEFDF9]/80 backdrop-blur-xl text-[#838BCC] text-xs font-black tracking-wide mb-4 border border-[#FEFDF9] shadow-sm">
            <span>🎯</span> Official API Check
          </span>
          <h1 className="text-3xl md:text-4xl font-black text-[#262A56] mb-3 tracking-tight">
            MLBB{' '}
            <span className="text-[#838BCC] italic">
              Region Checker
            </span>
          </h1>
          <p className="text-[#565B89] text-xs md:text-sm font-semibold mb-8 max-w-lg mx-auto leading-relaxed">
            Check your Mobile Legends account&apos;s region &amp; nickname using just the User ID and Server (Zone) ID. Data comes straight from the official server.
          </p>

          {/* ==================== PASTEL 3D GLASS CHECKER BOX ==================== */}
          <div className={`p-6 md:p-8 mb-8 text-left relative overflow-hidden ${glassIridescentCard}`}>
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="w-full sm:w-1/2">
                <label className="text-[10px] font-black text-[#494E7A] mb-2 block uppercase tracking-wider">User ID</label>
                <input 
                  type="text" 
                  placeholder="e.g. 123456789" 
                  className={glassInput} 
                  value={userId} 
                  onChange={(e) => setUserId(e.target.value)} 
                />
              </div>
              <div className="w-full sm:w-1/2">
                <label className="text-[10px] font-black text-[#494E7A] mb-2 block uppercase tracking-wider">Server (Zone) ID</label>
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
              <div className="w-full p-5 rounded-2xl border border-[#A4C6E9]/60 bg-[#FEFDF9]/75 backdrop-blur-xl flex flex-col items-center justify-center gap-2.5 text-[#838BCC] text-xs font-black h-28">
                 <svg className="animate-spin h-6 w-6 text-[#838BCC]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                 Checking Account Info...
              </div>
            )}

            {/* 🌟 Result Box 🌟 */}
            {!isCheckingId && idCheckResult.status !== 'idle' && (
              <div className={`w-full p-5 rounded-2xl border backdrop-blur-xl shadow-sm ${idCheckResult.status === 'success' ? 'bg-[#C7F3F6]/65 border-emerald-400/50' : 'bg-[#FADCFE]/65 border-rose-400/50'}`}>
                {idCheckResult.status === 'success' ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <span className="text-4xl drop-shadow-sm">{idCheckResult.flag}</span>
                      <div className="flex flex-col">
                        <span className="text-[#262A56] font-black text-lg">{idCheckResult.name}</span>
                        <span className="text-emerald-700 text-xs font-black uppercase tracking-wider">{idCheckResult.region}</span>
                      </div>
                    </div>
                    <span className="bg-emerald-500 text-white text-[10px] font-black px-3.5 py-1.5 rounded-full flex items-center gap-1 shadow-sm shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg> VALID
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">❌</span>
                      <span className="text-rose-700 font-black text-base">Account not found</span>
                    </div>
                    <span className="bg-rose-500 text-white text-[10px] font-black px-3.5 py-1.5 rounded-full flex items-center gap-1 shadow-sm shrink-0">
                      INVALID
                    </span>
                  </div>
                )}
                
                <div className="flex justify-between items-center mt-4 pt-4 border-t border-[#838BCC]/25">
                   <div className="flex flex-col">
                     <span className="text-[#565B89] text-[10px] uppercase font-bold tracking-wider">User ID</span>
                     <span className="text-[#262A56] text-sm font-black">{userId || '-'}</span>
                   </div>
                   <div className="flex flex-col text-right">
                     <span className="text-[#565B89] text-[10px] uppercase font-bold tracking-wider">Server (Zone) ID</span>
                     <span className="text-[#262A56] text-sm font-black">{zoneId || '-'}</span>
                   </div>
                </div>
              </div>
            )}
            
            {/* Empty State */}
            {!isCheckingId && idCheckResult.status === 'idle' && (
               <div className="w-full p-5 rounded-2xl border-2 border-dashed border-[#A4C6E9] bg-[#FEFDF9]/65 flex flex-col items-center justify-center gap-2 text-[#565B89] text-xs font-semibold h-24">
                 Enter your User ID and Zone ID above to auto-check.
               </div>
            )}
          </div>

          {/* ==================== INFO CARDS (PASTEL 3D GLASS) ==================== */}
          <div className="space-y-4 text-left">
            <div className={`p-5 flex gap-4 items-start transition-all hover:border-[#A4C6E9] ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FADCFE] to-[#B8AEE3]/50 border border-[#FEFDF9] flex items-center justify-center text-[#838BCC] shrink-0 shadow-sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              </div>
              <div>
                <h3 className="text-[#262A56] font-black text-sm mb-1">How to find your User ID &amp; Server</h3>
                <p className="text-[#565B89] font-medium text-xs leading-relaxed">
                  Open MLBB &gt; tap your profile in the top-left. Your account ID is shown under your name in the format <b className="text-[#838BCC]">123456789 (1234)</b>.
                </p>
              </div>
            </div>

            <div className={`p-5 flex gap-4 items-start transition-all hover:border-[#A4C6E9] ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#C7F3F6] to-[#A4C6E9]/50 border border-[#FEFDF9] flex items-center justify-center text-[#838BCC] shrink-0 shadow-sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
              </div>
              <div>
                <h3 className="text-[#262A56] font-black text-sm mb-1">Safe &amp; no login</h3>
                <p className="text-[#565B89] font-medium text-xs leading-relaxed">
                  We only read public data (nickname &amp; region). No password needed, nothing is stored.
                </p>
              </div>
            </div>

            <div className={`p-5 flex gap-4 items-start transition-all hover:border-[#A4C6E9] ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FADCFE] to-[#C7F3F6] border border-[#FEFDF9] flex items-center justify-center text-[#838BCC] shrink-0 shadow-sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
              </div>
              <div className="flex-1">
                <h3 className="text-[#262A56] font-black text-sm mb-1">Want to top up too?</h3>
                <p className="text-[#565B89] font-medium text-xs mb-3 leading-relaxed">Found your account? Top up MLBB diamonds delivered in seconds.</p>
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