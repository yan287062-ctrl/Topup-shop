'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import CelestialBackground from '../../components/CelestialBackground';
import { supabase } from '../../lib/supabase';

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

export default function AllGamesPage() {
  const [balance, setBalance] = useState<number>(0);
  const [activeCategory, setActiveCategory] = useState<'All' | 'Favorit' | 'Topup Games' | 'Gift Card & Voucher' | 'VPN'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [games, setGames] = useState<GameCardItem[]>(BASE_GAMES);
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

    const fetchBalanceAndCatalog = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.email) {
          const { data: wData } = await supabase
            .from('users_wallet')
            .select('balance')
            .eq('email', session.user.email)
            .maybeSingle();
          if (wData) setBalance(Number(wData.balance) || 0);
        }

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
        try { sessionStorage.setItem('painggyi_catalog_v2', JSON.stringify(fullList)); } catch {}
      } catch (err) {
        console.error('AllGames fetch error:', err);
      }
    };

    fetchBalanceAndCatalog();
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

  return (
    <main className="min-h-screen pb-28 relative bg-[#2B090C] text-[#EFE3C8] overflow-x-hidden">
      <style>{`
        .pg-ag-container {
          width: 100%;
          max-width: 1120px;
          margin-left: auto;
          margin-right: auto;
          padding-left: 12px;
          padding-right: 12px;
        }
        .pg-ag-grid {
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
          .pg-ag-container { padding-left: 16px; padding-right: 16px; }
          .pg-ag-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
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
          .pg-ag-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
          .pg-card-radius { border-radius: 20px; }
          .pg-card-body { padding: 12px 14px 14px; }
          .pg-card-title { font-size: 13px; }
          .pg-card-sub { font-size: 11px; }
          .pg-card-arrow { width: 26px; height: 26px; }
        }
        @media (min-width: 1024px) {
          .pg-ag-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px; }
          .pg-card-body { padding: 13px 14px 14px; }
          .pg-card-title { font-size: 13.5px; }
        }
      `}</style>

      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="pg-ag-container pt-4 sm:pt-6">
          {/* Editorial Title */}
          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              All games,{' '}
              <span className="italic bg-gradient-to-r from-[#EFE3C8] via-[#C9A04E] to-[#B5141B] bg-clip-text text-transparent">
                one place.
              </span>
            </h1>
            <p className="text-[11px] sm:text-xs text-[#EFE3C8]/80 font-medium mt-2 max-w-md mx-auto">
              Find your favorite title — top up directly from the browser without waiting.
            </p>
          </div>

          {/* Balance Strip + Deposit Button */}
          <div className="bg-[#2E4A30]/92 border border-[#C9A04E]/45 rounded-2xl px-4 sm:px-5 py-3 mb-5 flex items-center justify-between gap-3 shadow-[0_10px_24px_rgba(24,5,7,0.45)]">
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <span className="text-[#EFE3C8]/75 font-semibold">Balance</span>
              <span className="font-black text-[#EFE3C8] text-sm sm:text-base">
                K {balance.toLocaleString()}
              </span>
            </div>
            <Link
              href="/wallet"
              className="px-4 sm:px-5 py-2 rounded-full text-[11px] sm:text-xs font-black bg-[#B5141B] hover:bg-[#991117] text-white border border-[#EFE3C8]/45 transition-colors whitespace-nowrap"
            >
              + Deposit
            </Link>
          </div>

          {/* Centered Search Box */}
          <div className="max-w-md mx-auto mb-5">
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A04E] text-sm pointer-events-none">
                🔍
              </span>
              <input
                type="text"
                placeholder="Search game, e.g. Mobile Legends"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#3A0C10]/90 border border-[#C9A04E]/45 rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[#EFE3C8] placeholder-[#EFE3C8]/55 focus:outline-none focus:border-[#EFE3C8]"
              />
            </div>
          </div>

          {/* Centered Category Filter Pills */}
          <div className="flex justify-center mb-7">
            <div className="inline-flex items-center gap-1.5 overflow-x-auto max-w-full scrollbar-hide bg-[#2E4A30]/92 border border-[#C9A04E]/45 rounded-full p-1.5 shadow-[0_8px_20px_rgba(24,5,7,0.4)]">
              {(
                [
                  { id: 'All', label: `All (${games.length})`, icon: '⊞' },
                  { id: 'Favorit', label: `Favorit (${favoriteIds.length})`, icon: '⭐' },
                  { id: 'Topup Games', label: 'Topup Games', icon: '🎮' },
                  { id: 'Gift Card & Voucher', label: 'Gift Card & Voucher', icon: '🎫' },
                  { id: 'VPN', label: 'VPN', icon: '🛡️' },
                ] as const
              ).map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#B5141B] text-white border border-[#EFE3C8]/45'
                        : 'text-[#EFE3C8]/85 hover:text-white hover:bg-white/10 border border-transparent'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clean White Game Cards Grid */}
          {filteredGames.length === 0 ? (
            <div className="bg-[#5A1014]/90 border border-[#C9A04E]/35 rounded-3xl p-10 text-center">
              <p className="text-sm font-bold text-[#EFE3C8] mb-3">ရှာဖွေနေသော ဂိမ်းမတွေ့ပါ</p>
              <button
                type="button"
                onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
                className="px-5 py-2 rounded-full text-xs font-black bg-[#B5141B] text-white border border-[#EFE3C8]/45"
              >
                Show All Games
              </button>
            </div>
          ) : (
            <div className="pg-ag-grid">
              {filteredGames.map((game) => {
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
                      title={isFav ? 'Remove from Favorit' : 'Add to Favorit'}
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
          )}
        </div>
      </div>
    </main>
  );
}