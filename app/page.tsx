'use client';

import { useState, useEffect, useMemo } from 'react';
import Navbar from '../components/Navbar';
import CelestialBackground from '../components/CelestialBackground';
import Link from 'next/link';
import { supabase } from '../lib/supabase';

interface GameCardItem {
  id: string;
  name: string;
  sub: string;
  img: string;
  category: 'Topup Games' | 'Gift Card & Voucher' | 'VPN';
  dbCat?: string;
}

const BASE_GAMES: GameCardItem[] = [
  // --- 🎮 Topup Games ---
  { id: 'mobile-legends', name: 'Mobile Legend', sub: 'Myanmar (Global)', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_global' },
  { id: 'mobile-legends-br', name: 'Mobile Legend', sub: 'Brazil', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_brazil' },
  { id: 'mobile-legends-ph', name: 'Mobile Legend', sub: 'Philippines', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_philippines' },
  { id: 'magic-chess', name: 'Magic Chess', sub: 'Myanmar (Global)', img: '/MCGG.png', category: 'Topup Games', dbCat: 'magic_chess_gogo_global' },
  { id: 'pubg-uc', name: 'PUBG UC', sub: 'Global', img: '/pubg.png', category: 'Topup Games', dbCat: 'pubg_mobile_manual' },
  { id: 'uc-pack', name: 'UC pack', sub: 'Global', img: '/Pubgucpack.png', category: 'Topup Games', dbCat: 'ucPack' },
  { id: 'heartopia', name: 'Heartopia', sub: 'Game Topup', img: '/heartopia.png', category: 'Topup Games', dbCat: 'heartopia' },
  { id: 'aniimo', name: 'Aniimo', sub: 'Global', img: '/Aniimo.jpg', category: 'Topup Games', dbCat: 'aniimo' },
  { id: 'eafc-id', name: 'EAFC Mobile', sub: 'ID Server', img: '/eafc.jpg', category: 'Topup Games', dbCat: 'eafc_mobile_id' },
  { id: 'eafc-my', name: 'EAFC Mobile', sub: 'MY Server', img: '/eafc.jpg', category: 'Topup Games', dbCat: 'eafc_mobile_my' },
  { id: 'genshin-auto', name: 'Genshin Impact', sub: 'Auto Via Login', img: '/genshin.jpg', category: 'Topup Games', dbCat: 'genshin_impact_login' },
  { id: 'genshin-global', name: 'Genshin Impact', sub: 'Global', img: '/genshin.jpg', category: 'Topup Games', dbCat: 'genshin_impact_global' },

  // --- 🎫 Gift Card & Voucher ---
  { id: 'telegram', name: 'Telegram Premium', sub: 'Social App', img: '/telegram.png', category: 'Gift Card & Voucher', dbCat: 'telegram' },
  { id: 'smile-coin', name: 'Smile coin', sub: 'Game Currency', img: '/smile_coin.png', category: 'Gift Card & Voucher', dbCat: 'smileCoin' },
  { id: 'spotify', name: 'Spotify', sub: 'Premium', img: '/Spotify.jpg', category: 'Gift Card & Voucher', dbCat: 'spotify' },
  { id: 'discord', name: 'Discord', sub: 'Global', img: '/discord.jpg', category: 'Gift Card & Voucher', dbCat: 'discord_global' },
  { id: 'appstore', name: 'App Store & iTunes', sub: 'US Region', img: '/appstore.jpg', category: 'Gift Card & Voucher', dbCat: 'app_store_itunes_us' },
  { id: 'netflix-us', name: 'Netflix', sub: 'US Region', img: '/netflix-us.jpg', category: 'Gift Card & Voucher', dbCat: 'netflix_us' },
  { id: 'capcut', name: 'CapCut', sub: 'Pro Subscription', img: '/capcut.jpg', category: 'Gift Card & Voucher', dbCat: 'capcut' },
  { id: 'roblox-id', name: 'Roblox', sub: 'ID Region', img: '/roblox.jpg', category: 'Gift Card & Voucher', dbCat: 'roblox_id' },
  { id: 'roblox-global', name: 'Roblox', sub: 'Global', img: '/roblox-global.jpg', category: 'Gift Card & Voucher', dbCat: 'roblox_global' },
  { id: 'robux-us', name: 'Roblox Robux', sub: 'US Region', img: '/roblox.jpg', category: 'Gift Card & Voucher', dbCat: 'roblox_robux_us' },
  { id: 'minecraft', name: 'Minecraft', sub: 'Minecoins', img: '/minecraft.jpg', category: 'Gift Card & Voucher', dbCat: 'minecraft_minecoins' },

  // --- 🛡️ VPN ---
  { id: 'jump-jump-vpn', name: 'Jump Jump VPN', sub: 'VPN Subscription', img: '/JumpJump vpn.jpg', category: 'VPN', dbCat: 'jumpjump' },
  { id: 'express-vpn', name: 'Express VPN', sub: 'VPN Subscription', img: '/Express Vpn.jpg', category: 'VPN', dbCat: 'expressvpn' },
];

const COVERED_DB_CATS = new Set([
  'mobile_legends_global', 'mobile_legends', 'mlbb_global',
  'mobile_legends_brazil', 'mlbb_brazil', 'mlbb_br',
  'mobile_legends_philippines', 'mlbb_philippines', 'mlbb_ph',
  'magic_chess_gogo_global', 'magic_chess_go_go', 'magic_chess',
  'pubg_mobile_manual', 'pubg_mobile', 'pubg_mobile_global', 'pubg',
  'ucpack', 'pubg_mobile_uc_pack', 'pubg_uc_pack',
  'heartopia', 'aniimo',
  'eafc_mobile_id', 'eafc_mobile_my',
  'genshin_impact_login', 'genshin_impact_global', 'genshin_impact',
  'telegram', 'smilecoin', 'smile_coin', 'spotify',
  'discord_global', 'discord',
  'app_store_itunes_us', 'netflix_us', 'capcut',
  'roblox_id', 'roblox_global', 'roblox_robux_us',
  'minecraft_minecoins', 'jumpjump', 'expressvpn',
]);

function mapGroupToCategory(slug: string, adminGroup?: string): 'Topup Games' | 'Gift Card & Voucher' | 'VPN' {
  if (adminGroup === 'game') return 'Topup Games';
  if (adminGroup === 'voucher') return 'Gift Card & Voucher';
  if (adminGroup === 'vpn') return 'VPN';

  const s = slug.toLowerCase();
  if (s.includes('vpn') || s.includes('express') || s.includes('jumpjump') || s.includes('nord') || s.includes('surfshark')) {
    return 'VPN';
  }
  if (
    s.includes('gift') || s.includes('voucher') || s.includes('card') ||
    s.includes('itunes') || s.includes('app_store') || s.includes('google_play') ||
    s.includes('netflix') || s.includes('roblox') || s.includes('robux') ||
    s.includes('minecraft') || s.includes('minecoin') || s.includes('discord') ||
    s.includes('telegram') || s.includes('smile') || s.includes('steam') ||
    s.includes('razer') || s.includes('psn') || s.includes('xbox') ||
    s.includes('spotify') || s.includes('capcut')
  ) {
    return 'Gift Card & Voucher';
  }
  return 'Topup Games';
}

function guessGameImage(slug: string): string {
  const s = slug.toLowerCase();
  if (s.includes('mobile_legends') || s.includes('mlbb')) return '/mlbb.png';
  if (s.includes('magic_chess') || s.includes('mcgg')) return '/MCGG.png';
  if (s.includes('pubg')) return '/pubg.png';
  if (s.includes('heartopia')) return '/heartopia.png';
  if (s.includes('aniimo')) return '/Aniimo.jpg';
  if (s.includes('eafc') || s.includes('fifa')) return '/eafc.jpg';
  if (s.includes('genshin')) return '/genshin.jpg';
  if (s.includes('telegram')) return '/telegram.png';
  if (s.includes('smile')) return '/smile_coin.png';
  if (s.includes('spotify')) return '/Spotify.jpg';
  if (s.includes('discord')) return '/discord.jpg';
  if (s.includes('app_store') || s.includes('itunes')) return '/appstore.jpg';
  if (s.includes('netflix')) return '/netflix-us.jpg';
  if (s.includes('capcut')) return '/capcut.jpg';
  if (s.includes('roblox')) return '/roblox.jpg';
  if (s.includes('minecraft')) return '/minecraft.jpg';
  return `/${slug}.png`;
}

function formatSlugTitle(slug: string): string {
  return slug
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

const PAGE_BATCH = 24;

export default function Home() {
  const totalUsers = '500+';
  const successOrders = '1,200+';
  const avgDeliveryTime = '5s';

  const [activeCategory, setActiveCategory] = useState<'All' | 'Favorit' | 'Topup Games' | 'Gift Card & Voucher' | 'VPN'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [games, setGames] = useState<GameCardItem[]>(BASE_GAMES);
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_BATCH);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(['mobile-legends', 'pubg-uc', 'magic-chess', 'smile-coin']);

  // Load saved favorites & cached catalog instantly
  useEffect(() => {
    try {
      const saved = localStorage.getItem('painggyi_favorites');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setFavoriteIds(parsed);
      }
      const cachedCatalog = sessionStorage.getItem('painggyi_catalog_v1');
      if (cachedCatalog) {
        const parsedCat = JSON.parse(cachedCatalog);
        if (Array.isArray(parsedCat) && parsedCat.length > 0) setGames(parsedCat);
      }
    } catch {}
  }, []);

  const toggleFavorite = (e: React.MouseEvent, gameId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setFavoriteIds((prev) => {
      const exists = prev.includes(gameId);
      const next = exists ? prev.filter((id) => id !== gameId) : [...prev, gameId];
      try {
        localStorage.setItem('painggyi_favorites', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Load all imported FazerCards categories & group mappings from Supabase game_prices
  useEffect(() => {
    const fetchAllCatalog = async () => {
      try {
        const { data, error } = await supabase.from('game_prices').select('id, category, bonus');
        if (error || !data || data.length === 0) return;

        let groupMap: Record<string, string> = {};
        const groupRow = data.find((r: any) => r.id === '__group_config__');
        if (groupRow?.bonus) {
          try {
            groupMap = JSON.parse(String(groupRow.bonus));
          } catch {}
        }

        const uniqueCats = new Set<string>();
        data.forEach((row: any) => {
          const cat = String(row.category || '').trim();
          if (!cat || cat === '__system__') return;
          uniqueCats.add(cat);
        });

        const updatedBase = BASE_GAMES.map((g) => {
          if (g.dbCat && groupMap[g.dbCat]) {
            return { ...g, category: mapGroupToCategory(g.dbCat, groupMap[g.dbCat]) };
          }
          return g;
        });

        const extraGames: GameCardItem[] = [];
        uniqueCats.forEach((cat) => {
          if (COVERED_DB_CATS.has(cat.toLowerCase())) return;
          extraGames.push({
            id: cat,
            name: formatSlugTitle(cat),
            sub: cat,
            img: guessGameImage(cat),
            category: mapGroupToCategory(cat, groupMap[cat]),
            dbCat: cat,
          });
        });

        const fullList = [...updatedBase, ...extraGames];
        setGames(fullList);
        try {
          sessionStorage.setItem('painggyi_catalog_v1', JSON.stringify(fullList));
        } catch {}
      } catch (err) {
        console.error('Catalog fetch error:', err);
      }
    };

    fetchAllCatalog();
  }, []);

  const filteredGames = useMemo(() => {
    return games.filter((game) => {
      const matchesCat =
        activeCategory === 'All'
          ? true
          : activeCategory === 'Favorit'
          ? favoriteIds.includes(game.id)
          : game.category === activeCategory;

      if (!matchesCat) return false;

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        game.name.toLowerCase().includes(q) ||
        game.sub.toLowerCase().includes(q) ||
        (game.dbCat || '').toLowerCase().includes(q)
      );
    });
  }, [games, activeCategory, favoriteIds, searchQuery]);

  const displayedGames = useMemo(() => {
    if (searchQuery.trim() || activeCategory === 'Favorit') return filteredGames;
    return filteredGames.slice(0, visibleLimit);
  }, [filteredGames, visibleLimit, searchQuery, activeCategory]);

  // ⚡ Lightweight GPU-Accelerated Glass Surfaces (Zero Scroll Stutter on Mobile) ⚡
  const glassCard =
    'bg-[#2C246E]/85 border border-[#C3A9E0]/30 rounded-3xl shadow-[0_12px_28px_rgba(14,10,48,0.45)] transform-gpu';
  const glassSubCard =
    'bg-[#241C61]/85 border border-[#C3A9E0]/25 rounded-2xl shadow-[0_8px_20px_rgba(14,10,48,0.35)] transform-gpu';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#4D3B94]/90 via-[#352C7A]/90 to-[#2C5B7C]/90 border border-[#C3A9E0]/45 rounded-3xl shadow-[0_14px_32px_rgba(24,18,82,0.5)] transform-gpu';
  const activeTabBtn =
    'bg-gradient-to-r from-[#4C9AB2]/85 via-[#413C8F]/90 to-[#C3A9E0]/75 text-white border border-[#C3A9E0]/60';
  const inactiveTabBtn =
    'text-[#C3A9E0]/80 hover:text-white hover:bg-[#C3A9E0]/15 border border-transparent';

  return (
    <main className="min-h-screen pb-28 relative bg-[#191252] text-white font-sans overflow-x-hidden selection:bg-[#C3A9E0]/40">
      
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        {/* ==================== Category Filter Bar ==================== */}
        <div className="max-w-4xl mx-auto px-4 mb-5 mt-2">
          <div className={`flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide p-2.5 rounded-2xl ${glassCard}`}>
             <button 
               onClick={() => { setActiveCategory('All'); setVisibleLimit(PAGE_BATCH); }}
               className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                 activeCategory === 'All' ? activeTabBtn : inactiveTabBtn
               }`}
             >
                <span>✨</span> All ({games.length})
             </button>

             <button 
               onClick={() => setActiveCategory('Favorit')}
               className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                 activeCategory === 'Favorit' ? activeTabBtn : inactiveTabBtn
               }`}
             >
                <span>⭐</span> Favorit ({favoriteIds.length})
             </button>
             
             <button 
               onClick={() => { setActiveCategory('Topup Games'); setVisibleLimit(PAGE_BATCH); }}
               className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                 activeCategory === 'Topup Games' ? activeTabBtn : inactiveTabBtn
               }`}
             >
                <span>🎮</span> Topup Games
             </button>
             
             <button 
               onClick={() => { setActiveCategory('Gift Card & Voucher'); setVisibleLimit(PAGE_BATCH); }}
               className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                 activeCategory === 'Gift Card & Voucher' ? activeTabBtn : inactiveTabBtn
               }`}
             >
                <span>🎫</span> Gift Card &amp; Voucher
             </button>
             
             <button 
               onClick={() => { setActiveCategory('VPN'); setVisibleLimit(PAGE_BATCH); }}
               className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                 activeCategory === 'VPN' ? activeTabBtn : inactiveTabBtn
               }`}
             >
                <span>🛡️</span> VPN
             </button>
          </div>
        </div>

        <div id="games" className="max-w-4xl mx-auto px-4 mb-4 scroll-mt-24 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-[#2C246E]/85 border border-[#C3A9E0]/30 self-start">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4C9AB2]"></span>
            <h2 className="text-[#F5F0DC] text-xs sm:text-sm font-black tracking-wide uppercase">
              {activeCategory === 'Favorit'
                ? '⭐ နှစ်သက်ရာ ဂိမ်းများ (Favorites)'
                : activeCategory === 'All'
                ? 'ရရှိနိုင်သော ဂိမ်းနှင့် ဝန်ဆောင်မှုများ'
                : activeCategory}
            </h2>
          </div>

          <input
            type="text"
            placeholder="🔍 Search game or service..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-[#191252]/85 border border-[#C3A9E0]/30 rounded-2xl px-4 py-2 text-xs text-white placeholder-[#C3A9E0]/55 focus:outline-none focus:border-[#4C9AB2] w-full sm:w-64"
          />
        </div>

        {/* ==================== Games List (60fps GPU Cards) ==================== */}
        {displayedGames.length === 0 ? (
          <div className="max-w-4xl mx-auto px-4">
            <div className={`p-10 text-center ${glassSubCard}`}>
              <p className="text-sm font-bold text-[#F5F0DC] mb-2">
                {activeCategory === 'Favorit'
                  ? 'Favorit မှတ်ထားသော ဂိမ်းမရှိသေးပါ (ကတ်ပေါ်ရှိ ★ ကြယ်ကိုနှိပ်ပြီး ထည့်နိုင်ပါသည်)'
                  : 'ရှာဖွေနေသော ဂိမ်းမတွေ့ပါ'}
              </p>
              <button
                onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
                className="mt-3 px-5 py-2 rounded-full text-xs font-black bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] text-[#191252]"
              >
                Show All Games
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="max-w-4xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
              {displayedGames.map((game) => {
                const isFav = favoriteIds.includes(game.id);
                return (
                  <Link
                    key={game.id}
                    href={`/topup/${game.id}`}
                    className={`overflow-hidden transition-transform duration-150 hover:-translate-y-1 hover:border-[#C3A9E0]/60 flex flex-col group relative ${glassCard}`}
                  >
                    {/* ★ Favorite Star Toggle Button */}
                    <button
                      type="button"
                      onClick={(e) => toggleFavorite(e, game.id)}
                      title={isFav ? 'Remove from Favorit' : 'Add to Favorit'}
                      className={`absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full border flex items-center justify-center text-sm transition-colors duration-150 ${
                        isFav
                          ? 'bg-[#3B307A]/95 border-amber-300/80 text-amber-300'
                          : 'bg-[#191252]/80 border-[#C3A9E0]/30 text-[#C3A9E0]/75 hover:text-amber-200'
                      }`}
                    >
                      {isFav ? '★' : '☆'}
                    </button>

                    <div className="w-full h-32 sm:h-36 md:h-44 relative bg-[#191252]/75 overflow-hidden flex items-center justify-center">
                      <img 
                        src={game.img} 
                        alt={game.name} 
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        onError={(e) => {
                          const target = e.currentTarget;
                          const step = target.dataset.fallbackStep || '0';
                          if (step === '0' && game.dbCat && !target.src.endsWith(`/${game.dbCat}.jpg`)) {
                            target.dataset.fallbackStep = '1';
                            target.src = `/${game.dbCat}.jpg`;
                          } else if (step !== '2' && !target.src.endsWith('/painggyi-logo-clear.png')) {
                            target.dataset.fallbackStep = '2';
                            target.src = '/painggyi-logo-clear.png';
                            target.className = 'w-16 h-16 object-contain opacity-75';
                          }
                        }}
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#191252]/75 via-transparent to-transparent" />
                    </div>
                    
                    <div className="p-3 sm:p-4 flex flex-col justify-between flex-1">
                      <div>
                        <h3 className="text-white font-bold text-xs sm:text-sm truncate group-hover:text-[#F5F0DC]">
                          {game.name}
                        </h3>
                        <p className="text-[#C3A9E0]/75 font-medium text-[9px] sm:text-[10px] truncate mt-0.5">{game.sub}</p>
                      </div>
                      
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#C3A9E0]/20">
                         <span className="text-[#C3A9E0]/80 text-[9px] sm:text-[10px] font-semibold group-hover:text-[#8ee3fc]">
                           View details
                         </span>
                         <div className="w-6 h-6 rounded-full bg-[#281E76] border border-[#C3A9E0]/35 flex items-center justify-center text-[#C3A9E0] group-hover:bg-gradient-to-r group-hover:from-[#4C9AB2] group-hover:to-[#C3A9E0] group-hover:text-[#191252]">
                           <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path></svg>
                         </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {displayedGames.length < filteredGames.length && (
              <div className="max-w-4xl mx-auto px-4 mt-6 text-center">
                <button
                  onClick={() => setVisibleLimit((prev) => prev + PAGE_BATCH)}
                  className="px-7 py-3 rounded-full text-xs font-black uppercase tracking-wider bg-[#2C246E]/90 hover:bg-[#413C8F] text-[#F5F0DC] border border-[#C3A9E0]/45 transition-colors duration-150"
                >
                  Load More ({filteredGames.length - displayedGames.length} more) ↓
                </button>
              </div>
            )}
          </>
        )}

        {/* ==================== 1. How it Works ==================== */}
        <div className="max-w-5xl mx-auto px-4 mt-20">
          <h2 className="text-2xl sm:text-3xl font-black text-white mb-2 uppercase tracking-tight">
            Fully Automated.{' '}
            <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent italic">
              Instant Delivery.
            </span>
          </h2>
          <p className="text-[#C3A9E0]/80 text-xs sm:text-sm mb-8 font-medium max-w-2xl">
            Powered by our advanced auto-bot system. No waiting time, top up directly and get your diamonds in seconds.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`p-8 relative overflow-hidden transition-transform duration-150 hover:-translate-y-1 ${glassIridescentCard}`}>
               <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">01</div>
               <h3 className="text-lg font-black text-[#F5F0DC] mb-3 relative z-10 uppercase tracking-wide">Select Your Game</h3>
               <p className="text-white/80 text-xs relative z-10 leading-relaxed">Choose Mobile Legends, PUBG, or any other supported game. Select the diamond package you need.</p>
            </div>
            
            <div className={`p-8 relative overflow-hidden transition-transform duration-150 hover:-translate-y-1 ${glassCard}`}>
               <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">02</div>
               <h3 className="text-lg font-black text-[#F5F0DC] mb-3 relative z-10 uppercase tracking-wide">Enter Game ID</h3>
               <p className="text-[#C3A9E0]/85 text-xs relative z-10 leading-relaxed">Carefully input your User ID &amp; Zone ID. Our system will automatically verify your account before processing.</p>
            </div>

            <div className={`p-8 relative overflow-hidden transition-transform duration-150 hover:-translate-y-1 ${glassCard}`}>
               <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">03</div>
               <h3 className="text-lg font-black text-[#F5F0DC] mb-3 relative z-10 uppercase tracking-wide">Auto Processing</h3>
               <p className="text-[#C3A9E0]/85 text-xs relative z-10 leading-relaxed">Once you confirm the payment from your wallet, our bot completes the order in less than 5 seconds.</p>
            </div>
          </div>
        </div>

        {/* ==================== 2. Statistics ==================== */}
        <div className="max-w-5xl mx-auto px-4 mt-20 flex flex-col md:flex-row gap-10 items-center">
          <div className="w-full md:w-2/5">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4 leading-tight uppercase tracking-tight">
              Trust the <br/>
              <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent italic">
                System.
              </span>
            </h2>
            <p className="text-[#C3A9E0]/80 text-sm font-medium leading-relaxed">
              We provide a secure, fast, and automated gaming top-up experience. Thousands of gamers trust Paing Gyi Shop for their daily needs.
            </p>
            <Link href="#games">
              <button className="mt-6 bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white text-sm font-black py-3.5 px-8 rounded-full border border-[#C3A9E0]/55 transition-transform duration-150 hover:-translate-y-0.5 uppercase tracking-wider">
                Top up now
              </button>
            </Link>
          </div>
          
          <div className={`w-full md:w-3/5 grid grid-cols-2 gap-4 p-4 ${glassCard}`}>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-[#8ee3fc] text-[10px] font-bold uppercase tracking-wider mb-2">Active Users</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{totalUsers}</h4>
             </div>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-[#C3A9E0] text-[10px] font-bold uppercase tracking-wider mb-2">Supported Products</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{games.length}+</h4>
             </div>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-emerald-300 text-[10px] font-bold uppercase tracking-wider mb-2">Successful Orders</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{successOrders}</h4>
             </div>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-[#F5F0DC] text-[10px] font-bold uppercase tracking-wider mb-2">Avg. Delivery Time</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{avgDeliveryTime}</h4>
             </div>
          </div>
        </div>

        {/* ==================== 3. FAQ Section ==================== */}
        <div className="max-w-3xl mx-auto px-4 mt-24">
          <h2 className="text-2xl sm:text-3xl font-black text-white text-center mb-10 uppercase tracking-tight">
            Things users{' '}
            <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent italic">
              ask often.
            </span>
          </h2>
          <div className="space-y-4">
             <details className={`group overflow-hidden cursor-pointer ${glassSubCard}`}>
                <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                   ငွေမဖြည့်ဘဲ တိုက်ရိုက်ဝယ်လို့ရနိုင်လား?
                   <span className="text-[#4C9AB2] text-2xl group-open:rotate-45 transition-transform duration-150">+</span>
                </summary>
                <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                   ရပါတယ်။ KPay, Wave Money တို့ဖြင့် ငွေလွှဲပြေစာ (Screenshot) တင်ပြီး တိုက်ရိုက် ဝယ်ယူနိုင်ပါတယ်။ အက်မင်မှ စစ်ဆေးပြီး မိနစ်ပိုင်းအတွင်း စိန်ရောက်ရှိပါမည်။
                </div>
             </details>
             
             <details className={`group overflow-hidden cursor-pointer ${glassSubCard}`}>
                <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                   Wallet ငွေဖြည့်ချင်ရင် ဘယ်အချိန်ကနေ ဘယ်အချိန်အတွင်း ဖြည့်လို့ရလဲ
                   <span className="text-[#4C9AB2] text-2xl group-open:rotate-45 transition-transform duration-150">+</span>
                </summary>
                <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                   Website မှတဆင့် 24 နာရီ အချိန်မရွေး ငွေဖြည့်သွင်းနိုင်ပါတယ်။ Wallet ထဲတွင် ငွေရှိပါက Auto Bot မှ စိန်ကို ချက်ချင်း (Auto) လွှဲပေးသွားမည် ဖြစ်ပါသည်။
                </div>
             </details>

             <details className={`group overflow-hidden cursor-pointer ${glassSubCard}`}>
                <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                   Owner ကိုဘယ်လိုဆက်သွယ်ရမလဲ
                   <span className="text-[#4C9AB2] text-2xl group-open:rotate-45 transition-transform duration-150">+</span>
                </summary>
                <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                   အခက်အခဲ တစ်စုံတစ်ရာ ရှိပါက Telegram Bot သို့မဟုတ် Page Messenger မှတဆင့် အချိန်မရွေး ဆက်သွယ် မေးမြန်းနိုင်ပါသည်။
                </div>
             </details>
          </div>
        </div>

        {/* ==================== 4. Footer ==================== */}
        <footer className={`max-w-5xl mx-auto px-4 mt-24 pt-12 pb-28 md:pb-12 rounded-b-none ${glassCard}`}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12 px-6">
            <div className="col-span-1 md:col-span-1">
               <h3 className="text-xl font-black text-white mb-4 uppercase">
                 PAING GYI{' '}
                 <span className="bg-gradient-to-r from-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent">
                   SHOP
                 </span>
               </h3>
               <p className="text-[#C3A9E0]/75 font-medium text-xs leading-relaxed mb-4">
                 Fast, reliable, and automated gaming top-ups. Buy premium subscriptions and get instant delivery 24/7 with our Auto-bot.
               </p>
            </div>
            
            <div>
               <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">Navigation</h4>
               <ul className="space-y-3 text-[#C3A9E0]/75 font-semibold text-sm">
                 <li><Link href="/" className="hover:text-[#8ee3fc]">Home</Link></li>
                 <li><Link href="/account" className="hover:text-[#8ee3fc]">My Account</Link></li>
                 <li><Link href="/history" className="hover:text-[#8ee3fc]">Track Order</Link></li>
               </ul>
            </div>
            
            <div>
               <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">Help</h4>
               <ul className="space-y-3 text-[#C3A9E0]/75 font-semibold text-sm">
                 <li><Link href="#" className="hover:text-[#8ee3fc]">Telegram Support</Link></li>
                 <li><Link href="#" className="hover:text-[#8ee3fc]">Facebook Page</Link></li>
                 <li><Link href="#" className="hover:text-[#8ee3fc]">Terms &amp; Conditions</Link></li>
               </ul>
            </div>
            
            <div>
               <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">Payment Methods</h4>
               <div className="flex flex-wrap gap-2">
                  <span className="bg-[#281E76] border border-[#C3A9E0]/35 text-xs text-[#F5F0DC] px-3 py-1.5 rounded-xl font-bold tracking-wide">KBZ Pay</span>
                  <span className="bg-[#281E76] border border-[#C3A9E0]/35 text-xs text-[#F5F0DC] px-3 py-1.5 rounded-xl font-bold tracking-wide">Wave Pay</span>
                  <span className="bg-[#281E76] border border-[#C3A9E0]/35 text-xs text-[#F5F0DC] px-3 py-1.5 rounded-xl font-bold tracking-wide">Website Wallet</span>
               </div>
               <p className="text-[#C3A9E0]/70 font-semibold text-[10px] mt-4 flex items-center gap-1.5">
                 <svg className="w-3.5 h-3.5 text-[#4C9AB2]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                 Encrypted secure transactions
               </p>
            </div>
          </div>
          
          <div className="text-center text-[#C3A9E0]/55 font-semibold text-[10px] pb-6 border-t border-[#C3A9E0]/15 pt-6">
             © 2026 Paing Gyi Game Store. All rights reserved.
          </div>
        </footer>

      </div>
    </main>
  );
}