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
  minPrice?: number;
}

const BASE_GAMES: GameCardItem[] = [
  // --- 🎮 Topup Games ---
  { id: 'mobile-legends', name: 'Mobile Legend', sub: 'Myanmar (Global)', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_global', minPrice: 3461 },
  { id: 'mobile-legends-br', name: 'Mobile Legend', sub: 'Brazil', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_brazil', minPrice: 3500 },
  { id: 'mobile-legends-ph', name: 'Mobile Legend', sub: 'Philippines', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_philippines', minPrice: 900 },
  { id: 'magic-chess', name: 'Magic Chess', sub: 'Myanmar (Global)', img: '/MCGG.png', category: 'Topup Games', dbCat: 'magic_chess_gogo_global', minPrice: 900 },
  { id: 'pubg-uc', name: 'PUBG UC', sub: 'Global', img: '/pubg.png', category: 'Topup Games', dbCat: 'pubg_mobile_manual', minPrice: 4106 },
  { id: 'uc-pack', name: 'UC pack', sub: 'Global', img: '/Pubgucpack.png', category: 'Topup Games', dbCat: 'ucPack', minPrice: 4100 },
  { id: 'heartopia', name: 'Heartopia', sub: 'Game Topup', img: '/heartopia.png', category: 'Topup Games', dbCat: 'heartopia', minPrice: 2500 },
  { id: 'aniimo', name: 'Aniimo', sub: 'Global', img: '/Aniimo.jpg', category: 'Topup Games', dbCat: 'aniimo', minPrice: 3900 },
  { id: 'eafc-id', name: 'EAFC Mobile', sub: 'ID Server', img: '/eafc.jpg', category: 'Topup Games', dbCat: 'eafc_mobile_id', minPrice: 1500 },
  { id: 'eafc-my', name: 'EAFC Mobile', sub: 'MY Server', img: '/eafc.jpg', category: 'Topup Games', dbCat: 'eafc_mobile_my', minPrice: 2100 },
  { id: 'genshin-auto', name: 'Genshin Impact', sub: 'Auto Via Login', img: '/genshin.jpg', category: 'Topup Games', dbCat: 'genshin_impact_login', minPrice: 3600 },
  { id: 'genshin-global', name: 'Genshin Impact', sub: 'Global', img: '/genshin.jpg', category: 'Topup Games', dbCat: 'genshin_impact_global', minPrice: 4500 },

  // --- 🎫 Gift Card & Voucher ---
  { id: 'telegram', name: 'Telegram Premium', sub: 'Social App', img: '/telegram.png', category: 'Gift Card & Voucher', dbCat: 'telegram', minPrice: 3552 },
  { id: 'smile-coin', name: 'Smile coin', sub: 'Game Currency', img: '/smile_coin.png', category: 'Gift Card & Voucher', dbCat: 'smileCoin', minPrice: 24400 },
  { id: 'spotify', name: 'Spotify', sub: 'Premium', img: '/Spotify.jpg', category: 'Gift Card & Voucher', dbCat: 'spotify', minPrice: 8500 },
  { id: 'discord', name: 'Discord', sub: 'Global', img: '/discord.jpg', category: 'Gift Card & Voucher', dbCat: 'discord_global', minPrice: 20000 },
  { id: 'appstore', name: 'App Store & iTunes', sub: 'US Region', img: '/appstore.jpg', category: 'Gift Card & Voucher', dbCat: 'app_store_itunes_us', minPrice: 10000 },
  { id: 'netflix-us', name: 'Netflix', sub: 'US Region', img: '/netflix-us.jpg', category: 'Gift Card & Voucher', dbCat: 'netflix_us', minPrice: 63000 },
  { id: 'capcut', name: 'CapCut', sub: 'Pro Subscription', img: '/capcut.jpg', category: 'Gift Card & Voucher', dbCat: 'capcut', minPrice: 27500 },
  { id: 'roblox-id', name: 'Roblox', sub: 'ID Region', img: '/roblox.jpg', category: 'Gift Card & Voucher', dbCat: 'roblox_id', minPrice: 11500 },
  { id: 'roblox-global', name: 'Roblox', sub: 'Global', img: '/roblox-global.jpg', category: 'Gift Card & Voucher', dbCat: 'roblox_global', minPrice: 4000 },
  { id: 'robux-us', name: 'Roblox Robux', sub: 'US Region', img: '/roblox.jpg', category: 'Gift Card & Voucher', dbCat: 'roblox_robux_us', minPrice: 4000 },
  { id: 'minecraft', name: 'Minecraft', sub: 'Minecoins', img: '/minecraft.jpg', category: 'Gift Card & Voucher', dbCat: 'minecraft_minecoins', minPrice: 18600 },

  // --- 🛡️ VPN ---
  { id: 'jump-jump-vpn', name: 'Jump Jump VPN', sub: 'VPN Subscription', img: '/JumpJump vpn.jpg', category: 'VPN', dbCat: 'jumpjump', minPrice: 10000 },
  { id: 'express-vpn', name: 'Express VPN', sub: 'VPN Subscription', img: '/Express Vpn.jpg', category: 'VPN', dbCat: 'expressvpn', minPrice: 2000 },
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

const PAGE_BATCH = 30;

export default function Home() {
  const totalUsers = '500+';
  const successOrders = '1,200+';
  const avgDeliveryTime = '5s';

  const [activeCategory, setActiveCategory] = useState<'All' | 'Favorit' | 'Topup Games' | 'Gift Card & Voucher' | 'VPN'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [games, setGames] = useState<GameCardItem[]>(BASE_GAMES);
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_BATCH);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(['mobile-legends', 'pubg-uc', 'magic-chess', 'smile-coin']);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('painggyi_favorites');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setFavoriteIds(parsed);
      }
      const cachedCatalog = sessionStorage.getItem('painggyi_catalog_v2');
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

  useEffect(() => {
    const fetchAllCatalog = async () => {
      try {
        const { data, error } = await supabase.from('game_prices').select('id, category, bonus, price');
        if (error || !data || data.length === 0) return;

        let groupMap: Record<string, string> = {};
        const groupRow = data.find((r: any) => r.id === '__group_config__');
        if (groupRow?.bonus) {
          try {
            groupMap = JSON.parse(String(groupRow.bonus));
          } catch {}
        }

        const uniqueCats = new Set<string>();
        const minPriceByCat: Record<string, number> = {};

        data.forEach((row: any) => {
          const cat = String(row.category || '').trim();
          if (!cat || cat === '__system__') return;
          uniqueCats.add(cat);

          const p = Number(row.price);
          const key = cat.toLowerCase();
          if (p > 0 && (!minPriceByCat[key] || p < minPriceByCat[key])) {
            minPriceByCat[key] = p;
          }
        });

        const updatedBase = BASE_GAMES.map((g) => {
          const dbKey = g.dbCat?.toLowerCase();
          const dbMin = dbKey ? minPriceByCat[dbKey] : undefined;
          const mappedCategory = g.dbCat && groupMap[g.dbCat]
            ? mapGroupToCategory(g.dbCat, groupMap[g.dbCat])
            : g.category;

          return {
            ...g,
            category: mappedCategory,
            minPrice: dbMin ?? g.minPrice,
          };
        });

        const extraGames: GameCardItem[] = [];
        uniqueCats.forEach((cat) => {
          if (COVERED_DB_CATS.has(cat.toLowerCase())) return;
          extraGames.push({
            id: cat,
            name: formatSlugTitle(cat),
            sub: 'Global',
            img: guessGameImage(cat),
            category: mapGroupToCategory(cat, groupMap[cat]),
            dbCat: cat,
            minPrice: minPriceByCat[cat.toLowerCase()],
          });
        });

        const fullList = [...updatedBase, ...extraGames];
        setGames(fullList);
        try {
          sessionStorage.setItem('painggyi_catalog_v2', JSON.stringify(fullList));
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

  // Top 3 Editorial Magazine Picks
  const magazineFeatured = useMemo(() => {
    const pickIds = ['mobile-legends', 'pubg-uc', 'magic-chess'];
    const found = pickIds
      .map((id) => games.find((g) => g.id === id))
      .filter((g): g is GameCardItem => Boolean(g));
    return found.length === 3 ? found : games.slice(0, 3);
  }, [games]);

  const showMagazineHero = activeCategory === 'All' && !searchQuery.trim() && magazineFeatured.length >= 3;

  // Theme section surfaces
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
      <style>{`
        /* ==================== Magazine Responsive Breakpoints ==================== */
        /* Phone (< 480px): Neat 3-Column White Cards + Compact Cover */
        .pg-mag-container {
          width: 100%;
          max-width: 1120px;
          margin-left: auto;
          margin-right: auto;
          padding-left: 12px;
          padding-right: 12px;
        }

        .pg-mag-spotlight {
          display: grid;
          grid-template-columns: 1fr;
          gap: 10px;
        }

        .pg-mag-side-stack {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
        }

        .pg-mag-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }

        .pg-card-radius {
          border-radius: 14px;
        }

        .pg-card-body {
          padding: 8px 8px 9px;
        }

        .pg-card-title {
          font-size: 11px;
          line-height: 1.25;
        }

        .pg-card-sub {
          font-size: 9px;
          line-height: 1.2;
        }

        .pg-card-price-row {
          margin-top: 8px;
        }

        .pg-price-from {
          display: none;
        }

        .pg-card-price {
          font-size: 10px;
        }

        .pg-card-arrow {
          width: 20px;
          height: 20px;
        }

        .pg-card-fav {
          width: 22px;
          height: 22px;
          top: 6px;
          right: 6px;
          font-size: 10px;
        }

        /* Tablet (>= 480px) */
        @media (min-width: 480px) {
          .pg-mag-container {
            padding-left: 16px;
            padding-right: 16px;
          }
          .pg-mag-spotlight {
            gap: 12px;
          }
          .pg-mag-side-stack {
            gap: 12px;
          }
          .pg-mag-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 12px;
          }
          .pg-card-radius {
            border-radius: 18px;
          }
          .pg-card-body {
            padding: 11px 12px 12px;
          }
          .pg-card-title {
            font-size: 12.5px;
          }
          .pg-card-sub {
            font-size: 10.5px;
          }
          .pg-card-price-row {
            margin-top: 12px;
          }
          .pg-price-from {
            display: inline;
          }
          .pg-card-price {
            font-size: 11px;
          }
          .pg-card-arrow {
            width: 24px;
            height: 24px;
          }
          .pg-card-fav {
            width: 26px;
            height: 26px;
            top: 8px;
            right: 8px;
            font-size: 12px;
          }
        }

        /* Laptop (>= 768px) */
        @media (min-width: 768px) {
          .pg-mag-spotlight {
            grid-template-columns: 1.35fr 1fr;
            gap: 16px;
          }
          .pg-mag-side-stack {
            grid-template-columns: 1fr;
            gap: 14px;
          }
          .pg-mag-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 14px;
          }
          .pg-card-radius {
            border-radius: 20px;
          }
          .pg-card-body {
            padding: 12px 14px 14px;
          }
          .pg-card-title {
            font-size: 13px;
          }
          .pg-card-sub {
            font-size: 11px;
          }
          .pg-card-arrow {
            width: 26px;
            height: 26px;
          }
        }

        /* Desktop (>= 1024px) */
        @media (min-width: 1024px) {
          .pg-mag-spotlight {
            grid-template-columns: 1.45fr 1fr;
            gap: 18px;
          }
          .pg-mag-grid {
            grid-template-columns: repeat(5, minmax(0, 1fr));
            gap: 16px;
          }
          .pg-card-body {
            padding: 13px 14px 14px;
          }
          .pg-card-title {
            font-size: 13.5px;
          }
        }
      `}</style>

      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        {/* ==================== Category Filter Bar ==================== */}
        <div className="pg-mag-container mb-5 mt-2">
          <div className={`flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide p-2 sm:p-2.5 rounded-2xl ${glassCard}`}>
            <button
              onClick={() => { setActiveCategory('All'); setVisibleLimit(PAGE_BATCH); }}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                activeCategory === 'All' ? activeTabBtn : inactiveTabBtn
              }`}
            >
              <span>✨</span> All ({games.length})
            </button>

            <button
              onClick={() => setActiveCategory('Favorit')}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                activeCategory === 'Favorit' ? activeTabBtn : inactiveTabBtn
              }`}
            >
              <span>⭐</span> Favorit ({favoriteIds.length})
            </button>

            <button
              onClick={() => { setActiveCategory('Topup Games'); setVisibleLimit(PAGE_BATCH); }}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                activeCategory === 'Topup Games' ? activeTabBtn : inactiveTabBtn
              }`}
            >
              <span>🎮</span> Topup Games
            </button>

            <button
              onClick={() => { setActiveCategory('Gift Card & Voucher'); setVisibleLimit(PAGE_BATCH); }}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                activeCategory === 'Gift Card & Voucher' ? activeTabBtn : inactiveTabBtn
              }`}
            >
              <span>🎫</span> Gift Card &amp; Voucher
            </button>

            <button
              onClick={() => { setActiveCategory('VPN'); setVisibleLimit(PAGE_BATCH); }}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                activeCategory === 'VPN' ? activeTabBtn : inactiveTabBtn
              }`}
            >
              <span>🛡️</span> VPN
            </button>
          </div>
        </div>

        {/* ==================== Magazine Editorial Spotlight ==================== */}
        {showMagazineHero && (
          <section className="pg-mag-container mb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="inline-flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#C9A04E]" />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-[#EFE3C8]">
                  Magazine Spotlight · Featured
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#C9A04E]">
                Instant Auto-Fill
              </span>
            </div>

            <div className="pg-mag-spotlight">
              {/* Primary Editorial Cover Card (White) */}
              {(() => {
                const lead = magazineFeatured[0];
                return (
                  <Link
                    href={`/topup/${lead.id}`}
                    className="bg-white rounded-[20px] overflow-hidden border-2 border-transparent hover:border-[#B5141B] shadow-[0_12px_28px_rgba(12,6,18,0.3)] transition-all duration-200 hover:-translate-y-0.5 flex flex-row min-[768px]:flex-col group transform-gpu"
                  >
                    <div className="w-[116px] min-[480px]:w-[155px] min-[768px]:w-full aspect-square min-[768px]:aspect-[16/9] shrink-0 bg-[#F3F4F6] relative overflow-hidden">
                      <span className="absolute top-2 left-2 z-10 px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-[#B5141B] text-white shadow">
                        HOT PICK
                      </span>
                      <img
                        src={lead.img}
                        alt={lead.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-3.5 min-[768px]:p-5 bg-white flex flex-col justify-between flex-1 min-w-0">
                      <div>
                        <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-[#B5141B] mb-1">
                          Editor&apos;s Choice · #1 Best Seller
                        </p>
                        <h3 className="text-[#111827] font-black text-sm min-[480px]:text-base min-[768px]:text-xl leading-tight truncate">
                          {lead.name}
                        </h3>
                        <p className="text-[#6B7280] text-[11px] min-[768px]:text-xs font-medium mt-0.5">
                          {lead.sub} — 24/7 Automated Instant Delivery
                        </p>
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#F3F4F6]">
                        <span className="text-[#6B7280] text-[11px] sm:text-xs font-medium">
                          from <strong className="text-[#111827] font-black text-xs sm:text-sm">K {(lead.minPrice || 3461).toLocaleString()}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B5141B] text-white text-[10px] sm:text-xs font-black group-hover:bg-[#991117] transition-colors">
                          Top Up →
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })()}

              {/* Right 2 Editorial Side Cards (White) */}
              <div className="pg-mag-side-stack">
                {magazineFeatured.slice(1, 3).map((item, idx) => (
                  <Link
                    key={item.id}
                    href={`/topup/${item.id}`}
                    className="bg-white rounded-[16px] min-[768px]:rounded-[20px] overflow-hidden border-2 border-transparent hover:border-[#B5141B] shadow-[0_8px_22px_rgba(12,6,18,0.26)] transition-all duration-200 hover:-translate-y-0.5 flex flex-col min-[768px]:flex-row group transform-gpu"
                  >
                    <div className="w-full min-[768px]:w-[126px] aspect-[16/10] min-[768px]:aspect-square shrink-0 bg-[#F3F4F6] relative overflow-hidden">
                      <span className="absolute top-1.5 left-1.5 z-10 px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] font-black uppercase bg-[#111827]/80 text-[#EFE3C8]">
                        #{idx + 2} TRENDING
                      </span>
                      <img
                        src={item.img}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-2.5 min-[768px]:p-4 bg-white flex flex-col justify-between flex-1 min-w-0">
                      <div>
                        <h4 className="text-[#111827] font-extrabold text-[12px] min-[768px]:text-sm truncate">
                          {item.name}
                        </h4>
                        <p className="text-[#9CA3AF] text-[10px] min-[768px]:text-[11px] font-medium truncate mt-0.5">
                          {item.sub}
                        </p>
                      </div>
                      <div className="flex items-center justify-between mt-2.5">
                        <span className="text-[#6B7280] text-[10px] min-[768px]:text-[11px] font-medium truncate">
                          <span className="pg-price-from">from </span>
                          <strong className="text-[#111827] font-extrabold">K {(item.minPrice || 900).toLocaleString()}</strong>
                        </span>
                        <span className="w-6 h-6 rounded-full bg-[#F3F4F6] text-[#4B5563] flex items-center justify-center shrink-0 transition-colors group-hover:bg-[#B5141B] group-hover:text-white">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.3" d="M5 12h14m-6-6l6 6-6 6" />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ==================== Section Header + Search ==================== */}
        <div id="games" className="pg-mag-container mb-3.5 scroll-mt-24 flex flex-col min-[480px]:flex-row min-[480px]:items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#2C246E]/85 border border-[#C3A9E0]/30 self-start">
            <span className="w-2 h-2 rounded-full bg-[#C9A04E]" />
            <h2 className="text-[#F5F0DC] text-[11px] sm:text-sm font-black tracking-wide uppercase">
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
            className="bg-[#191252]/85 border border-[#C3A9E0]/30 rounded-2xl px-3.5 py-2 text-xs text-white placeholder-[#C3A9E0]/55 focus:outline-none focus:border-[#C9A04E] w-full min-[480px]:w-56 min-[768px]:w-64"
          />
        </div>

        {/* ==================== Games Grid (White Cards — 3 Phone / 3 Tablet / 4 Laptop / 5 Desktop) ==================== */}
        {displayedGames.length === 0 ? (
          <div className="pg-mag-container">
            <div className={`p-10 text-center ${glassSubCard}`}>
              <p className="text-sm font-bold text-[#F5F0DC] mb-2">
                {activeCategory === 'Favorit'
                  ? 'Favorit မှတ်ထားသော ဂိမ်းမရှိသေးပါ (ကတ်ပေါ်ရှိ ★ ကြယ်ကိုနှိပ်ပြီး ထည့်နိုင်ပါသည်)'
                  : 'ရှာဖွေနေသော ဂိမ်းမတွေ့ပါ'}
              </p>
              <button
                onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
                className="mt-3 px-5 py-2 rounded-full text-xs font-black bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] text-white"
              >
                Show All Games
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="pg-mag-container">
              <div className="pg-mag-grid">
                {displayedGames.map((game) => {
                  const isFav = favoriteIds.includes(game.id);
                  return (
                    <Link
                      key={game.id}
                      href={`/topup/${game.id}`}
                      className="pg-card-radius bg-white overflow-hidden border-2 border-transparent hover:border-[#B5141B] active:border-[#B5141B] shadow-[0_8px_20px_rgba(10,6,18,0.28)] hover:shadow-[0_14px_28px_rgba(181,20,27,0.3)] transition-all duration-200 hover:-translate-y-1 flex flex-col group relative transform-gpu"
                    >
                      {/* ★ Subtle Favorite Star */}
                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(e, game.id)}
                        title={isFav ? 'Remove from Favorit' : 'Add to Favorit'}
                        className={`pg-card-fav absolute z-20 rounded-full border flex items-center justify-center transition-colors duration-150 shadow-sm ${
                          isFav
                            ? 'bg-[#B5141B] border-[#EFE3C8]/80 text-[#FDE047]'
                            : 'bg-black/45 border-white/35 text-white/90 hover:bg-black/65'
                        }`}
                      >
                        {isFav ? '★' : '☆'}
                      </button>

                      {/* Top Crisp Full-Bleed Square Artwork */}
                      <div className="w-full aspect-square relative bg-[#F3F4F6] overflow-hidden flex items-center justify-center">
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
                              target.className = 'w-12 h-12 object-contain opacity-80';
                            }
                          }}
                        />
                      </div>

                      {/* Bottom Pure White Card Info */}
                      <div className="pg-card-body bg-white flex flex-col justify-between flex-1 min-w-0">
                        <div className="min-w-0">
                          <h3 className="pg-card-title text-[#111827] font-extrabold truncate">
                            {game.name}
                          </h3>
                          <p className="pg-card-sub text-[#9CA3AF] font-medium truncate mt-0.5">
                            {game.sub}
                          </p>
                        </div>

                        <div className="pg-card-price-row flex items-center justify-between gap-1">
                          {game.minPrice ? (
                            <span className="pg-card-price text-[#9CA3AF] font-medium truncate">
                              <span className="pg-price-from">from </span>
                              <strong className="text-[#1F2937] font-extrabold">
                                K {game.minPrice.toLocaleString()}
                              </strong>
                            </span>
                          ) : (
                            <span className="pg-card-price text-[#6B7280] font-semibold truncate">
                              Details
                            </span>
                          )}

                          <div className="pg-card-arrow rounded-full bg-[#F3F4F6] text-[#4B5563] flex items-center justify-center shrink-0 transition-colors duration-200 group-hover:bg-[#B5141B] group-hover:text-white">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.3" d="M5 12h14m-6-6l6 6-6 6" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {displayedGames.length < filteredGames.length && (
              <div className="pg-mag-container mt-6 text-center">
                <button
                  onClick={() => setVisibleLimit((prev) => prev + PAGE_BATCH)}
                  className="px-7 py-3 rounded-full text-xs font-black uppercase tracking-wider bg-[#2C246E]/90 hover:opacity-95 text-[#F5F0DC] border border-[#C3A9E0]/45 transition-opacity duration-150"
                >
                  Load More ({filteredGames.length - displayedGames.length} more) ↓
                </button>
              </div>
            )}
          </>
        )}

        {/* ==================== 1. How it Works ==================== */}
        <div className="pg-mag-container mt-20">
          <h2 className="text-2xl sm:text-3xl font-black text-white mb-2 uppercase tracking-tight">
            Fully Automated.{' '}
            <span className="bg-gradient-to-r from-[#EFE3C8] via-[#C9A04E] to-[#B5141B] bg-clip-text text-transparent italic">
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
        <div className="pg-mag-container mt-20 flex flex-col md:flex-row gap-10 items-center">
          <div className="w-full md:w-2/5">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4 leading-tight uppercase tracking-tight">
              Trust the <br />
              <span className="bg-gradient-to-r from-[#EFE3C8] via-[#C9A04E] to-[#B5141B] bg-clip-text text-transparent italic">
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
            <span className="bg-gradient-to-r from-[#EFE3C8] via-[#C9A04E] to-[#B5141B] bg-clip-text text-transparent italic">
              ask often.
            </span>
          </h2>
          <div className="space-y-4">
            <details className={`group overflow-hidden cursor-pointer ${glassSubCard}`}>
              <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                ငွေမဖြည့်ဘဲ တိုက်ရိုက်ဝယ်လို့ရနိုင်လား?
                <span className="text-[#C9A04E] text-2xl group-open:rotate-45 transition-transform duration-150">+</span>
              </summary>
              <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                ရပါတယ်။ KPay, Wave Money တို့ဖြင့် ငွေလွှဲပြေစာ (Screenshot) တင်ပြီး တိုက်ရိုက် ဝယ်ယူနိုင်ပါတယ်။ အက်မင်မှ စစ်ဆေးပြီး မိနစ်ပိုင်းအတွင်း စိန်ရောက်ရှိပါမည်။
              </div>
            </details>

            <details className={`group overflow-hidden cursor-pointer ${glassSubCard}`}>
              <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                Wallet ငွေဖြည့်ချင်ရင် ဘယ်အချိန်ကနေ ဘယ်အချိန်အတွင်း ဖြည့်လို့ရလဲ
                <span className="text-[#C9A04E] text-2xl group-open:rotate-45 transition-transform duration-150">+</span>
              </summary>
              <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                Website မှတဆင့် 24 နာရီ အချိန်မရွေး ငွေဖြည့်သွင်းနိုင်ပါတယ်။ Wallet ထဲတွင် ငွေရှိပါက Auto Bot မှ စိန်ကို ချက်ချင်း (Auto) လွှဲပေးသွားမည် ဖြစ်ပါသည်။
              </div>
            </details>

            <details className={`group overflow-hidden cursor-pointer ${glassSubCard}`}>
              <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                Owner ကိုဘယ်လိုဆက်သွယ်ရမလဲ
                <span className="text-[#C9A04E] text-2xl group-open:rotate-45 transition-transform duration-150">+</span>
              </summary>
              <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                အခက်အခဲ တစ်စုံတစ်ရာ ရှိပါက Telegram Bot သို့မဟုတ် Page Messenger မှတဆင့် အချိန်မရွေး ဆက်သွယ် မေးမြန်းနိုင်ပါသည်။
              </div>
            </details>
          </div>
        </div>

        {/* ==================== 4. Footer ==================== */}
        <footer className={`pg-mag-container mt-24 pt-12 pb-28 md:pb-12 rounded-b-none ${glassCard}`}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12 px-6">
            <div className="col-span-1 md:col-span-1">
              <h3 className="text-xl font-black text-white mb-4 uppercase">
                PAING GYI{' '}
                <span className="bg-gradient-to-r from-[#EFE3C8] to-[#C9A04E] bg-clip-text text-transparent">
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
                <li><Link href="/" className="hover:text-[#EFE3C8]">Home</Link></li>
                <li><Link href="/account" className="hover:text-[#EFE3C8]">My Account</Link></li>
                <li><Link href="/history" className="hover:text-[#EFE3C8]">Track Order</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">Help</h4>
              <ul className="space-y-3 text-[#C3A9E0]/75 font-semibold text-sm">
                <li><Link href="#" className="hover:text-[#EFE3C8]">Telegram Support</Link></li>
                <li><Link href="#" className="hover:text-[#EFE3C8]">Facebook Page</Link></li>
                <li><Link href="#" className="hover:text-[#EFE3C8]">Terms &amp; Conditions</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">Payment Methods</h4>
              <div className="flex flex-wrap gap-2">
                <span className="bg-[#5A1014] border border-[#C9A04E]/40 text-xs text-[#EFE3C8] px-3 py-1.5 rounded-xl font-bold tracking-wide">KBZ Pay</span>
                <span className="bg-[#5A1014] border border-[#C9A04E]/40 text-xs text-[#EFE3C8] px-3 py-1.5 rounded-xl font-bold tracking-wide">Wave Pay</span>
                <span className="bg-[#5A1014] border border-[#C9A04E]/40 text-xs text-[#EFE3C8] px-3 py-1.5 rounded-xl font-bold tracking-wide">Website Wallet</span>
              </div>
              <p className="text-[#C3A9E0]/70 font-semibold text-[10px] mt-4 flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-[#C9A04E]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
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