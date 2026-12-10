'use client';

import { useState, useEffect, useMemo } from 'react';
import Navbar from '../components/Navbar';
import CelestialBackground from '../components/CelestialBackground';
import Link from 'next/link';
import { supabase } from '../lib/supabase';
import { useLocale } from '../components/LocaleProvider';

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
  // Mobile Legends (All Servers)
  { id: 'mobile-legends', name: 'Mobile Legend', sub: 'Myanmar (Global)', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_global', minPrice: 3461 },
  { id: 'mobile-legends-br', name: 'Mobile Legend', sub: 'Brazil', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_brazil', minPrice: 3500 },
  { id: 'mobile-legends-ph', name: 'Mobile Legend', sub: 'Philippines', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_philippines', minPrice: 900 },
  { id: 'mobile-legends-id', name: 'Mobile Legend', sub: 'Indonesia', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_indonesia' },
  { id: 'mobile-legends-my', name: 'Mobile Legend', sub: 'Malaysia', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_malaysia' },
  { id: 'mobile-legends-sg', name: 'Mobile Legend', sub: 'Singapore', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_singapore' },
  { id: 'mobile-legends-ru', name: 'Mobile Legend', sub: 'Russia', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_ru' },
  { id: 'mobile-legends-tr', name: 'Mobile Legend', sub: 'Turkey', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_turkey' },
  { id: 'mobile-legends-us', name: 'Mobile Legend', sub: 'United States', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_united_states' },
  { id: 'mobile-legends-special', name: 'Mobile Legend', sub: 'Special', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_special' },
  { id: 'mobile-legends-exclusive', name: 'Mobile Legend', sub: 'Exclusive', img: '/mlbb.png', category: 'Topup Games', dbCat: 'mobile_legends_exclusive' },

  // Magic Chess Go Go (All Servers)
  { id: 'magic-chess', name: 'Magic Chess', sub: 'Myanmar (Global)', img: '/MCGG.png', category: 'Topup Games', dbCat: 'magic_chess_gogo_global', minPrice: 900 },
  { id: 'magic-chess-id', name: 'Magic Chess', sub: 'Indonesia', img: '/MCGG.png', category: 'Topup Games', dbCat: 'magic_chess_gogo_id' },
  { id: 'magic-chess-my', name: 'Magic Chess', sub: 'Malaysia', img: '/MCGG.png', category: 'Topup Games', dbCat: 'magic_chess_gogo_my' },
  { id: 'magic-chess-ru', name: 'Magic Chess', sub: 'Russia', img: '/MCGG.png', category: 'Topup Games', dbCat: 'magic_chess_gogo_ru' },

  // PUBG Mobile
  { id: 'pubg-uc', name: 'PUBG UC', sub: 'Global', img: '/pubg.png', category: 'Topup Games', dbCat: 'pubg_mobile_reserve', minPrice: 4816 },
  { id: 'uc-pack', name: 'UC pack', sub: 'Global', img: '/Pubgucpack.png', category: 'Topup Games', dbCat: 'pubg_mobile_auto', minPrice: 4800 },

  // Other Topup Games
  { id: 'heartopia', name: 'Heartopia', sub: 'Game Topup', img: '/heartopia.png', category: 'Topup Games', dbCat: 'heartopia', minPrice: 2500 },
  { id: 'aniimo', name: 'Aniimo', sub: 'Global', img: '/Aniimo.jpg', category: 'Topup Games', dbCat: 'aniimo', minPrice: 3900 },

  // EAFC Mobile (All Servers)
  { id: 'eafc-id', name: 'EAFC Mobile', sub: 'ID Server', img: '/eafc.jpg', category: 'Topup Games', dbCat: 'eafc_mobile_id', minPrice: 1500 },
  { id: 'eafc-my', name: 'EAFC Mobile', sub: 'MY Server', img: '/eafc.jpg', category: 'Topup Games', dbCat: 'eafc_mobile_my', minPrice: 2100 },
  { id: 'eafc-sg', name: 'EAFC Mobile', sub: 'SG Server', img: '/eafc.jpg', category: 'Topup Games', dbCat: 'eafc_mobile_sg' },
  { id: 'eafc-kh', name: 'EAFC Mobile', sub: 'KH Server', img: '/eafc.jpg', category: 'Topup Games', dbCat: 'eafc_mobile_kh' },

  // Genshin Impact
  { id: 'genshin-auto', name: 'Genshin Impact', sub: 'Auto Via Login', img: '/genshin.jpg', category: 'Topup Games', dbCat: 'genshin_impact_login', minPrice: 3600 },
  { id: 'genshin-global', name: 'Genshin Impact', sub: 'Global', img: '/genshin.jpg', category: 'Topup Games', dbCat: 'genshin_impact_global', minPrice: 4500 },

  // Gift Cards & Vouchers
  { id: 'telegram', name: 'Telegram Premium', sub: 'Social App', img: '/telegram.png', category: 'Gift Card & Voucher', dbCat: 'telegram', minPrice: 3552 },
  { id: 'smile-coin', name: 'Smile coin', sub: 'Game Currency', img: '/smile_coin.png', category: 'Gift Card & Voucher', dbCat: 'smileCoin', minPrice: 24400 },
  { id: 'spotify', name: 'Spotify', sub: 'Premium', img: '/Spotify.jpg', category: 'Gift Card & Voucher', dbCat: 'spotify', minPrice: 8500 },
  { id: 'discord', name: 'Discord', sub: 'Global', img: '/discord.jpg', category: 'Gift Card & Voucher', dbCat: 'discord_global', minPrice: 20000 },
  { id: 'appstore', name: 'App Store & iTunes', sub: 'US Region', img: '/appstore.jpg', category: 'Gift Card & Voucher', dbCat: 'app_store_itunes_us', minPrice: 33402 },
  { id: 'netflix-us', name: 'Netflix', sub: 'US Region', img: '/netflix-us.jpg', category: 'Gift Card & Voucher', dbCat: 'netflix_us', minPrice: 63000 },
  { id: 'capcut', name: 'CapCut', sub: 'Pro Subscription', img: '/capcut.jpg', category: 'Gift Card & Voucher', dbCat: 'capcut', minPrice: 27500 },
  { id: 'roblox-id', name: 'Roblox', sub: 'ID Region', img: '/roblox.jpg', category: 'Gift Card & Voucher', dbCat: 'roblox_id', minPrice: 11500 },
  { id: 'roblox-global', name: 'Roblox', sub: 'Global', img: '/roblox-global.jpg', category: 'Gift Card & Voucher', dbCat: 'roblox_global', minPrice: 4000 },
  { id: 'robux-us', name: 'Roblox Robux', sub: 'US Region', img: '/roblox.jpg', category: 'Gift Card & Voucher', dbCat: 'roblox_robux_us', minPrice: 4000 },
  { id: 'minecraft', name: 'Minecraft', sub: 'Minecoins', img: '/minecraft.jpg', category: 'Gift Card & Voucher', dbCat: 'minecraft_minecoins', minPrice: 18600 },

  // VPN
  { id: 'jump-jump-vpn', name: 'Jump Jump VPN', sub: 'VPN Subscription', img: '/JumpJump vpn.jpg', category: 'VPN', dbCat: 'jumpjump', minPrice: 10000 },
  { id: 'express-vpn', name: 'Express VPN', sub: 'VPN Subscription', img: '/Express Vpn.jpg', category: 'VPN', dbCat: 'expressvpn', minPrice: 2000 },
];

const COVERED_DB_CATS = new Set([
  'mobile_legends_global', 'mobile_legends', 'mlbb_global',
  'mobile_legends_brazil', 'mlbb_brazil', 'mlbb_br',
  'mobile_legends_philippines', 'mlbb_philippines', 'mlbb_ph',
  'mobile_legends_indonesia', 'mobile_legends_malaysia', 'mobile_legends_singapore',
  'mobile_legends_ru', 'mobile_legends_turkey', 'mobile_legends_united_states',
  'mobile_legends_special', 'mobile_legends_exclusive',
  'magic_chess_gogo_global', 'magic_chess_go_go', 'magic_chess',
  'magic_chess_gogo_id', 'magic_chess_gogo_my', 'magic_chess_gogo_ru',
  'pubg_mobile_reserve', 'pubg_mobile_auto', 'pubg_mobile_manual', 'pubg_mobile', 'pubg_mobile_global', 'pubg',
  'ucpack', 'pubg_mobile_uc_pack', 'pubg_uc_pack',
  'heartopia', 'aniimo',
  'eafc_mobile_id', 'eafc_mobile_my', 'eafc_mobile_sg', 'eafc_mobile_kh',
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
  if (s.includes('vpn') || s.includes('express') || s.includes('jumpjump') || s.includes('nord') || s.includes('surfshark')) return 'VPN';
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
  return slug.replace(/[_-]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

const PAGE_BATCH = 40;

export default function Home() {
  const { t, formatPrice } = useLocale();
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
      const cachedCatalog = sessionStorage.getItem('painggyi_catalog_v3');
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
      try { localStorage.setItem('painggyi_favorites', JSON.stringify(next)); } catch {}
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
          try { groupMap = JSON.parse(String(groupRow.bonus)); } catch {}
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
          return { ...g, category: mappedCategory, minPrice: dbMin ?? g.minPrice };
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
        try { sessionStorage.setItem('painggyi_catalog_v3', JSON.stringify(fullList)); } catch {}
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

  const sectionHeading =
    activeCategory === 'Favorit'
      ? `⭐ ${t('sectionFavorites')}`
      : activeCategory === 'All'
      ? t('sectionAvailable')
      : activeCategory === 'Topup Games'
      ? t('catTopup')
      : activeCategory === 'Gift Card & Voucher'
      ? t('catVoucher')
      : t('catVpn');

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
        .pg-mag-container {
          width: 100%;
          max-width: 1120px;
          margin-left: auto;
          margin-right: auto;
          padding-left: 12px;
          padding-right: 12px;
        }
        .pg-mag-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }
        .pg-card-radius { border-radius: 14px; }
        .pg-card-body { padding: 8px 8px 9px; }
        .pg-card-title { font-size: 11px; line-height: 1.25; }
        .pg-card-sub { font-size: 9px; line-height: 1.2; }
        .pg-card-price-row { margin-top: 8px; }
        .pg-price-from { display: none; }
        .pg-card-price { font-size: 10px; }
        .pg-card-arrow { width: 20px; height: 20px; }
        .pg-card-fav { width: 22px; height: 22px; top: 6px; right: 6px; font-size: 10px; }

        @media (min-width: 480px) {
          .pg-mag-container { padding-left: 16px; padding-right: 16px; }
          .pg-mag-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
          .pg-card-radius { border-radius: 18px; }
          .pg-card-body { padding: 11px 12px 12px; }
          .pg-card-title { font-size: 12.5px; }
          .pg-card-sub { font-size: 10.5px; }
          .pg-card-price-row { margin-top: 12px; }
          .pg-price-from { display: inline; }
          .pg-card-price { font-size: 11px; }
          .pg-card-arrow { width: 24px; height: 24px; }
          .pg-card-fav { width: 26px; height: 26px; top: 8px; right: 8px; font-size: 12px; }
        }
        @media (min-width: 768px) {
          .pg-mag-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
          .pg-card-radius { border-radius: 20px; }
          .pg-card-body { padding: 12px 14px 14px; }
          .pg-card-title { font-size: 13px; }
          .pg-card-sub { font-size: 11px; }
          .pg-card-arrow { width: 26px; height: 26px; }
        }
        @media (min-width: 1024px) {
          .pg-mag-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px; }
          .pg-card-body { padding: 13px 14px 14px; }
          .pg-card-title { font-size: 13.5px; }
        }
      `}</style>

      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        {/* Category Filter Bar */}
        <div className="pg-mag-container mb-5 mt-2">
          <div className={`flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide p-2 sm:p-2.5 rounded-2xl ${glassCard}`}>
            <button
              onClick={() => { setActiveCategory('All'); setVisibleLimit(PAGE_BATCH); }}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                activeCategory === 'All' ? activeTabBtn : inactiveTabBtn
              }`}
            >
              <span>✨</span> {t('catAll')} ({games.length})
            </button>

            <button
              onClick={() => setActiveCategory('Favorit')}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                activeCategory === 'Favorit' ? activeTabBtn : inactiveTabBtn
              }`}
            >
              <span>⭐</span> {t('catFavorit')} ({favoriteIds.length})
            </button>

            <button
              onClick={() => { setActiveCategory('Topup Games'); setVisibleLimit(PAGE_BATCH); }}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                activeCategory === 'Topup Games' ? activeTabBtn : inactiveTabBtn
              }`}
            >
              <span>🎮</span> {t('catTopup')}
            </button>

            <button
              onClick={() => { setActiveCategory('Gift Card & Voucher'); setVisibleLimit(PAGE_BATCH); }}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                activeCategory === 'Gift Card & Voucher' ? activeTabBtn : inactiveTabBtn
              }`}
            >
              <span>🎫</span> {t('catVoucher')}
            </button>

            <button
              onClick={() => { setActiveCategory('VPN'); setVisibleLimit(PAGE_BATCH); }}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${
                activeCategory === 'VPN' ? activeTabBtn : inactiveTabBtn
              }`}
            >
              <span>🛡️</span> {t('catVpn')}
            </button>
          </div>
        </div>

        {/* Section Header + Search */}
        <div id="games" className="pg-mag-container mb-3.5 scroll-mt-24 flex flex-col min-[480px]:flex-row min-[480px]:items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#2C246E]/85 border border-[#C3A9E0]/30 self-start">
            <span className="w-2 h-2 rounded-full bg-[#C9A04E]" />
            <h2 className="text-[#F5F0DC] text-[11px] sm:text-sm font-black tracking-wide uppercase">
              {sectionHeading}
            </h2>
          </div>

          <input
            type="text"
            placeholder={`🔍 ${t('searchPlaceholder')}`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-[#191252]/85 border border-[#C3A9E0]/30 rounded-2xl px-3.5 py-2 text-xs text-white placeholder-[#C3A9E0]/55 focus:outline-none focus:border-[#C9A04E] w-full min-[480px]:w-56 min-[768px]:w-64"
          />
        </div>

        {/* Games Grid (White Cards) */}
        {displayedGames.length === 0 ? (
          <div className="pg-mag-container">
            <div className={`p-10 text-center ${glassSubCard}`}>
              <p className="text-sm font-bold text-[#F5F0DC] mb-2">
                {activeCategory === 'Favorit' ? t('emptyFav') : t('emptySearch')}
              </p>
              <button
                onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
                className="mt-3 px-5 py-2 rounded-full text-xs font-black bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] text-white"
              >
                {t('showAllGames')}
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
                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(e, game.id)}
                        className={`pg-card-fav absolute z-20 rounded-full border flex items-center justify-center transition-colors duration-150 shadow-sm ${
                          isFav
                            ? 'bg-[#B5141B] border-[#EFE3C8]/80 text-[#FDE047]'
                            : 'bg-black/45 border-white/35 text-white/90 hover:bg-black/65'
                        }`}
                      >
                        {isFav ? '★' : '☆'}
                      </button>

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
                              <span className="pg-price-from">{t('fromLabel')} </span>
                              <strong className="text-[#1F2937] font-extrabold">
                                {formatPrice(game.minPrice)}
                              </strong>
                            </span>
                          ) : (
                            <span className="pg-card-price text-[#6B7280] font-semibold truncate">
                              {t('detailsLabel')}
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
                  {t('loadMore')} ({filteredGames.length - displayedGames.length} {t('moreSuffix')}) ↓
                </button>
              </div>
            )}
          </>
        )}

        {/* 1. How it Works */}
        <div className="pg-mag-container mt-20">
          <h2 className="text-2xl sm:text-3xl font-black text-white mb-2 uppercase tracking-tight">
            {t('howTitle1')}{' '}
            <span className="bg-gradient-to-r from-[#EFE3C8] via-[#C9A04E] to-[#B5141B] bg-clip-text text-transparent italic">
              {t('howTitle2')}
            </span>
          </h2>
          <p className="text-[#C3A9E0]/80 text-xs sm:text-sm mb-8 font-medium max-w-2xl">
            {t('howSub')}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`p-8 relative overflow-hidden transition-transform duration-150 hover:-translate-y-1 ${glassIridescentCard}`}>
              <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">01</div>
              <h3 className="text-lg font-black text-[#F5F0DC] mb-3 relative z-10 uppercase tracking-wide">{t('step1Title')}</h3>
              <p className="text-white/80 text-xs relative z-10 leading-relaxed">{t('step1Desc')}</p>
            </div>

            <div className={`p-8 relative overflow-hidden transition-transform duration-150 hover:-translate-y-1 ${glassCard}`}>
              <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">02</div>
              <h3 className="text-lg font-black text-[#F5F0DC] mb-3 relative z-10 uppercase tracking-wide">{t('step2Title')}</h3>
              <p className="text-[#C3A9E0]/85 text-xs relative z-10 leading-relaxed">{t('step2Desc')}</p>
            </div>

            <div className={`p-8 relative overflow-hidden transition-transform duration-150 hover:-translate-y-1 ${glassCard}`}>
              <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">03</div>
              <h3 className="text-lg font-black text-[#F5F0DC] mb-3 relative z-10 uppercase tracking-wide">{t('step3Title')}</h3>
              <p className="text-[#C3A9E0]/85 text-xs relative z-10 leading-relaxed">{t('step3Desc')}</p>
            </div>
          </div>
        </div>

        {/* 2. Statistics */}
        <div className="pg-mag-container mt-20 flex flex-col md:flex-row gap-10 items-center">
          <div className="w-full md:w-2/5">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4 leading-tight uppercase tracking-tight">
              {t('trustTitle1')} <br />
              <span className="bg-gradient-to-r from-[#EFE3C8] via-[#C9A04E] to-[#B5141B] bg-clip-text text-transparent italic">
                {t('trustTitle2')}
              </span>
            </h2>
            <p className="text-[#C3A9E0]/80 text-sm font-medium leading-relaxed">
              {t('trustSub')}
            </p>
            <Link href="/all-games">
              <button className="mt-6 bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white text-sm font-black py-3.5 px-8 rounded-full border border-[#C3A9E0]/55 transition-transform duration-150 hover:-translate-y-0.5 uppercase tracking-wider">
                {t('topUpNow')}
              </button>
            </Link>
          </div>

          <div className={`w-full md:w-3/5 grid grid-cols-2 gap-4 p-4 ${glassCard}`}>
            <div className={`p-6 sm:p-8 ${glassSubCard}`}>
              <p className="text-[#8ee3fc] text-[10px] font-bold uppercase tracking-wider mb-2">{t('statUsers')}</p>
              <h4 className="text-3xl sm:text-4xl font-black text-white">{totalUsers}</h4>
            </div>
            <div className={`p-6 sm:p-8 ${glassSubCard}`}>
              <p className="text-[#C3A9E0] text-[10px] font-bold uppercase tracking-wider mb-2">{t('statProducts')}</p>
              <h4 className="text-3xl sm:text-4xl font-black text-white">{games.length}+</h4>
            </div>
            <div className={`p-6 sm:p-8 ${glassSubCard}`}>
              <p className="text-emerald-300 text-[10px] font-bold uppercase tracking-wider mb-2">{t('statOrders')}</p>
              <h4 className="text-3xl sm:text-4xl font-black text-white">{successOrders}</h4>
            </div>
            <div className={`p-6 sm:p-8 ${glassSubCard}`}>
              <p className="text-[#F5F0DC] text-[10px] font-bold uppercase tracking-wider mb-2">{t('statDelivery')}</p>
              <h4 className="text-3xl sm:text-4xl font-black text-white">{avgDeliveryTime}</h4>
            </div>
          </div>
        </div>

        {/* 3. FAQ Section */}
        <div className="max-w-3xl mx-auto px-4 mt-24">
          <h2 className="text-2xl sm:text-3xl font-black text-white text-center mb-10 uppercase tracking-tight">
            {t('faqTitle1')}{' '}
            <span className="bg-gradient-to-r from-[#EFE3C8] via-[#C9A04E] to-[#B5141B] bg-clip-text text-transparent italic">
              {t('faqTitle2')}
            </span>
          </h2>
          <div className="space-y-4">
            <details className={`group overflow-hidden cursor-pointer ${glassSubCard}`}>
              <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                {t('faq1Q')}
                <span className="text-[#C9A04E] text-2xl group-open:rotate-45 transition-transform duration-150">+</span>
              </summary>
              <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                {t('faq1A')}
              </div>
            </details>

            <details className={`group overflow-hidden cursor-pointer ${glassSubCard}`}>
              <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                {t('faq2Q')}
                <span className="text-[#C9A04E] text-2xl group-open:rotate-45 transition-transform duration-150">+</span>
              </summary>
              <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                {t('faq2A')}
              </div>
            </details>

            <details className={`group overflow-hidden cursor-pointer ${glassSubCard}`}>
              <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                {t('faq3Q')}
                <span className="text-[#C9A04E] text-2xl group-open:rotate-45 transition-transform duration-150">+</span>
              </summary>
              <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                {t('faq3A')}
              </div>
            </details>
          </div>
        </div>

        {/* 4. Footer */}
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
                {t('footerDesc')}
              </p>
            </div>

            <div>
              <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">{t('footerNav')}</h4>
              <ul className="space-y-3 text-[#C3A9E0]/75 font-semibold text-sm">
                <li><Link href="/" className="hover:text-[#EFE3C8]">{t('navHome')}</Link></li>
                <li><Link href="/all-games" className="hover:text-[#EFE3C8]">{t('navAllGames')}</Link></li>
                <li><Link href="/account" className="hover:text-[#EFE3C8]">{t('myAccount')}</Link></li>
                <li><Link href="/history" className="hover:text-[#EFE3C8]">{t('navTrackOrder')}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">{t('footerHelp')}</h4>
              <ul className="space-y-3 text-[#C3A9E0]/75 font-semibold text-sm">
                <li><Link href="#" className="hover:text-[#EFE3C8]">Telegram Support</Link></li>
                <li><Link href="#" className="hover:text-[#EFE3C8]">Facebook Page</Link></li>
                <li><Link href="#" className="hover:text-[#EFE3C8]">Terms &amp; Conditions</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">{t('footerPay')}</h4>
              <div className="flex flex-wrap gap-2">
                <span className="bg-[#5A1014] border border-[#C9A04E]/40 text-xs text-[#EFE3C8] px-3 py-1.5 rounded-xl font-bold tracking-wide">KBZ Pay</span>
                <span className="bg-[#5A1014] border border-[#C9A04E]/40 text-xs text-[#EFE3C8] px-3 py-1.5 rounded-xl font-bold tracking-wide">Wave Pay</span>
                <span className="bg-[#5A1014] border border-[#C9A04E]/40 text-xs text-[#EFE3C8] px-3 py-1.5 rounded-xl font-bold tracking-wide">Website Wallet</span>
              </div>
              <p className="text-[#C3A9E0]/70 font-semibold text-[10px] mt-4 flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-[#C9A04E]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                {t('footerEncrypted')}
              </p>
            </div>
          </div>

          <div className="text-center text-[#C3A9E0]/55 font-semibold text-[10px] pb-6 border-t border-[#C3A9E0]/15 pt-6">
            {t('footerRights')}
          </div>
        </footer>
      </div>
    </main>
  );
}