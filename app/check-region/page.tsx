'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Navbar from '../../components/Navbar';
import CelestialBackground from '../../components/CelestialBackground';
import Link from 'next/link';

type GameId = 'mlbb' | 'pubg' | 'mcgg' | 'hok' | 'ff' | 'genshin' | 'hsr';
type OfferStatus = 'available' | 'used' | 'unknown';

interface OfferItemResult {
  key: string;
  label: string;
  sublabel?: string;
  status: OfferStatus;
  detail?: string;
}

interface CheckApiData {
  game: GameId;
  nickname: string;
  userId: string;
  zoneId?: string;
  region?: string;
  regionName?: string;
  flag?: string;
  bundleSource?: 'live' | 'unavailable';
  doubleDiamonds?: OfferItemResult[];
  bundles?: OfferItemResult[];
}

const GAMES: {
  id: GameId;
  name: string;
  short: string;
  img: string;
  badge: string;
  needsZone?: boolean;
  servers?: { value: string; label: string }[];
  idPlaceholder: string;
  zonePlaceholder?: string;
  topupPath: string;
  howToFind: string;
}[] = [
  {
    id: 'mlbb',
    name: 'Mobile Legends',
    short: 'MLBB',
    img: '/mlbb.png',
    badge: 'Region + 2x + Bundles',
    needsZone: true,
    idPlaceholder: 'e.g. 123456789',
    zonePlaceholder: 'e.g. 2541',
    topupPath: '/topup/mobile-legends',
    howToFind: 'Open MLBB > tap your profile in the top-left. Your ID is shown under your name as 123456789 (1234).',
  },
  {
    id: 'pubg',
    name: 'PUBG Mobile',
    short: 'PUBG',
    img: '/pubg.png',
    badge: 'Nickname Check',
    idPlaceholder: 'e.g. 5123456789',
    topupPath: '/topup/pubg-uc',
    howToFind: 'Open PUBG Mobile > tap your profile avatar in the top-left to copy your Character ID.',
  },
  {
    id: 'mcgg',
    name: 'Magic Chess: Go Go',
    short: 'MCGG',
    img: '/MCGG.png',
    badge: 'Nickname + Region',
    needsZone: true,
    idPlaceholder: 'Enter User ID',
    zonePlaceholder: 'Enter Zone ID',
    topupPath: '/topup/magic-chess',
    howToFind: 'Open Magic Chess: Go Go > tap your profile avatar to see your User ID and Zone ID.',
  },
  {
    id: 'hok',
    name: 'Honor of Kings',
    short: 'HOK',
    img: '/painggyi-logo-clear.png',
    badge: 'Nickname Check',
    idPlaceholder: 'Enter Player UID',
    topupPath: '/all-games',
    howToFind: 'Open Honor of Kings > tap your profile > Settings > View UID.',
  },
  {
    id: 'ff',
    name: 'Free Fire',
    short: 'Free Fire',
    img: '/painggyi-logo-clear.png',
    badge: 'Nickname Check',
    idPlaceholder: 'Enter Player UID',
    topupPath: '/all-games',
    howToFind: 'Open Free Fire > tap your profile banner in the top-left to copy your UID.',
  },
  {
    id: 'genshin',
    name: 'Genshin Impact',
    short: 'Genshin',
    img: '/genshin.jpg',
    badge: 'UID + Server',
    idPlaceholder: 'Enter Genshin UID',
    servers: [
      { value: 'os_asia', label: 'Asia' },
      { value: 'os_usa', label: 'America' },
      { value: 'os_euro', label: 'Europe' },
      { value: 'os_cht', label: 'TW / HK / MO' },
    ],
    topupPath: '/topup/genshin-global',
    howToFind: 'Open Genshin Impact > look at the bottom-right corner of your screen for your 9-digit UID.',
  },
  {
    id: 'hsr',
    name: 'Honkai: Star Rail',
    short: 'HSR',
    img: '/painggyi-logo-clear.png',
    badge: 'UID + Server',
    idPlaceholder: 'Enter Star Rail UID',
    servers: [
      { value: 'prod_official_asia', label: 'Asia' },
      { value: 'prod_official_usa', label: 'America' },
      { value: 'prod_official_eur', label: 'Europe' },
      { value: 'prod_official_cht', label: 'TW / HK / MO' },
    ],
    topupPath: '/all-games',
    howToFind: 'Open Honkai: Star Rail > look at the bottom-left corner of the game screen for your UID.',
  },
];

function StatusPill({ status, detail }: { status: OfferStatus; detail?: string }) {
  if (status === 'available') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-500/25 border border-emerald-300/50 text-emerald-200 whitespace-nowrap">
        ✓ ရသေးသည်{detail ? ` (${detail})` : ''}
      </span>
    );
  }
  if (status === 'used') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-500/25 border border-rose-300/50 text-rose-200 whitespace-nowrap">
        ✕ ဝယ်ပြီးသား
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#191252]/75 border border-[#C3A9E0]/30 text-[#C3A9E0]/75 whitespace-nowrap">
      — စစ်မရသေးပါ
    </span>
  );
}

export default function CheckRegionPage() {
  const [selectedGame, setSelectedGame] = useState<GameId>('mlbb');
  const [userId, setUserId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [server, setServer] = useState('os_asia');
  const [isCheckingId, setIsCheckingId] = useState(false);
  const [checkStatus, setCheckStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [resultData, setResultData] = useState<CheckApiData | null>(null);
  const [copied, setCopied] = useState(false);

  const checkTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentGame = GAMES.find((g) => g.id === selectedGame) || GAMES[0];

  const runCheck = useCallback(
    async (gid: GameId, uid: string, zid: string, srv: string) => {
      const cfg = GAMES.find((g) => g.id === gid) || GAMES[0];
      if (!uid.trim() || (cfg.needsZone && !zid.trim())) {
        setIsCheckingId(false);
        return;
      }

      setIsCheckingId(true);
      setErrorMessage('');
      try {
        const qs = new URLSearchParams({ game: gid, id: uid.trim() });
        if (cfg.needsZone) qs.set('zone', zid.trim());
        if (cfg.servers) qs.set('server', srv);

        const response = await fetch(`/api/check-game?${qs.toString()}`, { cache: 'no-store' });
        const data = await response.json();

        if (!response.ok || !data?.ok) {
          setCheckStatus('error');
          setResultData(null);
          setErrorMessage(data?.error || 'Account not found');
        } else {
          setCheckStatus('success');
          setResultData(data as CheckApiData);
        }
      } catch {
        setCheckStatus('error');
        setResultData(null);
        setErrorMessage('Connection busy — ခဏအကြာ ပြန်စမ်းကြည့်ပါ။');
      } finally {
        setIsCheckingId(false);
      }
    },
    []
  );

  // Auto-check with 900ms debounce whenever ID/Zone/Server changes
  useEffect(() => {
    setCheckStatus('idle');
    setResultData(null);
    setErrorMessage('');

    const readyToCheck = Boolean(userId.trim()) && (!currentGame.needsZone || Boolean(zoneId.trim()));
    if (readyToCheck) {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
      setIsCheckingId(true);
      checkTimeoutRef.current = setTimeout(() => {
        runCheck(selectedGame, userId, zoneId, server);
      }, 900);
    } else {
      setIsCheckingId(false);
    }

    return () => {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
    };
  }, [selectedGame, userId, zoneId, server, currentGame.needsZone, runCheck]);

  const handleSelectGame = (gid: GameId) => {
    setSelectedGame(gid);
    setUserId('');
    setZoneId('');
    setCheckStatus('idle');
    setResultData(null);
    setErrorMessage('');
    const next = GAMES.find((g) => g.id === gid);
    if (next?.servers?.length) setServer(next.servers[0].value);
  };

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
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-3xl mx-auto px-4 mt-6 md:mt-10 text-center">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#281E76]/75 backdrop-blur-xl text-[#8ee3fc] text-xs font-black tracking-wide mb-4 border border-[#C3A9E0]/35">
            <span>🎯</span> Multi-Game Official API Check
          </span>
          <h1 className="text-3xl md:text-4xl font-black text-white mb-3 tracking-tight">
            Game{' '}
            <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent italic">
              Region &amp; 2x Checker
            </span>
          </h1>
          <p className="text-[#C3A9E0]/80 text-xs md:text-sm mb-6 max-w-lg mx-auto leading-relaxed">
            MLBB Region, 2x Double Diamond, Weekly Elite / Monthly Epic Bundle များအပြင် PUBG, MCGG, Genshin, Free Fire &amp; HOK ID များပါ အခမဲ့ စစ်ဆေးနိုင်ပါသည်။
          </p>

          {/* ==================== MULTI-GAME TABS ==================== */}
          <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-2 mb-5 scrollbar-hide">
            {GAMES.map((g) => {
              const active = selectedGame === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleSelectGame(g.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-black whitespace-nowrap transition-all shrink-0 ${
                    active
                      ? primaryGlassBtn
                      : 'bg-[#281E76]/70 backdrop-blur-xl border border-[#C3A9E0]/30 text-[#C3A9E0] hover:text-white hover:border-[#C3A9E0]/60'
                  }`}
                >
                  <img
                    src={g.img}
                    alt={g.short}
                    className="w-5 h-5 rounded-full object-cover bg-[#191252]"
                    onError={(e) => {
                      e.currentTarget.src = '/painggyi-logo-clear.png';
                    }}
                  />
                  <span>{g.short}</span>
                </button>
              );
            })}
          </div>

          {/* ==================== CELESTIAL 3D GLASS CHECKER BOX ==================== */}
          <div className={`p-6 md:p-8 mb-6 text-left relative overflow-hidden ${glassIridescentCard}`}>
            <div className="flex items-center justify-between gap-3 mb-5 pb-3.5 border-b border-[#C3A9E0]/20">
              <div className="flex items-center gap-3">
                <img
                  src={currentGame.img}
                  alt={currentGame.name}
                  className="w-10 h-10 rounded-xl object-cover border border-[#C3A9E0]/45 bg-[#191252]"
                  onError={(e) => {
                    e.currentTarget.src = '/painggyi-logo-clear.png';
                  }}
                />
                <div>
                  <h2 className="text-sm sm:text-base font-black text-white">{currentGame.name}</h2>
                  <p className="text-[11px] font-bold text-[#8ee3fc]">{currentGame.badge}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {userId && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserId('');
                      setZoneId('');
                      setCheckStatus('idle');
                      setResultData(null);
                    }}
                    className="text-xs font-bold text-[#C3A9E0]/75 hover:text-white px-2 py-1"
                  >
                    ✕ Clear
                  </button>
                )}
                <button
                  type="button"
                  disabled={isCheckingId || !userId.trim() || (currentGame.needsZone && !zoneId.trim())}
                  onClick={() => runCheck(selectedGame, userId, zoneId, server)}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-all disabled:opacity-45 ${primaryGlassBtn}`}
                >
                  {isCheckingId ? 'Checking...' : 'Check'}
                </button>
              </div>
            </div>

            <div className={`grid grid-cols-1 ${currentGame.needsZone || currentGame.servers ? 'sm:grid-cols-2' : ''} gap-4 mb-6`}>
              <div>
                <label className="text-[10px] font-bold text-[#C3A9E0] mb-2 block uppercase tracking-wider">
                  User / Player ID
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder={currentGame.idPlaceholder}
                  className={glassInput}
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                />
              </div>

              {currentGame.needsZone && (
                <div>
                  <label className="text-[10px] font-bold text-[#C3A9E0] mb-2 block uppercase tracking-wider">
                    Server (Zone) ID
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder={currentGame.zonePlaceholder || 'e.g. 1234'}
                    className={glassInput}
                    value={zoneId}
                    onChange={(e) => setZoneId(e.target.value)}
                  />
                </div>
              )}

              {currentGame.servers && (
                <div>
                  <label className="text-[10px] font-bold text-[#C3A9E0] mb-2 block uppercase tracking-wider">
                    Server
                  </label>
                  <select
                    className={glassInput}
                    value={server}
                    onChange={(e) => setServer(e.target.value)}
                  >
                    {currentGame.servers.map((s) => (
                      <option key={s.value} value={s.value} className="bg-[#191252] text-white">
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Auto Checking Indicator */}
            {isCheckingId && (
              <div className="w-full p-5 rounded-2xl border border-[#4C9AB2]/45 bg-[#4C9AB2]/15 backdrop-blur-xl flex flex-col items-center justify-center gap-2.5 text-[#8ee3fc] text-xs font-bold h-28">
                <svg className="animate-spin h-6 w-6 text-[#8ee3fc]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Checking {currentGame.short} Account &amp; Bundles...
              </div>
            )}

            {/* Result Box */}
            {!isCheckingId && checkStatus !== 'idle' && (
              <div className={`w-full p-5 rounded-2xl border backdrop-blur-xl ${checkStatus === 'success' ? 'bg-emerald-500/15 border-emerald-400/45' : 'bg-rose-500/15 border-rose-400/45'}`}>
                {checkStatus === 'success' && resultData ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="text-4xl drop-shadow-lg shrink-0">{resultData.flag || '🌐'}</span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-white font-black text-lg break-all">{resultData.nickname}</span>
                        <span className="text-emerald-300 text-xs font-black uppercase tracking-wider">
                          {resultData.regionName || resultData.region || 'VERIFIED'}
                          {resultData.region ? ` (${resultData.region})` : ''}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const txt = `${currentGame.name} | ${resultData.nickname} | ID: ${resultData.userId}${resultData.zoneId ? ` (${resultData.zoneId})` : ''}${resultData.region ? ` | Region: ${resultData.region}` : ''}`;
                          navigator.clipboard.writeText(txt);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#191252]/75 border border-[#C3A9E0]/40 text-[#F5F0DC] text-[10px] font-bold hover:border-white"
                      >
                        {copied ? 'Copied ✓' : 'Copy'}
                      </button>
                      <span className="bg-emerald-500/30 border border-emerald-300/45 text-emerald-200 text-[10px] font-black px-3.5 py-1.5 rounded-full flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                        </svg>
                        VALID
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">❌</span>
                      <span className="text-rose-200 font-bold text-xs sm:text-sm">{errorMessage || 'Account not found'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => runCheck(selectedGame, userId, zoneId, server)}
                      className="bg-rose-500/30 hover:bg-rose-500/45 border border-rose-300/45 text-rose-100 text-[10px] font-black px-3 py-1.5 rounded-full shrink-0"
                    >
                      🔄 Retry
                    </button>
                  </div>
                )}

                <div className="flex justify-between items-center mt-4 pt-4 border-t border-[#C3A9E0]/20">
                  <div className="flex flex-col">
                    <span className="text-[#C3A9E0]/65 text-[10px] uppercase font-bold tracking-wider">User ID</span>
                    <span className="text-white text-sm font-bold">{userId || '-'}</span>
                  </div>
                  <div className="flex flex-col text-right">
                    <span className="text-[#C3A9E0]/65 text-[10px] uppercase font-bold tracking-wider">
                      {currentGame.servers ? 'Server' : 'Server (Zone) ID'}
                    </span>
                    <span className="text-white text-sm font-bold">
                      {currentGame.servers ? server : zoneId || '-'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Empty State */}
            {!isCheckingId && checkStatus === 'idle' && (
              <div className="w-full p-5 rounded-2xl border border-dashed border-[#C3A9E0]/35 bg-[#191252]/45 flex flex-col items-center justify-center gap-2 text-[#C3A9E0]/70 text-xs font-medium h-24">
                Enter your {currentGame.short} ID {currentGame.needsZone ? 'and Zone ID ' : ''}above to auto-check.
              </div>
            )}
          </div>

          {/* ==================== MLBB 2X & BUNDLE ELIGIBILITY ==================== */}
          {!isCheckingId && checkStatus === 'success' && resultData?.game === 'mlbb' && (
            <div className="space-y-4 mb-8 text-left">
              {resultData.bundleSource === 'unavailable' && (
                <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 px-4 py-3 text-xs text-amber-200 font-semibold">
                  ⚠️ Nickname နှင့် Region စစ်ပြီးပါပြီ။ MobaPay 2x/Bundle Shop API ယာယီ Busy ဖြစ်နေ၍ Bundle Status များ မပြနိုင်သေးပါ — Check ခလုတ်ကို ပြန်နှိပ်စမ်းကြည့်ပါ။
                </div>
              )}

              <div className={`p-5 md:p-6 ${glassCard}`}>
                <div className="mb-3.5">
                  <h3 className="text-sm sm:text-base font-black text-white">💎 2x Double Diamond (First Recharge)</h3>
                  <p className="text-[11px] text-[#C3A9E0]/75">တစ်အကောင့်လျှင် ၁ ကြိမ်သာ ရရှိသော 2x Bonus ကျန်/မကျန်</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(resultData.doubleDiamonds || []).map((item) => (
                    <div
                      key={item.key}
                      className="p-3.5 rounded-2xl bg-[#191252]/65 border border-[#C3A9E0]/25 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs sm:text-sm font-black text-white">{item.label}</p>
                        <p className="text-[10px] text-[#C3A9E0]/70">{item.sublabel}</p>
                      </div>
                      <StatusPill status={item.status} detail={item.detail} />
                    </div>
                  ))}
                </div>
              </div>

              <div className={`p-5 md:p-6 ${glassCard}`}>
                <div className="mb-3.5">
                  <h3 className="text-sm sm:text-base font-black text-white">🎁 Weekly Elite / Monthly Epic &amp; Passes</h3>
                  <p className="text-[11px] text-[#C3A9E0]/75">Bundle နှင့် Pass များ ထည့်လို့ရ/မရ အခြေအနေ</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(resultData.bundles || []).map((item) => (
                    <div
                      key={item.key}
                      className="p-3.5 rounded-2xl bg-[#191252]/65 border border-[#C3A9E0]/25 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs sm:text-sm font-black text-white">{item.label}</p>
                        <p className="text-[10px] text-[#C3A9E0]/70">{item.sublabel}</p>
                      </div>
                      <StatusPill status={item.status} detail={item.detail} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================== INFO CARDS (CELESTIAL 3D GLASS) ==================== */}
          <div className="space-y-4 text-left">
            <div className={`p-5 flex gap-4 items-start transition-all hover:border-[#C3A9E0]/45 ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-[#C3A9E0]/20 border border-[#C3A9E0]/35 flex items-center justify-center text-[#C3A9E0] shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-black text-sm mb-1">How to find your {currentGame.short} ID</h3>
                <p className="text-[#C3A9E0]/80 text-xs leading-relaxed">{currentGame.howToFind}</p>
              </div>
            </div>

            <div className={`p-5 flex gap-4 items-start transition-all hover:border-[#C3A9E0]/45 ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-300/35 flex items-center justify-center text-emerald-300 shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-black text-sm mb-1">Safe &amp; no login</h3>
                <p className="text-[#C3A9E0]/80 text-xs leading-relaxed">
                  We only read public data (nickname, region &amp; bundle eligibility). No password needed, nothing is stored.
                </p>
              </div>
            </div>

            <div className={`p-5 flex gap-4 items-start transition-all hover:border-[#C3A9E0]/45 ${glassCard}`}>
              <div className="w-11 h-11 rounded-2xl bg-[#4C9AB2]/25 border border-[#4C9AB2]/45 flex items-center justify-center text-[#8ee3fc] shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-white font-black text-sm mb-1">Want to top up too?</h3>
                <p className="text-[#C3A9E0]/80 text-xs mb-3 leading-relaxed">
                  Found your account? Top up {currentGame.name} delivered automatically in seconds.
                </p>
                <Link
                  href={currentGame.topupPath}
                  className={`inline-block px-5 py-2.5 text-xs font-black rounded-xl transition-all hover:-translate-y-0.5 ${primaryGlassBtn}`}
                >
                  Top up {currentGame.short}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}