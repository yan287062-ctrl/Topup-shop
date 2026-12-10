'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';
import BottomNav from '../../../components/BottomNav';
import CelestialBackground from '../../../components/CelestialBackground';
import { useParams } from 'next/navigation';
import { supabase } from '../../../lib/supabase';

function formatSlugTitle(slug: string): string {
  return String(slug || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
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

function guessInputType(slug: string): string {
  const s = slug.toLowerCase();
  if (s.includes('mobile_legends') || s.includes('mlbb') || s.includes('magic_chess')) return 'mlbb';
  if (s.includes('genshin') && s.includes('login')) return 'genshin_login';
  if (s.includes('genshin')) return 'genshin_global';
  if (s.includes('heartopia')) return 'heartopia';
  return 'dynamic_game';
}

function escapeHtml(text: unknown): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getYangonTimestamp(): string {
  try {
    return new Date().toLocaleString('en-GB', {
      timeZone: 'Asia/Yangon',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  } catch {
    return new Date().toISOString();
  }
}

async function safeParseResponse(res: Response) {
  const rawText = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(rawText);
  } catch {}
  return { rawText, json };
}

export default function TopupPage() {
  const params = useParams();
  const rawId = decodeURIComponent((params?.id as string) || '');
  const id = rawId.toLowerCase();

  const [userId, setUserId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [serverField, setServerField] = useState('Global');

  const [selectedPkg, setSelectedPkg] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState('');

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [autoTopupNote, setAutoTopupNote] = useState('');
  const [isLoadingPrices, setIsLoadingPrices] = useState(true);
  const [orderCount, setOrderCount] = useState(0);

  const [issuedCodes, setIssuedCodes] = useState<string[]>([]);
  const [copiedCode, setCopiedCode] = useState(false);

  const [isCheckingId, setIsCheckingId] = useState(false);
  const [idCheckResult, setIdCheckResult] = useState<{ status: 'idle' | 'success' | 'error'; name: string; region: string; flag: string }>({
    status: 'idle',
    name: '',
    region: '',
    flag: '',
  });

  const checkTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) {
        setUserEmail(session.user.email);
      }
    };
    fetchUser();
  }, []);

  const adminAccounts: Record<string, { name: string; phone: string }> = {
    kpay: { name: 'Paing Gyi', phone: '09755008854' },
    wave: { name: 'Paing Gyi', phone: '09967241375' },
    ayapay: { name: 'Paing Gyi', phone: '09967241375' },
    uabpay: { name: 'Paing Gyi', phone: '09967241375' },
  };

  const mlbbGlobalPackages = [
    { id: 'mlbb_1', name: '55 Diamonds', price: 3461 }, { id: 'mlbb_2', name: '165 Diamonds', price: 10372 },
    { id: 'mlbb_3', name: '275 Diamonds', price: 16636 }, { id: 'mlbb_4', name: '565 Diamonds', price: 34160 },
    { id: 'mlbb_5', name: 'Weekly Pass', price: 6600 }, { id: 'mlbb_10', name: 'Twilight Pass', price: 35712 },
    { id: 'mlbb_13', name: '86 Diamonds', price: 5457 }, { id: 'mlbb_14', name: '172 Diamonds', price: 10824 },
    { id: 'mlbb_15', name: '257 Diamonds', price: 15678 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const mlbbBrazilPackages = [
    { id: '50_5_diamonds_first_top_up_bonus', name: '55 Diamonds', price: 3500 },
    { id: '78_8_diamonds', name: '86 Diamonds', price: 5500 },
    { id: 'weekly_pass', name: 'Weekly Pass', price: 6600 },
    { id: '156_16_diamonds', name: '172 Diamonds', price: 10800 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const mlbbPHPackages = [
    { id: '10_1_diamonds', name: '11 Diamonds', price: 900 },
    { id: '20_2_diamonds', name: '22 Diamonds', price: 1800 },
    { id: 'weekly_diamond_pass', name: 'Weekly Diamond Pass', price: 8800 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const mcggPackages = [
    { id: '11_diamonds', name: '11 Diamonds', price: 900 },
    { id: '56_diamonds', name: '56 Diamonds', price: 4200 },
    { id: 'weekly_card', name: 'Weekly Card', price: 8800 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const pubgPackages = [
    { id: '60_uc', name: '60 UC', price: 4816 },
    { id: '325_uc', name: '325 UC', price: 24173 },
    { id: '660_uc', name: '660 UC', price: 48344 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const ucPackPackages = [
    { id: 'first_purchase_pack', name: 'First Purchase Pack', price: 4800 },
    { id: 'prime_1_month', name: 'Prime (1 Month)', price: 4800 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const heartopiaPackages = [
    { id: '20_heart_diamond', name: '20 Heart Diamond', price: 2500 },
    { id: '60_heart_diamond', name: '60 Heart Diamond', price: 4800 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const eafcIdPackages = [
    { id: '40_fc_points', name: '40 FC Points', price: 1500 },
    { id: '100_fc_points', name: '100 FC Points', price: 3800 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const eafcMyPackages = [
    { id: '40_fc_points', name: '40 FC Points', price: 2100 },
    { id: '100_fc_points', name: '100 FC Points', price: 5200 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const genshinLoginPackages = [
    { id: '60', name: '60 Genesis Crystals', price: 3600 },
    { id: 'blessing_of_the_welkin_moon', name: 'Blessing of the Welkin Moon', price: 18400 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const genshinGlobalPackages = [
    { id: '60_genesis_crystals', name: '60 Genesis Crystals', price: 4500 },
    { id: 'blessing_of_the_welkin_moon', name: 'Blessing of the Welkin Moon', price: 22600 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const capcutPackages = [
    { id: '1_month_eu_standard', name: '1 Month (EU) Standard', price: 38500 },
    { id: '1_month_uk_standard', name: '1 Month (UK) Standard', price: 27500 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const discordPackages = [
    { id: 'discord_basic_1_month_subscription', name: 'Discord Basic: 1 Month', price: 20000 },
    { id: 'discord_nitro_1_month_subscription', name: 'Discord Nitro: 1 Month', price: 40000 },
  ].map((pkg) => ({ ...pkg, bonus: 'Instant Auto Code' }));

  const itunesUSPackages = [
    { id: '2_usd', name: '2 USD', price: 10000 },
    { id: '5_usd', name: '5 USD', price: 25000 },
  ].map((pkg) => ({ ...pkg, bonus: 'Instant Auto Code' }));

  const netflixUSPackages = [
    { id: '15_usd', name: '15 USD', price: 63000 },
    { id: '20_usd', name: '20 USD', price: 84000 },
  ].map((pkg) => ({ ...pkg, bonus: 'Instant Auto Code' }));

  const robloxGlobalPackages = [
    { id: '800_robux', name: '800 Robux', price: 40000 },
    { id: '2000_robux', name: '2000 Robux', price: 100000 },
  ].map((pkg) => ({ ...pkg, bonus: 'Instant Auto Code' }));

  const robloxIDPackages = [
    { id: '50000_idr', name: '50000 IDR', price: 11500 },
    { id: '100000_idr', name: '100000 IDR', price: 23000 },
  ].map((pkg) => ({ ...pkg, bonus: 'Instant Auto Code' }));

  const robloxUSPackages = [
    { id: '50_robux', name: '50 Robux', price: 4000 },
    { id: '100_robux', name: '100 Robux', price: 7600 },
  ].map((pkg) => ({ ...pkg, bonus: 'Instant Auto Code' }));

  const minecraftPackages = [
    { id: '330_minecoins', name: '330 Minecoins', price: 18600 },
    { id: '1720_minecoins', name: '1720 Minecoins', price: 36500 },
  ].map((pkg) => ({ ...pkg, bonus: 'Instant Auto Code' }));

  const telegramPackages = [
    { id: 'tg_1', name: '50 Stars', price: 3552 },
    { id: 'tg_3', name: '100 Stars', price: 7058 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const smileCoinPackages = [
    { id: '30', jcProductId: '30', name: 'R$ 30 Smile Coin Code', bonus: 'Instant Auto Code', price: 24400 },
    { id: '100', jcProductId: '100', name: 'R$ 100 Smile Coin Code', bonus: 'Instant Auto Code', price: 81100 },
    { id: '500', jcProductId: '500', name: 'R$ 500 Smile Coin Code', bonus: 'Instant Auto Code', price: 405400 },
    { id: '1000', jcProductId: '1000', name: 'R$ 1000 Smile Coin Code', bonus: 'Instant Auto Code', price: 810800 },
    { id: '5000', jcProductId: '5000', name: 'R$ 5000 Smile Coin Code', bonus: 'Instant Auto Code', price: 4050000 },
  ];

  const aniimoPackages = [
    { id: 'an1', name: '60 Stars', price: 3900 },
    { id: 'an2', name: '300 Stars', price: 23000 },
  ].map((pkg) => ({ ...pkg, bonus: 'No bonus' }));

  const spotifyPackages = [
    { id: 'sp1', name: '1m - Individual', bonus: 'Individual Plan', price: 8500 },
    { id: 'sp2', name: '3m - Individual', bonus: 'Individual Plan', price: 33000 },
  ];

  const jumpJumpPackages = [
    { id: 'jv1', name: '1 Month - 1 Device (Share)', bonus: 'Share', price: 10000 },
    { id: 'jv2', name: '1 Month - 1 Device (Own)', bonus: 'Own', price: 14500 },
  ];

  const expressVpnPackages = [
    { id: 'ev1', name: '1 Month - 1 Device', bonus: '1 Device', price: 2000 },
    { id: 'ev2', name: '1 Month - 12 Device', bonus: '12 Device', price: 12000 },
  ];

  const gameConfigs: Record<string, any> = {
    'mobile-legends': { name: 'Mobile Legends', sub: 'Global Server', img: '/mlbb.png', packages: mlbbGlobalPackages, inputType: 'mlbb', dbCat: 'mobile_legends_global', fzrCat: 'mobile_legends_global' },
    'mobile-legends-br': { name: 'Mobile Legends (BR)', sub: 'Brazil Server', img: '/mlbb.png', packages: mlbbBrazilPackages, inputType: 'mlbb', dbCat: 'mobile_legends_brazil', fzrCat: 'mobile_legends_brazil' },
    'mobile-legends-ph': { name: 'Mobile Legends (PH)', sub: 'Philippines Server', img: '/mlbb.png', packages: mlbbPHPackages, inputType: 'mlbb', dbCat: 'mobile_legends_philippines', fzrCat: 'mobile_legends_philippines' },
    'magic-chess': { name: 'Magic Chess Go Go', sub: 'Global Server', img: '/MCGG.png', packages: mcggPackages, inputType: 'mlbb', dbCat: 'magic_chess_gogo_global', fzrCat: 'magic_chess_gogo_global' },
    'mcgg': { name: 'Magic Chess Go Go', sub: 'Global Server', img: '/MCGG.png', packages: mcggPackages, inputType: 'mlbb', dbCat: 'magic_chess_gogo_global', fzrCat: 'magic_chess_gogo_global' },
    'pubg-uc': { name: 'PUBG UC', sub: 'Global', img: '/pubg.png', packages: pubgPackages, inputType: 'pubg', dbCat: 'pubg_mobile_reserve', fzrCat: 'pubg_mobile_auto' },
    'uc-pack': { name: 'UC Pack', sub: 'Global', img: '/Pubgucpack.png', packages: ucPackPackages, inputType: 'pubg', dbCat: 'pubg_mobile_auto', fzrCat: 'pubg_mobile_auto' },
    'heartopia': { name: 'Heartopia', sub: 'Game Topup', img: '/heartopia.png', packages: heartopiaPackages, inputType: 'heartopia', dbCat: 'heartopia', fzrCat: 'heartopia' },

    'eafc-id': { name: 'EAFC Mobile (ID)', sub: 'ID Server', img: '/eafc.jpg', packages: eafcIdPackages, inputType: 'eafc', dbCat: 'eafc_mobile_id', fzrCat: 'eafc_mobile_id' },
    'eafc-my': { name: 'EAFC Mobile (MY)', sub: 'MY Server', img: '/eafc.jpg', packages: eafcMyPackages, inputType: 'eafc', dbCat: 'eafc_mobile_my', fzrCat: 'eafc_mobile_my' },
    'genshin-auto': { name: 'Genshin Impact', sub: 'Auto Via Login', img: '/genshin.jpg', packages: genshinLoginPackages, inputType: 'genshin_login', dbCat: 'genshin_impact_login', fzrCat: 'genshin_impact_login' },
    'genshin-global': { name: 'Genshin Impact (Global)', sub: 'Global', img: '/genshin.jpg', packages: genshinGlobalPackages, inputType: 'genshin_global', dbCat: 'genshin_impact_global', fzrCat: 'genshin_impact_global' },
    'capcut': { name: 'CapCut', sub: 'Pro Subscription', img: '/capcut.jpg', packages: capcutPackages, inputType: 'capcut', dbCat: 'capcut', fzrCat: 'capcut' },

    'discord': { name: 'Discord', sub: 'Global', img: '/discord.jpg', packages: discordPackages, inputType: 'email', dbCat: 'discord_global', fzrCat: 'discord_global', isGiftCard: true },
    'appstore': { name: 'App Store & iTunes', sub: 'US Region', img: '/appstore.jpg', packages: itunesUSPackages, inputType: 'email', dbCat: 'app_store_itunes_us', fzrCat: 'app_store_itunes_us', isGiftCard: true },
    'netflix-us': { name: 'Netflix', sub: 'US Region', img: '/netflix-us.jpg', packages: netflixUSPackages, inputType: 'email', dbCat: 'netflix_us', fzrCat: 'netflix_us', isGiftCard: true },
    'roblox-global': { name: 'Roblox (Global)', sub: 'Global', img: '/roblox-global.jpg', packages: robloxGlobalPackages, inputType: 'email', dbCat: 'roblox_global', fzrCat: 'roblox_global', isGiftCard: true },
    'roblox-id': { name: 'Roblox (ID)', sub: 'ID Region', img: '/roblox.jpg', packages: robloxIDPackages, inputType: 'email', dbCat: 'roblox_id', fzrCat: 'roblox_id', isGiftCard: true },
    'robux-us': { name: 'Roblox Robux (US)', sub: 'US Region', img: '/roblox.jpg', packages: robloxUSPackages, inputType: 'email', dbCat: 'roblox_robux_us', fzrCat: 'roblox_robux_us', isGiftCard: true },
    'minecraft': { name: 'Minecraft', sub: 'Minecoins', img: '/minecraft.jpg', packages: minecraftPackages, inputType: 'email', dbCat: 'minecraft_minecoins', fzrCat: 'minecraft_minecoins', isGiftCard: true },

    'telegram': { name: 'Telegram Premium', sub: 'Social App', img: '/telegram.png', packages: telegramPackages, inputType: 'username', dbCat: 'telegram', fzrCat: 'telegram' },
    'smile-coin': { name: 'Smile coin', sub: 'Instant Voucher Code', img: '/smile_coin.png', packages: smileCoinPackages, inputType: 'username', dbCat: 'smileCoin' },
    'aniimo': { name: 'Aniimo', sub: 'Global', img: '/Aniimo.jpg', packages: aniimoPackages, inputType: 'pubg', dbCat: 'aniimo', fzrCat: 'aniimo' },
    'spotify': { name: 'Spotify Premium', sub: 'Music Subscription', img: '/Spotify.jpg', packages: spotifyPackages, inputType: 'email', dbCat: 'spotify' },
    'jump-jump-vpn': { name: 'Jump Jump VPN', sub: 'VPN Subscription', img: '/JumpJump vpn.jpg', packages: jumpJumpPackages, inputType: 'email', dbCat: 'jumpjump' },
    'express-vpn': { name: 'Express VPN', sub: 'VPN Subscription', img: '/Express Vpn.jpg', packages: expressVpnPackages, inputType: 'email', dbCat: 'expressvpn' },
  };

  const game =
    gameConfigs[id] ||
    Object.values(gameConfigs).find((g) => id === g.dbCat.toLowerCase()) ||
    (rawId
      ? {
          name: formatSlugTitle(rawId),
          sub: rawId,
          img: guessGameImage(rawId),
          packages: [],
          inputType: guessInputType(rawId),
          dbCat: rawId,
          fzrCat: rawId,
        }
      : null);

  const isTelegramGame =
    id === 'telegram' ||
    id.includes('telegram') ||
    String(game?.dbCat || '').toLowerCase() === 'telegram';

  const isGiftCardGame = Boolean(game?.isGiftCard);

  const manualSlugs = ['spotify', 'jump-jump-vpn', 'jumpjump', 'express-vpn', 'expressvpn', 'aniimo'];
  const isManualOnlyGame =
    manualSlugs.includes(id) ||
    manualSlugs.includes(String(game?.dbCat || '').toLowerCase());

  const [displayPackages, setDisplayPackages] = useState<any[]>(game ? game.packages : []);

  useEffect(() => {
    if (!game) {
      setIsLoadingPrices(false);
      return;
    }

    const fetchRealOrderCount = async () => {
      try {
        const { count, error } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('game_name', game.name);
        if (!error && count !== null) {
          setOrderCount(count);
        }
      } catch (err) {
        console.error(err);
      }
    };

    if (id === 'smile-coin') {
      setDisplayPackages(game.packages || []);
      setIsLoadingPrices(false);
      fetchRealOrderCount();
      return;
    }

    const fetchRealPrices = async () => {
      setIsLoadingPrices(true);
      try {
        const { data, error } = await supabase.from('game_prices').select('*').ilike('category', game.dbCat);
        if (!error && data && data.length > 0) {
          setDisplayPackages(data.sort((a, b) => Number(a.price) - Number(b.price)));
          setIsLoadingPrices(false);
          return;
        }

        if (game.packages && game.packages.length > 0) {
          setDisplayPackages(game.packages);
          setIsLoadingPrices(false);
          return;
        }

        const typeQuery = game.isGiftCard ? '&type=giftcard' : '';
        const liveRes = await fetch(`/api/order?category_id=${encodeURIComponent(game.fzrCat || game.dbCat)}${typeQuery}`);
        const { json: liveJson } = await safeParseResponse(liveRes);
        if (liveRes.ok && liveJson?.ok && Array.isArray(liveJson.packages) && liveJson.packages.length > 0) {
          setDisplayPackages(liveJson.packages);
        } else {
          setDisplayPackages([]);
        }
      } catch {
        setDisplayPackages(game.packages || []);
      } finally {
        setIsLoadingPrices(false);
      }
    };

    fetchRealPrices();
    fetchRealOrderCount();
  }, [rawId, id]);

  useEffect(() => {
    if (game?.inputType !== 'mlbb') return;
    setIdCheckResult({ status: 'idle', name: '', region: '', flag: '' });

    if (userId.trim() && zoneId.trim()) {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
      setIsCheckingId(true);
      checkTimeoutRef.current = setTimeout(async () => {
        try {
          const response = await fetch(`https://api.isan.eu.org/nickname/ml?id=${userId}&zone=${zoneId}`);
          if (!response.ok) throw new Error('API Error');
          const data = await response.json();
          if (!data.name || data.name === 'User not found' || data.error) {
            setIdCheckResult({ status: 'error', name: '', region: '', flag: '' });
          } else {
            const flagMap: Record<string, string> = { MM: '🇲🇲', ID: '🇮🇩', PH: '🇵🇭', MY: '🇲🇾', SG: '🇸🇬', TH: '🇹🇭', VN: '🇻🇳', GLOBAL: '🌐' };
            const regionCode = data.region?.toUpperCase() || 'GLOBAL';
            setIdCheckResult({ status: 'success', name: data.name, region: regionCode, flag: flagMap[regionCode] || '🌐' });
          }
        } catch {
          setIdCheckResult({ status: 'error', name: '', region: '', flag: '' });
        } finally {
          setIsCheckingId(false);
        }
      }, 1000);
    } else {
      setIsCheckingId(false);
    }
    return () => { if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current); };
  }, [userId, zoneId, game?.inputType]);

  const paymentMethods = [
    { id: 'kpay', name: 'KBZ Pay', img: '/kpay.png' },
    { id: 'wave', name: 'Wave Pay', img: '/wave.png' },
    { id: 'ayapay', name: 'AYA Pay', img: '/ayapay.png' },
    { id: 'uabpay', name: 'UAB Pay', img: '/uabpay.png' },
    { id: 'wallet', name: 'Wallet', img: '/wallet.png' },
  ];

  const availablePaymentMethods =
    id === 'smile-coin'
      ? paymentMethods.filter((pm) => pm.id === 'wallet')
      : paymentMethods;

  const glassCard =
    'bg-[#2C246E]/85 border border-[#C3A9E0]/30 rounded-3xl shadow-[0_12px_28px_rgba(14,10,48,0.45)] transform-gpu';
  const glassSubCard =
    'bg-[#241C61]/85 border border-[#C3A9E0]/25 rounded-2xl shadow-[0_8px_20px_rgba(14,10,48,0.35)] transform-gpu';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#4D3B94]/90 via-[#352C7A]/90 to-[#2C5B7C]/90 border border-[#C3A9E0]/45 rounded-3xl shadow-[0_14px_32px_rgba(24,18,82,0.5)] transform-gpu';
  const glassInput =
    'w-full bg-[#191252]/85 border border-[#C3A9E0]/30 rounded-xl px-3 md:px-4 py-2.5 md:py-3 text-white placeholder-[#C3A9E0]/50 text-xs md:text-sm font-semibold focus:outline-none focus:border-[#4C9AB2] transition-colors duration-150';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white border border-[#C3A9E0]/55';

  if (!game) {
    return (
      <main className="min-h-screen bg-[#191252] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <CelestialBackground />
        <div className={`p-8 text-center max-w-sm w-full relative z-10 ${glassCard}`}>
          <h1 className="text-white text-2xl font-black mb-2">Game Not Found</h1>
          <Link href="/" className={`inline-block w-full px-6 py-3 rounded-full font-black text-sm ${primaryGlassBtn}`}>
            Go Back Home
          </Link>
        </div>
      </main>
    );
  }

  const isFormValid = (() => {
    if (!selectedPkg || !paymentMethod) return false;
    if (id === 'smile-coin') return true;
    if (game.inputType === 'mlbb') return Boolean(userId && zoneId && idCheckResult.status === 'success');
    if (game.inputType === 'heartopia') return Boolean(userId && serverField);
    if (game.inputType === 'genshin_global') return Boolean(userId && serverField);
    if (game.inputType === 'genshin_login') return Boolean(email && password && userId);
    return Boolean(userId.trim());
  })();

  const getTargetAccountText = () => {
    if (id === 'smile-coin') return userId || userEmail || 'Instant Code Delivery';
    if (!userId && !email) return 'Not filled';
    if (isTelegramGame) {
      const cleaned = userId.trim().replace(/^@+/, '');
      return cleaned ? `@${cleaned}` : 'Not filled';
    }
    if (game.inputType === 'mlbb') return idCheckResult.name ? `${idCheckResult.name} (${userId} | ${zoneId})` : zoneId ? `${userId} (${zoneId})` : userId;
    if (game.inputType === 'heartopia') return `UID: ${userId} (${serverField})`;
    if (game.inputType === 'genshin_login') return `UID: ${userId} (${email})`;
    if (game.inputType === 'genshin_global') return `UID: ${userId} (${serverField})`;
    return zoneId ? `${userId} (${zoneId})` : userId;
  };

  const openPaymentModal = () => {
    if (!isFormValid) return;
    setShowPaymentModal(true);
  };

  const confirmOrder = async () => {
    setIsUploading(true);
    setAutoTopupNote('');
    setIssuedCodes([]);

    const BOT_TOKEN = '8916421457:AAHfALcMnORdMSoGc0gpEXEKzNqqLmPWvN0';
    const CHAT_ID = '1934339791';

    const sendTelegramText = async (htmlText: string) => {
      try {
        await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: CHAT_ID,
            text: htmlText,
            parse_mode: 'HTML',
          }),
        });
      } catch (e) {
        console.error('Telegram Bot Notify Error:', e);
      }
    };

    const buildReceiptHtml = (opts: {
      orderId: string | number;
      providerRef?: string;
      account: string;
      extraLine?: string;
    }) =>
      `🧾 <b>TRANSACTION RECEIPT (AUTO SUCCESS)</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🆔 <b>Order ID :</b> <code>#${escapeHtml(opts.orderId)}</code>\n` +
      (opts.providerRef ? `🔗 <b>API Ref ID :</b> <code>${escapeHtml(opts.providerRef)}</code>\n` : '') +
      `🎮 <b>Product :</b> ${escapeHtml(game.name)}\n` +
      `📦 <b>Package :</b> ${escapeHtml(selectedPkg.name)}\n` +
      `👤 <b>Account :</b> <code>${escapeHtml(opts.account)}</code>\n` +
      `💰 <b>Amount :</b> ${Number(selectedPkg.price).toLocaleString()} Ks\n` +
      `💳 <b>Payment :</b> Website Wallet (Auto)\n` +
      `📧 <b>Customer :</b> ${escapeHtml(userEmail || 'Guest')}\n` +
      (opts.extraLine ? `${opts.extraLine}\n` : '') +
      `🕒 <b>Time :</b> ${escapeHtml(getYangonTimestamp())}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `✅ <b>Status : COMPLETED (Auto Delivered)</b>`;

    const buildErrorHtml = (opts: {
      orderId?: string | number | null;
      endpoint: string;
      httpStatus: number;
      errorCode?: string;
      errorDetail: string;
      account: string;
      refunded: boolean;
    }) =>
      `🚨 <b>AUTO TOP-UP ERROR ALERT</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      (opts.orderId ? `🆔 <b>Order ID :</b> <code>#${escapeHtml(opts.orderId)}</code>\n` : '') +
      `🎮 <b>Product :</b> ${escapeHtml(game.name)}\n` +
      `📦 <b>Package :</b> ${escapeHtml(selectedPkg.name)} (<code>${escapeHtml(selectedPkg.id)}</code>)\n` +
      `👤 <b>Account :</b> <code>${escapeHtml(opts.account)}</code>\n` +
      `💰 <b>Amount :</b> ${Number(selectedPkg.price).toLocaleString()} Ks\n` +
      `📧 <b>Customer :</b> ${escapeHtml(userEmail || 'Guest')}\n` +
      `🌐 <b>Endpoint :</b> <code>${escapeHtml(opts.endpoint)}</code>\n` +
      `📡 <b>HTTP Status :</b> <code>${opts.httpStatus}</code>\n` +
      (opts.errorCode ? `🏷️ <b>Error Code :</b> <code>${escapeHtml(opts.errorCode)}</code>\n` : '') +
      `❌ <b>Error Detail :</b>\n<code>${escapeHtml(opts.errorDetail)}</code>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      (opts.refunded
        ? `♻️ <b>Wallet Action :</b> Auto Refunded to customer`
        : `⚠️ <b>Wallet Action :</b> Please check balance manually`);

    try {
      const targetAcc = getTargetAccountText();

      // ==================== 1. SMILE COIN AUTO CODE ====================
      if (id === 'smile-coin') {
        if (paymentMethod !== 'wallet') {
          alert('Smile Coin Auto-Code ဝယ်ယူရန် Wallet ကို ရွေးချယ်ပေးပါ။');
          setIsUploading(false);
          return;
        }
        if (!userEmail) {
          alert('Wallet ဖြင့်ဝယ်ရန် အကောင့်ဝင် (Login) ထားရန် လိုအပ်ပါသည်။');
          setIsUploading(false);
          return;
        }

        const autoRes = await fetch('/api/jcplay/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userEmail,
            accountInfo: userId || userEmail,
            product: 'smileonecode',
            productid: selectedPkg.jcProductId || selectedPkg.id,
            itemName: selectedPkg.name,
            sellPriceMmk: selectedPkg.price,
            qty: 1,
          }),
        });

        const { rawText, json: autoData } = await safeParseResponse(autoRes);
        if (!autoRes.ok || !autoData?.ok) {
          const errDetail =
            autoData?.error ||
            (rawText.trim().startsWith('<')
              ? `HTTP ${autoRes.status} (API Route Not Found / HTML Response)`
              : rawText.slice(0, 300)) ||
            'Code ထုတ်ယူရာတွင် အမှားဖြစ်နေပါသည်';

          await sendTelegramText(
            buildErrorHtml({
              endpoint: '/api/jcplay/order',
              httpStatus: autoRes.status,
              errorCode: autoData?.code,
              errorDetail: errDetail,
              account: targetAcc,
              refunded: Boolean(autoData?.refunded),
            })
          );

          alert('❌ Smile Coin Auto Error: ' + errDetail);
          setIsUploading(false);
          return;
        }

        const codes: string[] = autoData.codes || [];
        await sendTelegramText(
          buildReceiptHtml({
            orderId: autoData.orderId || Date.now().toString().slice(-6),
            account: targetAcc,
            extraLine: codes.length > 0 ? `🎟️ <b>Codes Issued :</b> ${codes.length} code(s)` : undefined,
          })
        );

        setIssuedCodes(codes);
        setShowPaymentModal(false);
        setOrderSuccess(true);
        setIsUploading(false);
        return;
      }

      // ==================== 2. VALIDATE TELEGRAM USERNAME BEFORE WALLET DEDUCT ====================
      if (isTelegramGame && paymentMethod === 'wallet') {
        const cleanTg = userId.trim().replace(/^@+/, '');
        if (!/^[a-zA-Z0-9_]{5,32}$/.test(cleanTg)) {
          alert('Telegram Username မှန်ကန်စွာ ထည့်ပါ (ဥပမာ - @username)');
          setIsUploading(false);
          return;
        }
      }

      // ==================== 3. WALLET DEDUCTION OR SLIP UPLOAD ====================
      let publicUrl: string | null = null;
      let originalWalletBalance: number | null = null;
      const cleanEmail = userEmail.trim();

      if (paymentMethod === 'wallet') {
        if (!cleanEmail) {
          alert('Wallet ဖြင့်ဝယ်ရန် အကောင့်ဝင် (Login) ထားရန် လိုအပ်ပါသည်။');
          setIsUploading(false);
          return;
        }

        const { data: walletList, error: walletError } = await supabase
          .from('users_wallet')
          .select('balance')
          .ilike('email', cleanEmail);

        if (walletError) {
          alert('Database Error: ' + walletError.message);
          setIsUploading(false);
          return;
        }

        if (!walletList || walletList.length === 0) {
          alert('Wallet အကောင့် မတွေ့ပါ သို့မဟုတ် ငွေဖြည့်သွင်းထားခြင်း မရှိသေးပါ။');
          setIsUploading(false);
          return;
        }

        originalWalletBalance = Number(walletList[0].balance);
        if (originalWalletBalance < Number(selectedPkg.price)) {
          alert('သင့် Wallet တွင် ငွေလုံလောက်မှု မရှိပါ။ ကျေးဇူးပြု၍ ငွေအရင်ဖြည့်ပါ။');
          setIsUploading(false);
          return;
        }

        const newBalance = originalWalletBalance - Number(selectedPkg.price);
        const { error: updateError } = await supabase
          .from('users_wallet')
          .update({ balance: newBalance })
          .ilike('email', cleanEmail);

        if (updateError) {
          alert('ငွေဖြတ်ရာတွင် အမှားအယွင်းဖြစ်နေပါသည်: ' + updateError.message);
          setIsUploading(false);
          return;
        }
      } else {
        if (!slipFile) {
          alert('ကျေးဇူးပြု၍ ငွေလွှဲပြေစာ (Screenshot) အရင်တင်ပေးပါ။');
          setIsUploading(false);
          return;
        }
        const fileExt = slipFile.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('receipts').upload(fileName, slipFile);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('receipts').getPublicUrl(fileName);
        publicUrl = data.publicUrl;
      }

      // ==================== 4. INSERT ORDER IN SUPABASE ====================
      const savedPlayerId = isTelegramGame ? `@${userId.trim().replace(/^@+/, '')}` : userId;

      const { data: insertData, error: insertError } = await supabase
        .from('orders')
        .insert([
          {
            game_name: game.name,
            player_id: savedPlayerId,
            zone_id: zoneId || null,
            item_name: selectedPkg.name,
            price: selectedPkg.price,
            payment_method: paymentMethod,
            slip_url: publicUrl,
            status: 'pending',
            user_email: cleanEmail || null,
          },
        ])
        .select();

      if (insertError) {
        if (paymentMethod === 'wallet' && originalWalletBalance !== null) {
          await supabase.from('users_wallet').update({ balance: originalWalletBalance }).ilike('email', cleanEmail);
        }
        throw insertError;
      }

      const newOrderId = insertData && insertData[0] ? insertData[0].id : null;

      // ==================== 5. AUTOMATIC WALLET API FULFILLMENT ====================
      const shouldRunAutoApi = paymentMethod === 'wallet' && !isManualOnlyGame;

      if (shouldRunAutoApi) {
        const endpoint = isTelegramGame ? '/api/telegram/auto' : '/api/order';
        const fzrCategory = game.fzrCat || game.dbCat;
        const fzrOffer = String(selectedPkg.offer_id || selectedPkg.card_id || selectedPkg.id || '');

        const requestBody = isTelegramGame
          ? {
              order_id: newOrderId,
              telegram_username: savedPlayerId,
              item_name: selectedPkg.name,
              offer_id: fzrOffer,
            }
          : isGiftCardGame
            ? {
                order_id: newOrderId,
                kind: 'giftcard',
                category_id: fzrCategory,
                card_id: fzrOffer,
                offer_id: fzrOffer,
                quantity: 1,
                player_id: userId,
              }
            : {
                order_id: newOrderId,
                kind: 'topup',
                category_id: fzrCategory,
                offer_id: fzrOffer,
                player_id: userId,
                zone_id: zoneId || '',
                extra: game.inputType === 'genshin_login' ? `${email}|${password}` : serverField,
              };

        let httpStatus = 0;
        let autoSucceeded = false;
        let providerRef = '';
        let returnedCodes: string[] = [];
        let errorCode = '';
        let errorDetail = '';

        try {
          const autoRes = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody),
          });
          httpStatus = autoRes.status;

          const { rawText, json: autoJson } = await safeParseResponse(autoRes);
          autoSucceeded = autoRes.ok && Boolean(autoJson?.ok || autoJson?.success);

          if (autoSucceeded) {
            providerRef = String(
              autoJson?.orderId ||
                autoJson?.provider_order_id ||
                autoJson?.order?.public_id ||
                autoJson?.order?.id ||
                ''
            );
            if (Array.isArray(autoJson?.codes)) {
              returnedCodes = autoJson.codes.filter((c: any) => typeof c === 'string' && c.trim());
            }
          } else {
            errorCode = String(autoJson?.code || '');
            errorDetail =
              autoJson?.error ||
              autoJson?.message ||
              (rawText.trim().startsWith('<')
                ? `HTTP ${httpStatus} — API Route မတွေ့ပါ (HTML Page ပြန်လာသည်)`
                : rawText.slice(0, 300)) ||
              `HTTP ${httpStatus} — Auto API မအောင်မြင်ပါ`;
          }
        } catch (netErr: any) {
          httpStatus = 0;
          errorCode = 'network_error';
          errorDetail = netErr?.message || 'Network connection error';
        }

        if (autoSucceeded) {
          if (newOrderId) {
            await supabase
              .from('orders')
              .update({
                status: 'done',
                ...(returnedCodes.length > 0
                  ? { zone_id: returnedCodes.join(' | ') }
                  : isTelegramGame && providerRef
                    ? { zone_id: providerRef }
                    : {}),
              })
              .eq('id', newOrderId);
          }

          await sendTelegramText(
            buildReceiptHtml({
              orderId: newOrderId || 'N/A',
              providerRef,
              account: targetAcc,
              extraLine:
                returnedCodes.length > 0
                  ? `🎟️ <b>Codes Issued :</b> ${returnedCodes.length} code(s)`
                  : undefined,
            })
          );

          if (returnedCodes.length > 0) {
            setIssuedCodes(returnedCodes);
          }

          setAutoTopupNote(
            providerRef
              ? `⚡ Auto စနစ်ဖြင့် အောင်မြင်စွာ ဖြည့်သွင်းပြီးပါပြီ! (Ref: ${providerRef})`
              : '⚡ Auto စနစ်ဖြင့် စက္ကန့်ပိုင်းအတွင်း အောင်မြင်စွာ ဖြည့်သွင်းပြီးပါပြီ!'
          );
          setShowPaymentModal(false);
          setOrderSuccess(true);
          setIsUploading(false);
          return;
        }

        // AUTO FAILED -> Refund Wallet + Mark refunded + Send exact Error Alert to Telegram Bot
        let refunded = false;
        if (originalWalletBalance !== null && cleanEmail) {
          const { error: refErr } = await supabase
            .from('users_wallet')
            .update({ balance: originalWalletBalance })
            .ilike('email', cleanEmail);
          refunded = !refErr;
        }

        if (newOrderId) {
          await supabase
            .from('orders')
            .update({ status: refunded ? 'refunded' : 'failed' })
            .eq('id', newOrderId);
        }

        await sendTelegramText(
          buildErrorHtml({
            orderId: newOrderId,
            endpoint,
            httpStatus,
            errorCode,
            errorDetail,
            account: targetAcc,
            refunded,
          })
        );

        alert(
          `❌ Auto Order မအောင်မြင်ပါ\n(${errorDetail})\n\n` +
            (refunded
              ? '✅ သင့် Wallet လက်ကျန်ငွေကို အလိုအလျောက် ပြန်အမ်းပေးပြီးပါပြီ။'
              : '⚠️ ကျေးဇူးပြု၍ Admin ထံ ဆက်သွယ်ပေးပါ။')
        );
        setShowPaymentModal(false);
        setIsUploading(false);
        return;
      }

      // ==================== 6. MANUAL PAYMENT / MANUAL-ONLY PRODUCT NOTIFICATION ====================
      const tgCaption =
        `🚨 <b>အော်ဒါအသစ် ဝင်လာပါပြီ (Order #${escapeHtml(newOrderId || 'N/A')})</b>\n\n` +
        `🎮 <b>ဂိမ်း :</b> ${escapeHtml(game.name)}\n` +
        `👤 <b>အကောင့် :</b> <code>${escapeHtml(targetAcc)}</code>\n` +
        `📦 <b>ပစ္စည်း :</b> ${escapeHtml(selectedPkg.name)}\n` +
        `💰 <b>ဈေးနှုန်း :</b> ${Number(selectedPkg.price).toLocaleString()} Ks\n` +
        `💳 <b>ပေးချေမှု :</b> ${paymentMethod === 'wallet' ? 'Wallet (Manual Service)' : paymentMethod.toUpperCase()}\n` +
        `📧 <b>Email :</b> ${escapeHtml(cleanEmail || 'Guest')}\n\n` +
        `⏳ <i>Admin Panel တွင် ဝင်ရောက်စစ်ဆေးဖြည့်သွင်းပေးပါ။</i>`;

      try {
        if (paymentMethod === 'wallet' || !slipFile) {
          await sendTelegramText(tgCaption);
        } else {
          const formData = new FormData();
          formData.append('chat_id', CHAT_ID);
          formData.append('photo', slipFile);
          formData.append('caption', tgCaption);
          formData.append('parse_mode', 'HTML');
          await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
            method: 'POST',
            body: formData,
          });
        }
      } catch (tgError) {
        console.error('Telegram Notification Error:', tgError);
      }

      setAutoTopupNote('⏳ အော်ဒါလက်ခံရရှိပါပြီ — Admin မှ မိနစ်ပိုင်းအတွင်း စစ်ဆေးဖြည့်သွင်းပေးပါမည်။');
      setShowPaymentModal(false);
      setOrderSuccess(true);
    } catch (error: any) {
      await sendTelegramText(
        buildErrorHtml({
          endpoint: 'checkout_process',
          httpStatus: 500,
          errorDetail: error?.message || 'Unexpected checkout error',
          account: getTargetAccountText(),
          refunded: false,
        })
      );
      alert('Error processing order: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <main className="min-h-screen pb-28 relative bg-[#191252] text-white font-sans overflow-x-hidden selection:bg-[#C3A9E0]/40">
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-2">
          {/* ==================== HERO GAME BANNER ==================== */}
          <div className={`relative w-full p-6 md:p-8 overflow-hidden flex flex-col md:flex-row items-center md:items-start mb-8 mt-2 ${glassIridescentCard}`}>
            <div className="absolute right-[-10px] md:right-8 top-1/2 -translate-y-1/2 w-32 h-32 md:w-[220px] md:h-[220px] opacity-20 md:opacity-65 pointer-events-none flex items-center justify-center">
              <img
                src="/painggyi-logo-clear.png"
                alt="Paing Gyi Logo"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-6 w-full md:w-[70%]">
              <div className="w-20 h-20 md:w-28 md:h-28 flex-shrink-0 rounded-[1.25rem] overflow-hidden border border-[#C3A9E0]/45 bg-[#281E76] flex items-center justify-center">
                <img
                  src={game.img}
                  alt={game.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.currentTarget;
                    const step = target.dataset.fallbackStep || '0';
                    if (step === '0' && game.dbCat && !target.src.endsWith(`/${game.dbCat}.jpg`)) {
                      target.dataset.fallbackStep = '1';
                      target.src = `/${game.dbCat}.jpg`;
                    } else if (step !== '2' && !target.src.endsWith('/painggyi-logo-clear.png')) {
                      target.dataset.fallbackStep = '2';
                      target.src = '/painggyi-logo-clear.png';
                      target.className = 'w-16 h-16 object-contain opacity-80';
                    }
                  }}
                />
              </div>

              <div className="text-center md:text-left flex flex-col justify-center pt-1">
                <h1 className="text-xl md:text-[28px] font-black tracking-tight leading-tight bg-gradient-to-r from-[#F5F0DC] via-white to-[#C3A9E0] bg-clip-text text-transparent">
                  {game.name}
                </h1>
                <p className="text-xs md:text-sm text-[#8ee3fc] font-semibold mt-1">{game.sub}</p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 md:gap-4 text-[10px] md:text-xs font-bold text-[#F5F0DC]/85 mt-3">
                  <span className="flex items-center gap-1 whitespace-nowrap"><span className="text-amber-300 text-sm">★</span> Verified Service</span>
                  <span className="text-[#C3A9E0]/35">•</span>
                  <span className="flex items-center gap-1 whitespace-nowrap">
                    <span className="text-[#8ee3fc] text-sm">👥</span>
                    {orderCount > 0 ? `${orderCount} players` : 'Active players'}
                  </span>
                  <span className="text-[#C3A9E0]/35">•</span>
                  <span className="flex items-center gap-1 whitespace-nowrap"><span className="text-emerald-300 text-sm">⚡</span> Fast process</span>
                </div>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-4">
                  <span className="px-3 py-1.5 bg-[#281E76]/85 border border-[#C3A9E0]/35 text-white text-[9px] md:text-[10px] font-bold rounded-full">
                    CS 24/7
                  </span>
                  <span className="px-3 py-1.5 bg-[#281E76]/85 border border-[#C3A9E0]/35 text-white text-[9px] md:text-[10px] font-bold rounded-full">
                    Instant Process
                  </span>
                  <span className="px-3 py-1.5 bg-[#281E76]/85 border border-[#C3A9E0]/35 text-white text-[9px] md:text-[10px] font-bold rounded-full">
                    100% Safe
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6">
            <div className="lg:col-span-2 space-y-6 md:space-y-8">
              {/* ==================== STEP 01: CHOOSE NOMINAL AMOUNT ==================== */}
              <section>
                <div className="flex items-end gap-2.5 md:gap-3 mb-4">
                  <span className="text-3xl md:text-4xl italic font-black bg-gradient-to-b from-[#C3A9E0] to-[#413C8F]/30 bg-clip-text text-transparent select-none">01</span>
                  <div className="mb-0.5 md:mb-1">
                    <h2 className="text-base md:text-lg font-black text-white">Choose Nominal Amount</h2>
                    <p className="text-[#C3A9E0]/75 text-[9px] md:text-[11px]">Pick the {game.name} amount you want to top up</p>
                  </div>
                </div>

                {isLoadingPrices ? (
                  <div className={`text-center text-[#C3A9E0] py-10 font-medium animate-pulse text-sm ${glassSubCard}`}>
                    Loading packages...
                  </div>
                ) : displayPackages.length === 0 ? (
                  <div className={`text-center text-[#C3A9E0]/60 py-10 text-sm ${glassSubCard}`}>No items available yet.</div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 md:gap-3.5">
                    {displayPackages.map((pkg: any) => {
                      const isSelected = selectedPkg?.id === pkg.id;
                      return (
                        <button
                          key={pkg.id}
                          onClick={() => setSelectedPkg(pkg)}
                          className={`relative p-3 md:p-4 rounded-2xl text-left transition-transform duration-150 overflow-hidden h-full flex flex-col justify-between transform-gpu ${
                            isSelected
                              ? 'bg-gradient-to-br from-[#4C9AB2]/75 via-[#413C8F]/90 to-[#C3A9E0]/65 border-2 border-[#C3A9E0] -translate-y-0.5'
                              : 'bg-[#281E76]/85 border border-[#C3A9E0]/25 hover:border-[#C3A9E0]/55 hover:bg-[#352C7A]'
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute top-0 right-0 bg-gradient-to-bl from-[#4C9AB2] to-[#C3A9E0] rounded-bl-xl p-1.5 border-b border-l border-white/40">
                              <svg className="h-2.5 w-2.5 md:h-3 md:w-3 text-[#191252]" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                            </div>
                          )}
                          <div>
                            <div className="text-xs md:text-sm mb-1 line-clamp-2 text-white font-bold">
                              {pkg.name}
                            </div>
                            <div className={`text-[9px] md:text-[10px] mb-2 md:mb-3 ${isSelected ? 'text-[#F5F0DC]/90' : 'text-[#C3A9E0]/60'}`}>
                              {pkg.bonus || (isGiftCardGame ? 'Instant Auto Code' : 'No bonus')}
                            </div>
                          </div>
                          <div className={`text-xs md:text-sm font-black mt-auto pt-2 border-t ${isSelected ? 'text-[#F5F0DC] border-white/30' : 'text-[#8ee3fc] border-[#C3A9E0]/20'}`}>
                            {Number(pkg.price).toLocaleString()} Ks
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* ==================== STEP 02: GAME ACCOUNT DATA ==================== */}
              <section>
                <div className="flex items-end gap-2.5 md:gap-3 mb-4">
                  <span className="text-3xl md:text-4xl italic font-black bg-gradient-to-b from-[#C3A9E0] to-[#413C8F]/30 bg-clip-text text-transparent select-none">02</span>
                  <div className="mb-0.5 md:mb-1">
                    <h2 className="text-base md:text-lg font-black text-white">Game Account Data</h2>
                    <p className="text-[#C3A9E0]/75 text-[9px] md:text-[11px]">Make sure your account details are correct</p>
                  </div>
                </div>

                <div className={`p-4 md:p-6 space-y-4 ${glassCard}`}>
                  {game.inputType === 'mlbb' && (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                        <div className="w-full sm:w-1/2 relative">
                          <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">User ID <span className="text-[#8ee3fc]">*</span></label>
                          <input type="text" placeholder="Enter User ID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                        </div>
                        <div className="w-full sm:w-1/2 relative">
                          <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">Server (Zone) ID <span className="text-[#8ee3fc]">*</span></label>
                          <input type="text" placeholder="Enter Zone ID" className={glassInput} value={zoneId} onChange={(e) => setZoneId(e.target.value)} />
                        </div>
                      </div>

                      {isCheckingId && (
                        <div className="flex items-center justify-center gap-2 text-[#8ee3fc] text-xs font-bold py-2">
                          Checking Account...
                        </div>
                      )}

                      {!isCheckingId && idCheckResult.status !== 'idle' && (
                        <div className={`w-full p-4 rounded-2xl border ${idCheckResult.status === 'success' ? 'bg-emerald-500/20 border-emerald-400/45' : 'bg-rose-500/20 border-rose-400/45'}`}>
                          {idCheckResult.status === 'success' ? (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className="text-2xl">{idCheckResult.flag}</span>
                                <div className="flex flex-col">
                                  <span className="text-white font-black text-sm">{idCheckResult.name}</span>
                                  <span className="text-emerald-300 text-[10px] font-bold uppercase">{idCheckResult.region}</span>
                                </div>
                              </div>
                              <span className="bg-emerald-500/30 border border-emerald-300/45 text-emerald-200 text-[10px] font-black px-3 py-1 rounded-full">
                                VALID
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <span className="text-rose-200 font-bold text-sm">Account not found</span>
                              <span className="bg-rose-500/30 border border-rose-300/45 text-rose-200 text-[10px] font-black px-3 py-1 rounded-full">
                                INVALID
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {(game.inputType === 'pubg' || game.inputType === 'eafc' || game.inputType === 'dynamic_game') && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Player ID / Account ID <span className="text-[#8ee3fc]">*</span></label>
                        <input type="text" placeholder="Enter Player ID / Account" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                      </div>
                      <div>
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Server / Zone (Optional)</label>
                        <input type="text" placeholder="Optional" className={glassInput} value={zoneId} onChange={(e) => setZoneId(e.target.value)} />
                      </div>
                    </div>
                  )}

                  {game.inputType === 'capcut' && (
                    <div>
                      <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">CapCut User ID <span className="text-[#8ee3fc]">*</span></label>
                      <input type="text" placeholder="Enter User ID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                    </div>
                  )}

                  {game.inputType === 'genshin_global' && (
                    <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                      <div className="w-full sm:w-1/2 relative">
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Genshin UID <span className="text-[#8ee3fc]">*</span></label>
                        <input type="text" placeholder="Enter Genshin UID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                      </div>
                      <div className="w-full sm:w-1/2 relative">
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Server <span className="text-[#8ee3fc]">*</span></label>
                        <select className={glassInput} value={serverField} onChange={(e) => setServerField(e.target.value)}>
                          <option value="america" className="bg-[#191252] text-white">America</option>
                          <option value="asia" className="bg-[#191252] text-white">Asia</option>
                          <option value="europe" className="bg-[#191252] text-white">Europe</option>
                          <option value="tw_hk_mo" className="bg-[#191252] text-white">TW, HK, MO</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {game.inputType === 'genshin_login' && (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                        <div className="w-full sm:w-1/2 relative">
                          <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">HoYoverse Email <span className="text-[#8ee3fc]">*</span></label>
                          <input type="email" placeholder="Email Address" className={glassInput} value={email} onChange={(e) => setEmail(e.target.value)} />
                        </div>
                        <div className="w-full sm:w-1/2 relative">
                          <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Password <span className="text-[#8ee3fc]">*</span></label>
                          <input type="password" placeholder="Password" className={glassInput} value={password} onChange={(e) => setPassword(e.target.value)} />
                        </div>
                      </div>
                      <div>
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Genshin UID <span className="text-[#8ee3fc]">*</span></label>
                        <input type="text" placeholder="Enter Genshin UID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                      </div>
                    </div>
                  )}

                  {(game.inputType === 'username' || game.inputType === 'email') && (
                    <div>
                      <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">
                        {id === 'smile-coin'
                          ? 'Note / Smile Account (Optional)'
                          : isTelegramGame
                            ? 'Telegram Username (@username)'
                            : isGiftCardGame
                              ? 'Email Address (For Receipt / Backup)'
                              : 'Account ID / Email'}{' '}
                        {id !== 'smile-coin' && <span className="text-[#8ee3fc]">*</span>}
                      </label>
                      <input
                        type="text"
                        placeholder={
                          id === 'smile-coin'
                            ? 'ဝယ်ယူပြီးသည်နှင့် Voucher Code တန်းပေါ်လာပါမည် (Optional)'
                            : isTelegramGame
                              ? 'Enter Telegram Username (e.g. @painggyi)'
                              : isGiftCardGame
                                ? 'Wallet ဖြင့်ဝယ်ပါက Code တန်းပေါ်လာပါမည် (Email ထည့်ထားပါ)'
                                : 'Enter Player ID, Username, or Email'
                        }
                        className={glassInput}
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                      />
                    </div>
                  )}

                  {game.inputType === 'heartopia' && (
                    <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                      <div className="w-full sm:w-1/2 relative">
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">User ID <span className="text-[#8ee3fc]">*</span></label>
                        <input type="text" placeholder="Enter User ID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                      </div>
                      <div className="w-full sm:w-1/2 relative">
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Server <span className="text-[#8ee3fc]">*</span></label>
                        <select className={glassInput} value={serverField} onChange={(e) => setServerField(e.target.value)}>
                          <option value="America" className="bg-[#191252] text-white">America</option>
                          <option value="Asia" className="bg-[#191252] text-white">Asia</option>
                          <option value="Global" className="bg-[#191252] text-white">Global</option>
                          <option value="SEA" className="bg-[#191252] text-white">SEA</option>
                          <option value="TW,HK,MO" className="bg-[#191252] text-white">TW,HK,MO</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* ==================== STEP 03: CHOOSE PAYMENT METHOD ==================== */}
              <section>
                <div className="flex items-end gap-2.5 md:gap-3 mb-4">
                  <span className="text-3xl md:text-4xl italic font-black bg-gradient-to-b from-[#C3A9E0] to-[#413C8F]/30 bg-clip-text text-transparent select-none">03</span>
                  <div className="mb-0.5 md:mb-1">
                    <h2 className="text-base md:text-lg font-black text-white">Choose Payment Method</h2>
                    <p className="text-[#C3A9E0]/75 text-[9px] md:text-[11px]">
                      {id === 'smile-coin'
                        ? 'Instant Auto-Code delivery via Website Wallet'
                        : isGiftCardGame
                          ? 'Wallet ဖြင့်ဝယ်ပါက Voucher Code / Link ချက်ချင်းတန်းပေါ်လာပါမည်'
                          : isManualOnlyGame
                            ? 'Admin မှ မိနစ်ပိုင်းအတွင်း စစ်ဆေးဖြည့်သွင်းပေးပါမည်'
                            : 'Wallet ဖြင့်ဝယ်ပါက Auto Top-up တန်းဝင်ပါမည်'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 md:gap-3">
                  {availablePaymentMethods.map((pm) => {
                    const isSelected = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`relative p-3 md:p-3.5 rounded-2xl flex flex-col items-center justify-center gap-2 transition-transform duration-150 transform-gpu ${
                          isSelected
                            ? 'bg-gradient-to-br from-[#4C9AB2]/75 via-[#413C8F]/90 to-[#C3A9E0]/65 border-2 border-[#C3A9E0] -translate-y-0.5'
                            : 'bg-[#281E76]/85 border border-[#C3A9E0]/25 hover:border-[#C3A9E0]/55 hover:bg-[#352C7A]'
                        }`}
                      >
                        <div className="w-9 h-9 md:w-11 md:h-11 rounded-xl bg-white/95 border border-white flex items-center justify-center p-1 overflow-hidden mb-0.5">
                          <img
                            src={pm.img}
                            alt={pm.name}
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.parentElement!.innerHTML = `<span class="text-[#281E76] font-black text-xs">${pm.name.charAt(0)}</span>`;
                            }}
                          />
                        </div>
                        <span className={`text-[10px] md:text-xs font-bold text-center ${isSelected ? 'text-white' : 'text-[#C3A9E0]'}`}>
                          {pm.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* ==================== RIGHT COLUMN: ORDER SUMMARY ==================== */}
            <div className="lg:col-span-1">
              <div className={`sticky top-24 p-5 md:p-6 ${glassIridescentCard}`}>
                <h3 className="text-[#C3A9E0] text-[10px] md:text-xs font-black uppercase tracking-widest mb-4 border-b border-[#C3A9E0]/25 pb-3">
                  Order Summary
                </h3>

                <div className="flex items-center gap-3 mb-5">
                  <img
                    src={game.img}
                    alt={game.name}
                    className="w-11 h-11 md:w-12 md:h-12 rounded-xl object-cover border border-[#C3A9E0]/45"
                    onError={(e) => { e.currentTarget.src = '/painggyi-logo-clear.png'; }}
                  />
                  <div>
                    <h4 className="text-white font-black text-xs md:text-sm">{game.name}</h4>
                    <p className="text-[#8ee3fc] text-[10px] md:text-xs font-bold mt-0.5">{selectedPkg ? selectedPkg.name : 'No amount selected'}</p>
                  </div>
                </div>

                <div className="space-y-3.5 mb-5">
                  <div className="bg-[#191252]/75 p-3 rounded-xl border border-[#C3A9E0]/25">
                    <p className="text-[#C3A9E0]/65 text-[9px] md:text-[10px] uppercase tracking-wider mb-0.5">Target Account</p>
                    <p className="text-white text-[11px] md:text-xs font-semibold italic break-words">{getTargetAccountText()}</p>
                  </div>
                  <div className="bg-[#191252]/75 p-3 rounded-xl border border-[#C3A9E0]/25">
                    <p className="text-[#C3A9E0]/65 text-[9px] md:text-[10px] uppercase tracking-wider mb-0.5">Payment Method</p>
                    <p className="text-white text-[11px] md:text-xs font-semibold italic">
                      {paymentMethod ? paymentMethods.find(p => p.id === paymentMethod)?.name : 'Not selected'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#C3A9E0]/25 pt-4 mb-3">
                  <div className="flex justify-between text-[11px] md:text-xs">
                    <span className="text-[#C3A9E0]/80">Subtotal</span>
                    <span className="text-white font-bold">{selectedPkg ? Number(selectedPkg.price).toLocaleString() : 0} Ks</span>
                  </div>
                </div>

                <div className="flex justify-between items-center border-t border-[#C3A9E0]/25 pt-4 mb-6">
                  <span className="text-white font-bold text-xs md:text-sm">Total Payment</span>
                  <span className="text-[#F5F0DC] font-black text-lg md:text-xl">
                    {selectedPkg ? Number(selectedPkg.price).toLocaleString() : 0} Ks
                  </span>
                </div>

                <button
                  onClick={openPaymentModal}
                  disabled={!isFormValid}
                  className={`w-full py-3.5 rounded-2xl font-black text-xs md:text-sm uppercase tracking-wider transition-opacity duration-150 ${
                    isFormValid
                      ? primaryGlassBtn
                      : 'bg-[#191252]/75 border border-[#C3A9E0]/20 text-[#C3A9E0]/45 cursor-not-allowed'
                  }`}
                >
                  {!isFormValid ? 'Complete data first' : 'Buy Now'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-50">
        <BottomNav />
      </div>

      {/* ==================== PAYMENT MODAL ==================== */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#191252]/85 px-4 backdrop-blur-sm">
          <div className="bg-gradient-to-br from-[#281E76] via-[#3A3482] to-[#191252] p-5 md:p-7 rounded-3xl border border-[#C3A9E0]/45 w-full max-w-md shadow-2xl relative text-white overflow-hidden">
            <button
              onClick={() => setShowPaymentModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#191252]/80 border border-[#C3A9E0]/35 text-[#C3A9E0] hover:text-white flex items-center justify-center text-sm"
            >
              ✕
            </button>

            <h3 className="text-lg md:text-xl font-black bg-gradient-to-r from-[#F5F0DC] to-[#C3A9E0] bg-clip-text text-transparent mb-1.5">
              ငွေပေးချေရန်
            </h3>

            {paymentMethod === 'wallet' ? (
              <p className="text-[#C3A9E0]/80 text-[11px] md:text-xs mb-5">သင့် Wallet ဖြင့် အလိုအလျောက် ပေးချေပါမည်။</p>
            ) : (
              <p className="text-[#C3A9E0]/80 text-[11px] md:text-xs mb-5">အောက်ပါအကောင့်သို့ ငွေလွှဲပြီး ပြေစာ (Screenshot) တင်ပေးပါ။</p>
            )}

            {paymentMethod !== 'wallet' && (
              <div className="bg-[#191252]/75 p-4 md:p-5 rounded-2xl border border-[#C3A9E0]/35 mb-5 relative z-10">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[#C3A9E0]/75 text-[10px] md:text-xs uppercase font-bold tracking-wider">Pay To:</span>
                  <span className="text-[#191252] font-black text-xs uppercase bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] px-3 py-1 rounded-full">
                    {paymentMethod}
                  </span>
                </div>
                <div className="text-white text-xl md:text-2xl font-black tracking-widest mt-2 select-all">
                  {adminAccounts[paymentMethod]?.phone}
                </div>
                <div className="text-[#C3A9E0] text-xs md:text-sm mt-1">အမည်: {adminAccounts[paymentMethod]?.name}</div>

                <div className="flex justify-between items-end mt-4 pt-3.5 border-t border-[#C3A9E0]/25">
                  <span className="text-[#C3A9E0]/80 text-[10px] md:text-xs">ကျသင့်ငွေ</span>
                  <span className="text-[#F5F0DC] font-black text-lg md:text-xl">{Number(selectedPkg?.price).toLocaleString()} Ks</span>
                </div>
              </div>
            )}

            {paymentMethod === 'wallet' ? (
              <div className="mb-6 relative z-10">
                <label className="block text-[#C3A9E0] text-[10px] md:text-xs font-bold mb-2 uppercase tracking-wider">Your Account Email</label>
                <div className="w-full bg-[#191252]/85 border border-[#C3A9E0]/30 rounded-xl px-4 py-3 text-white text-xs md:text-sm font-bold opacity-85 cursor-not-allowed overflow-hidden text-ellipsis">
                  {userEmail || 'Please Login First'}
                </div>
                <div className="flex justify-between items-end mt-4 pt-4 border-t border-[#C3A9E0]/25">
                  <span className="text-[#C3A9E0]/80 text-[10px] md:text-xs">ဖြတ်တောက်မည့်ငွေ</span>
                  <span className="text-[#F5F0DC] font-black text-lg md:text-xl">{Number(selectedPkg?.price).toLocaleString()} Ks</span>
                </div>
              </div>
            ) : (
              <div className="mb-6 relative z-10">
                <label className="block text-[#C3A9E0] text-[10px] md:text-xs font-bold mb-2.5 uppercase tracking-wider">
                  ငွေလွှဲပြေစာ (Screenshot) ရွေးရန် <span className="text-[#8ee3fc]">*</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setSlipFile(e.target.files?.[0] || null)}
                  className="w-full text-[11px] md:text-xs text-[#C3A9E0] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border file:border-[#C3A9E0]/50 file:text-[11px] file:font-black file:bg-gradient-to-r file:from-[#4C9AB2] file:to-[#C3A9E0] file:text-[#191252] cursor-pointer border border-dashed border-[#C3A9E0]/40 bg-[#191252]/75 rounded-2xl p-2"
                />
              </div>
            )}

            <button
              onClick={confirmOrder}
              disabled={isUploading || (paymentMethod !== 'wallet' && !slipFile)}
              className={`w-full py-3.5 md:py-4 rounded-2xl font-black text-xs md:text-sm uppercase tracking-wider transition-opacity duration-150 relative z-10 ${
                (!slipFile && paymentMethod !== 'wallet') || isUploading
                  ? 'bg-[#191252]/75 border border-[#C3A9E0]/20 text-[#C3A9E0]/45 cursor-not-allowed'
                  : primaryGlassBtn
              }`}
            >
              {isUploading ? 'Processing...' : (paymentMethod === 'wallet' ? 'Confirm Wallet Payment' : 'Confirm Order & Upload')}
            </button>
          </div>
        </div>
      )}

      {/* ==================== ORDER SUCCESS MODAL ==================== */}
      {orderSuccess && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#191252]/85 px-4 backdrop-blur-sm">
          <div className="bg-gradient-to-br from-[#281E76] via-[#3A3482] to-[#191252] p-6 md:p-8 rounded-3xl text-center max-w-sm w-full border border-[#C3A9E0]/45 shadow-2xl relative overflow-hidden">
            <div className="w-14 h-14 md:w-16 md:h-16 bg-emerald-500/25 border border-emerald-300/50 rounded-2xl flex items-center justify-center mx-auto mb-4 relative z-10">
              <svg className="w-7 h-7 md:w-8 md:h-8 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
            </div>
            <h2 className="font-black text-lg md:text-xl mb-1.5 text-white relative z-10">Order Successful!</h2>

            {issuedCodes.length > 0 ? (
              <div className="my-4 bg-[#191252]/85 border border-[#4C9AB2]/50 rounded-2xl p-4 text-left relative z-10">
                <p className="text-[#8ee3fc] text-[10px] font-black uppercase tracking-wider mb-2">
                  🎟️ Your {game.name} Voucher Code:
                </p>
                {issuedCodes.map((c, idx) => (
                  <div key={idx} className="bg-[#281E76]/90 border border-[#C3A9E0]/35 rounded-xl px-3 py-2.5 font-mono text-xs md:text-sm font-black text-[#F5F0DC] break-all select-all mb-2">
                    {c}
                  </div>
                ))}
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(issuedCodes.join('\n'));
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 2000);
                  }}
                  className="w-full mt-1 py-2 rounded-xl bg-emerald-500/30 border border-emerald-300/50 text-emerald-200 text-xs font-black"
                >
                  {copiedCode ? 'Copied Code ✓' : 'Copy Voucher Code'}
                </button>
                <p className="text-[#C3A9E0]/70 text-[10px] mt-2 text-center">
                  Code ကို Copy ကူးသိမ်းထားပါ (Order History တွင်လည်း ပြန်ကြည့်နိုင်ပါသည်)
                </p>
              </div>
            ) : (
              <p className="text-[#C3A9E0]/80 text-xs mb-6 relative z-10">
                {autoTopupNote || 'Admin will process your order shortly.'}
              </p>
            )}

            <button
              onClick={() => window.location.href = '/'}
              className={`relative z-10 inline-block font-black py-3 px-8 rounded-2xl w-full text-xs md:text-sm ${primaryGlassBtn}`}
            >
              Return Home
            </button>
          </div>
        </div>
      )}
    </main>
  );
}