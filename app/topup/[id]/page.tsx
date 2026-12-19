'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';
import BottomNav from '../../../components/BottomNav';
import CelestialBackground from '../../../components/CelestialBackground';
import MyanMyanPayQRCard, { ActiveMMQRPayment } from '../../../components/MyanMyanPayQRCard';
import { calculateMmqrFee, getMmqrFeeLabel } from '../../../lib/mmpay-config';
import { useParams } from 'next/navigation';
import { supabase } from '../../../lib/supabase';

const DIRECT_MMQR_STORAGE_KEY = 'pg_active_mmpay_direct_tx';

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

function extractOfferId(pkg: any): string {
  if (pkg?.offer_id) return String(pkg.offer_id).trim();
  if (pkg?.card_id) return String(pkg.card_id).trim();
  const raw = String(pkg?.id || '').trim();
  if (raw.includes('__')) {
    return raw.split('__').slice(1).join('__');
  }
  return raw;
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

function classifyPackageGroup(pkg: any): 'pass' | 'bundle' | 'double' | 'instant' {
  const name = `${pkg?.name || ''} ${pkg?.bonus || ''}`.toLowerCase();
  if (name.includes('double') || name.includes('2x') || name.includes('first recharge')) return 'double';
  if (name.includes('pass') || name.includes('weekly') || name.includes('twilight') || name.includes('starlight') || name.includes('membership')) return 'pass';
  if (name.includes('bundle') || name.includes('pack') || name.includes('box') || name.includes('coupon')) return 'bundle';
  return 'instant';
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
  const [pkgTab, setPkgTab] = useState<'all' | 'instant' | 'double' | 'bundle' | 'pass'>('all');
  const [sortOrder, setSortOrder] = useState<'default' | 'low' | 'high'>('default');
  const [paymentTab, setPaymentTab] = useState<'direct' | 'wallet'>(id === 'smile-coin' ? 'wallet' : 'direct');
  const [paymentMethod, setPaymentMethod] = useState<string>(id === 'smile-coin' ? 'wallet' : '');

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [autoTopupNote, setAutoTopupNote] = useState('');
  const [isLoadingPrices, setIsLoadingPrices] = useState(true);
  const [orderCount, setOrderCount] = useState(0);

  // Direct MMQR state
  const [activeDirectMmqr, setActiveDirectMmqr] = useState<(ActiveMMQRPayment & { summaryTitle?: string }) | null>(null);
  const [mmqrGenerating, setMmqrGenerating] = useState(false);
  const [mmqrCancelling, setMmqrCancelling] = useState(false);
  const [mmqrError, setMmqrError] = useState('');
  const [mmqrFulfilling, setMmqrFulfilling] = useState(false);
  const fulfillWaitRef = useRef(0);

  const [issuedCodes, setIssuedCodes] = useState<string[]>([]);
  const [copiedCode, setCopiedCode] = useState(false);

  const [isCheckingId, setIsCheckingId] = useState(false);
  const [idCheckResult, setIdCheckResult] = useState<{
    status: 'idle' | 'success' | 'error';
    name: string;
    region: string;
    flag: string;
    apiUnavailable?: boolean;
  }>({
    status: 'idle',
    name: '',
    region: '',
    flag: '',
  });
  const [bypassIdCheck, setBypassIdCheck] = useState(false);
  const [idRetryCount, setIdRetryCount] = useState(0);

  const checkTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveDirectMmqrCache = (payment: (ActiveMMQRPayment & { summaryTitle?: string }) | null) => {
    try {
      if (payment && payment.status === 'PENDING') {
        localStorage.setItem(DIRECT_MMQR_STORAGE_KEY, JSON.stringify(payment));
      } else {
        localStorage.removeItem(DIRECT_MMQR_STORAGE_KEY);
      }
    } catch {}
  };

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) {
        setUserEmail(session.user.email);
        setAccessToken(session.access_token || null);
        const { data: balRow } = await supabase
          .from('users_wallet')
          .select('balance')
          .ilike('email', session.user.email)
          .maybeSingle();
        setWalletBalance(balRow ? Number(balRow.balance || 0) : 0);
      }
    };
    fetchUser();
  }, []);

  // Restore active pending Direct MMQR after refresh (Compliance UX 02 & 04)
  useEffect(() => {
    try {
      const cached = localStorage.getItem(DIRECT_MMQR_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.orderId && parsed?.clientToken && new Date(parsed.expiresAt).getTime() > Date.now()) {
          setActiveDirectMmqr(parsed);
        } else {
          localStorage.removeItem(DIRECT_MMQR_STORAGE_KEY);
        }
      }
    } catch {}
  }, []);

  // Auto-close Direct MMQR modal when paid (Compliance UX 01)
  const pollDirectMmqr = useCallback(async () => {
    if (!activeDirectMmqr || activeDirectMmqr.status !== 'PENDING' || !activeDirectMmqr.clientToken) return;
    try {
      const url = `/api/myanmyanpay/status?orderId=${encodeURIComponent(activeDirectMmqr.orderId)}&clientToken=${encodeURIComponent(activeDirectMmqr.clientToken)}`;
      const headers: Record<string, string> = {};
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      const res = await fetch(url, { headers, cache: 'no-store' });
      const data = await res.json();
      const status = data?.payment?.status;

      if (status === 'SUCCESS') {
        const fr = data?.payment?.fulfillmentResult;
        if (!fr && fulfillWaitRef.current < 15) {
          fulfillWaitRef.current += 1;
          setMmqrFulfilling(true);
          return;
        }
        fulfillWaitRef.current = 0;
        setMmqrFulfilling(false);
        setActiveDirectMmqr(null);
        saveDirectMmqrCache(null);
        if (Array.isArray(fr?.codes) && fr.codes.length > 0) {
          setIssuedCodes(fr.codes);
        }
        setAutoTopupNote(
          fr?.note || '⚡ MMQR ငွေပေးချေမှု အောင်မြင်ပါပြီ! အော်ဒါကို အလိုအလျောက် ဖြည့်သွင်းပေးပြီးပါပြီ။'
        );
        setOrderSuccess(true);
      } else if (status === 'EXPIRED' || status === 'CANCELLED' || status === 'FAILED') {
        fulfillWaitRef.current = 0;
        setMmqrFulfilling(false);
        setActiveDirectMmqr(null);
        saveDirectMmqrCache(null);
        setMmqrError(`Payment ${status.toLowerCase()}. Please try again.`);
      }
    } catch {}
  }, [activeDirectMmqr, accessToken]);

  useEffect(() => {
    if (!activeDirectMmqr || activeDirectMmqr.status !== 'PENDING') return;
    const poll = setInterval(pollDirectMmqr, 3000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') pollDirectMmqr();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activeDirectMmqr, pollDirectMmqr]);

  const adminAccounts: Record<string, { name: string; phone: string }> = {
    kpay: { name: 'Paing Gyi', phone: '09755008854' },
    wave: { name: 'Paing Gyi', phone: '09967241375' },
    ayapay: { name: 'Paing Gyi', phone: '09967241375' },
    uabpay: { name: 'Paing Gyi', phone: '09967241375' },
  };

  const smileCoinPackages = [
    { id: '30', jcProductId: '30', name: 'R$ 30 Smile Coin Code', bonus: 'Instant Auto Code', price: 24400 },
    { id: '100', jcProductId: '100', name: 'R$ 100 Smile Coin Code', bonus: 'Instant Auto Code', price: 81100 },
    { id: '500', jcProductId: '500', name: 'R$ 500 Smile Coin Code', bonus: 'Instant Auto Code', price: 405400 },
    { id: '1000', jcProductId: '1000', name: 'R$ 1000 Smile Coin Code', bonus: 'Instant Auto Code', price: 810800 },
    { id: '5000', jcProductId: '5000', name: 'R$ 5000 Smile Coin Code', bonus: 'Instant Auto Code', price: 4050000 },
  ];

  const telegramPackages = [
    { id: 'tg_1', name: '50 Stars', price: 3552, bonus: 'No bonus' },
    { id: 'tg_3', name: '100 Stars', price: 7058, bonus: 'No bonus' },
  ];

  const aniimoPackages = [
    { id: 'an1', name: '60 Stars', price: 3900, bonus: 'No bonus' },
    { id: 'an2', name: '300 Stars', price: 23000, bonus: 'No bonus' },
  ];

  const spotifyPackages = [
    { id: 'sp1', name: '1m - Individual', bonus: 'Individual Plan', price: 8500 },
    { id: 'sp2', name: '3m - Individual', bonus: 'Individual Plan', price: 33000 },
  ];

  const gameConfigs: Record<string, any> = {
    // Mobile Legends (All Servers)
    'mobile-legends': { name: 'Mobile Legends', sub: 'Global Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_global', fzrCat: 'mobile_legends_global' },
    'mobile-legends-br': { name: 'Mobile Legends (BR)', sub: 'Brazil Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_brazil', fzrCat: 'mobile_legends_brazil' },
    'mobile-legends-ph': { name: 'Mobile Legends (PH)', sub: 'Philippines Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_philippines', fzrCat: 'mobile_legends_philippines' },
    'mobile-legends-id': { name: 'Mobile Legends (ID)', sub: 'Indonesia Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_indonesia', fzrCat: 'mobile_legends_indonesia' },
    'mobile-legends-my': { name: 'Mobile Legends (MY)', sub: 'Malaysia Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_malaysia', fzrCat: 'mobile_legends_malaysia' },
    'mobile-legends-sg': { name: 'Mobile Legends (SG)', sub: 'Singapore Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_singapore', fzrCat: 'mobile_legends_singapore' },
    'mobile-legends-ru': { name: 'Mobile Legends (RU)', sub: 'Russia Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_ru', fzrCat: 'mobile_legends_ru' },
    'mobile-legends-tr': { name: 'Mobile Legends (TR)', sub: 'Turkey Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_turkey', fzrCat: 'mobile_legends_turkey' },
    'mobile-legends-us': { name: 'Mobile Legends (US)', sub: 'United States Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_united_states', fzrCat: 'mobile_legends_united_states' },
    'mobile-legends-special': { name: 'Mobile Legends (Special)', sub: 'Special Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_special', fzrCat: 'mobile_legends_special' },
    'mobile-legends-exclusive': { name: 'Mobile Legends (Exclusive)', sub: 'Exclusive Server', img: '/mlbb.png', packages: [], inputType: 'mlbb', dbCat: 'mobile_legends_exclusive', fzrCat: 'mobile_legends_exclusive' },

    // Magic Chess Go Go (All Servers)
    'magic-chess': { name: 'Magic Chess Go Go', sub: 'Global Server', img: '/MCGG.png', packages: [], inputType: 'mlbb', dbCat: 'magic_chess_gogo_global', fzrCat: 'magic_chess_gogo_global' },
    'mcgg': { name: 'Magic Chess Go Go', sub: 'Global Server', img: '/MCGG.png', packages: [], inputType: 'mlbb', dbCat: 'magic_chess_gogo_global', fzrCat: 'magic_chess_gogo_global' },
    'magic-chess-id': { name: 'Magic Chess Go Go (ID)', sub: 'Indonesia Server', img: '/MCGG.png', packages: [], inputType: 'mlbb', dbCat: 'magic_chess_gogo_id', fzrCat: 'magic_chess_gogo_id' },
    'magic-chess-my': { name: 'Magic Chess Go Go (MY)', sub: 'Malaysia Server', img: '/MCGG.png', packages: [], inputType: 'mlbb', dbCat: 'magic_chess_gogo_my', fzrCat: 'magic_chess_gogo_my' },
    'magic-chess-ru': { name: 'Magic Chess Go Go (RU)', sub: 'Russia Server', img: '/MCGG.png', packages: [], inputType: 'mlbb', dbCat: 'magic_chess_gogo_ru', fzrCat: 'magic_chess_gogo_ru' },

    // PUBG Mobile
    'pubg-uc': { name: 'PUBG UC', sub: 'Global', img: '/pubg.png', packages: [], inputType: 'pubg', dbCat: 'pubg_mobile_reserve', fzrCat: 'pubg_mobile_auto' },
    'uc-pack': { name: 'UC Pack', sub: 'Global', img: '/Pubgucpack.png', packages: [], inputType: 'pubg', dbCat: 'pubg_mobile_auto', fzrCat: 'pubg_mobile_auto' },
    'heartopia': { name: 'Heartopia', sub: 'Game Topup', img: '/heartopia.png', packages: [], inputType: 'heartopia', dbCat: 'heartopia', fzrCat: 'heartopia' },

    // EAFC Mobile (All Servers)
    'eafc-id': { name: 'EAFC Mobile (ID)', sub: 'ID Server', img: '/eafc.jpg', packages: [], inputType: 'eafc', dbCat: 'eafc_mobile_id', fzrCat: 'eafc_mobile_id' },
    'eafc-my': { name: 'EAFC Mobile (MY)', sub: 'MY Server', img: '/eafc.jpg', packages: [], inputType: 'eafc', dbCat: 'eafc_mobile_my', fzrCat: 'eafc_mobile_my' },
    'eafc-sg': { name: 'EAFC Mobile (SG)', sub: 'SG Server', img: '/eafc.jpg', packages: [], inputType: 'eafc', dbCat: 'eafc_mobile_sg', fzrCat: 'eafc_mobile_sg' },
    'eafc-kh': { name: 'EAFC Mobile (KH)', sub: 'KH Server', img: '/eafc.jpg', packages: [], inputType: 'eafc', dbCat: 'eafc_mobile_kh', fzrCat: 'eafc_mobile_kh' },

    // Genshin & CapCut
    'genshin-auto': { name: 'Genshin Impact', sub: 'Auto Via Login', img: '/genshin.jpg', packages: [], inputType: 'genshin_login', dbCat: 'genshin_impact_login', fzrCat: 'genshin_impact_login' },
    'genshin-global': { name: 'Genshin Impact (Global)', sub: 'Global', img: '/genshin.jpg', packages: [], inputType: 'genshin_global', dbCat: 'genshin_impact_global', fzrCat: 'genshin_impact_global' },
    'capcut': { name: 'CapCut', sub: 'Pro Subscription', img: '/capcut.jpg', packages: [], inputType: 'capcut', dbCat: 'capcut', fzrCat: 'capcut' },

    // Gift Cards
    'discord': { name: 'Discord', sub: 'Global', img: '/discord.jpg', packages: [], inputType: 'email', dbCat: 'discord_global', fzrCat: 'discord_global', isGiftCard: true },
    'appstore': { name: 'App Store & iTunes', sub: 'US Region', img: '/appstore.jpg', packages: [], inputType: 'email', dbCat: 'app_store_itunes_us', fzrCat: 'app_store_itunes_us', isGiftCard: true },
    'netflix-us': { name: 'Netflix', sub: 'US Region', img: '/netflix-us.jpg', packages: [], inputType: 'email', dbCat: 'netflix_us', fzrCat: 'netflix_us', isGiftCard: true },
    'roblox-global': { name: 'Roblox (Global)', sub: 'Global', img: '/roblox-global.jpg', packages: [], inputType: 'email', dbCat: 'roblox_global', fzrCat: 'roblox_global', isGiftCard: true },
    'roblox-id': { name: 'Roblox (ID)', sub: 'ID Region', img: '/roblox.jpg', packages: [], inputType: 'email', dbCat: 'roblox_id', fzrCat: 'roblox_id', isGiftCard: true },
    'robux-us': { name: 'Roblox Robux (US)', sub: 'US Region', img: '/roblox.jpg', packages: [], inputType: 'email', dbCat: 'roblox_robux_us', fzrCat: 'roblox_robux_us', isGiftCard: true },
    'minecraft': { name: 'Minecraft', sub: 'Minecoins', img: '/minecraft.jpg', packages: [], inputType: 'email', dbCat: 'minecraft_minecoins', fzrCat: 'minecraft_minecoins', isGiftCard: true },

    // Others & Manual
    'telegram': { name: 'Telegram Premium', sub: 'Social App', img: '/telegram.png', packages: telegramPackages, inputType: 'username', dbCat: 'telegram', fzrCat: 'telegram' },
    'smile-coin': { name: 'Smile coin', sub: 'Instant Voucher Code', img: '/smile_coin.png', packages: smileCoinPackages, inputType: 'username', dbCat: 'smileCoin' },
    'aniimo': { name: 'Aniimo', sub: 'Global', img: '/Aniimo.jpg', packages: aniimoPackages, inputType: 'pubg', dbCat: 'aniimo', fzrCat: 'aniimo' },
    'spotify': { name: 'Spotify Premium', sub: 'Music Subscription', img: '/Spotify.jpg', packages: spotifyPackages, inputType: 'email', dbCat: 'spotify' },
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

  const manualSlugs = ['spotify', 'aniimo'];
  const isManualOnlyGame =
    manualSlugs.includes(id) ||
    manualSlugs.includes(String(game?.dbCat || '').toLowerCase());

  const checkerGameSlug = useMemo(() => {
    if (!game) return null;
    const cat = String(game.dbCat || '').toLowerCase();
    if (cat.includes('magic_chess') || id.includes('magic-chess') || id === 'mcgg') return 'mcgg';
    if (game.inputType === 'mlbb') return 'mlbb';
    if (game.inputType === 'pubg' && cat.includes('pubg')) return 'pubg';
    if (game.inputType === 'genshin_global') return 'genshin';
    return null;
  }, [game, id]);

  // Keep default server value valid for Genshin Global vs Heartopia
  useEffect(() => {
    if (game?.inputType === 'genshin_global') {
      setServerField('asia');
    } else if (game?.inputType === 'heartopia') {
      setServerField('Global');
    }
  }, [game?.inputType]);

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
      const fetchSmilePrices = async () => {
        setIsLoadingPrices(true);
        try {
          const { data, error } = await supabase
            .from('game_prices')
            .select('*')
            .ilike('category', 'smileCoin');

          if (!error && data && data.length > 0) {
            const validRows = data
              .map((row: any) => ({
                ...row,
                jcProductId: extractOfferId(row),
              }))
              .filter((row: any) => /^\d+$/.test(row.jcProductId))
              .sort((a: any, b: any) => Number(a.price) - Number(b.price));

            if (validRows.length > 0) {
              setDisplayPackages(validRows);
              setIsLoadingPrices(false);
              return;
            }
          }
          setDisplayPackages(game.packages || []);
        } catch {
          setDisplayPackages(game.packages || []);
        } finally {
          setIsLoadingPrices(false);
        }
      };

      fetchSmilePrices();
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
          setDisplayPackages(liveJson.packages.sort((a: any, b: any) => Number(a.price) - Number(b.price)));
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

  // Unified server-side ID Auto-Check (MLBB, MCGG, PUBG, Genshin Global)
  useEffect(() => {
    if (!checkerGameSlug) {
      setIsCheckingId(false);
      setIdCheckResult({ status: 'idle', name: '', region: '', flag: '' });
      setBypassIdCheck(false);
      return;
    }

    setIdCheckResult({ status: 'idle', name: '', region: '', flag: '' });
    setBypassIdCheck(false);

    const needsZone = checkerGameSlug === 'mlbb' || checkerGameSlug === 'mcgg';
    const ready = Boolean(userId.trim()) && (!needsZone || Boolean(zoneId.trim()));

    if (ready) {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
      setIsCheckingId(true);
      checkTimeoutRef.current = setTimeout(async () => {
        try {
          const qs = new URLSearchParams({ game: checkerGameSlug, id: userId.trim() });
          if (needsZone) qs.set('zone', zoneId.trim());
          if (checkerGameSlug === 'genshin') {
            const gMap: Record<string, string> = {
              asia: 'os_asia',
              america: 'os_usa',
              europe: 'os_euro',
              tw_hk_mo: 'os_cht',
            };
            qs.set('server', gMap[serverField] || 'os_asia');
          }

          const response = await fetch(`/api/check-game?${qs.toString()}`, { cache: 'no-store' });
          const data = await response.json();

          if (!response.ok || !data?.ok || !data?.nickname) {
            setIdCheckResult({
              status: 'error',
              name: '',
              region: '',
              flag: '',
              apiUnavailable: Boolean(data?.apiUnavailable || response.status >= 500),
            });
          } else {
            setIdCheckResult({
              status: 'success',
              name: data.nickname,
              region: data.region || 'GLOBAL',
              flag: data.flag || '🌐',
            });
          }
        } catch {
          setIdCheckResult({
            status: 'error',
            name: '',
            region: '',
            flag: '',
            apiUnavailable: true,
          });
        } finally {
          setIsCheckingId(false);
        }
      }, 850);
    } else {
      setIsCheckingId(false);
    }

    return () => {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
    };
  }, [userId, zoneId, serverField, checkerGameSlug, idRetryCount]);

  // Package Filter Tabs & Sorting
  const availablePkgTabs = useMemo(() => {
    const counts = { instant: 0, double: 0, bundle: 0, pass: 0 };
    displayPackages.forEach((p) => {
      counts[classifyPackageGroup(p)] += 1;
    });
    const tabs: { id: 'all' | 'instant' | 'double' | 'bundle' | 'pass'; label: string }[] = [
      { id: 'all', label: 'Top Up Instant' },
    ];
    if (counts.double > 0) tabs.push({ id: 'double', label: 'Double Diamond' });
    if (counts.bundle > 0) tabs.push({ id: 'bundle', label: 'Bundles' });
    if (counts.pass > 0) tabs.push({ id: 'pass', label: 'Pass' });
    return tabs;
  }, [displayPackages]);

  const filteredPackages = useMemo(() => {
    const list =
      pkgTab === 'all'
        ? [...displayPackages]
        : displayPackages.filter((p) => classifyPackageGroup(p) === pkgTab);
    if (sortOrder === 'low') list.sort((a, b) => Number(a.price) - Number(b.price));
    if (sortOrder === 'high') list.sort((a, b) => Number(b.price) - Number(a.price));
    return list;
  }, [displayPackages, pkgTab, sortOrder]);

  // Direct Payment Methods (KPay, Wave, UAB, AYA + MMQR)
  const directPaymentMethods = [
    { id: 'kpay', name: 'KBZ Pay', feeLabel: 'Free admin', img: '/kpay.png' },
    { id: 'wave', name: 'Wave Pay', feeLabel: 'Free admin', img: '/wave.png' },
    { id: 'uabpay', name: 'UAB Pay', feeLabel: 'Free admin', img: '/uabpay.png' },
    { id: 'ayapay', name: 'AYA Pay', feeLabel: 'Free admin', img: '/ayapay.png' },
    { id: 'mmqr', name: 'MMQR', feeLabel: getMmqrFeeLabel(), img: '/mmqr-logo.png' },
  ];

  const getPaymentMethodDisplayName = (methodId: string) => {
    if (!methodId) return 'Not selected';
    if (methodId === 'mmqr') return 'MMQR (KPay, Wave, UAB Pay, AYA Pay, MAB Pay အကုန်ရ)';
    if (methodId === 'wallet') return 'Wallet ထဲကငွေနဲ့ ဝယ်မည်';
    return directPaymentMethods.find((p) => p.id === methodId)?.name || methodId;
  };

  const subtotalPrice = selectedPkg ? Math.floor(Number(selectedPkg.price) || 0) : 0;
  const serviceFee = paymentMethod === 'mmqr' ? calculateMmqrFee(subtotalPrice) : 0;
  const totalPaymentPrice = subtotalPrice + serviceFee;

  const glassCard =
    'bg-[#2C246E]/80 border border-[#C3A9E0]/30 rounded-3xl shadow-[0_12px_28px_rgba(14,10,48,0.45)] transform-gpu';
  const glassSubCard =
    'bg-[#241C61]/85 border border-[#C3A9E0]/25 rounded-2xl shadow-[0_8px_20px_rgba(14,10,48,0.35)] transform-gpu';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#4D3B94]/90 via-[#352C7A]/90 to-[#2C5B7C]/90 border border-[#C3A9E0]/45 rounded-3xl shadow-[0_14px_32px_rgba(24,18,82,0.5)] transform-gpu';
  const glassInput =
    'w-full bg-[#191252]/85 border border-[#C3A9E0]/30 rounded-xl px-3.5 md:px-4 py-2.5 md:py-3 text-white placeholder-[#C3A9E0]/50 text-xs md:text-sm font-semibold focus:outline-none focus:border-[#4C9AB2] transition-colors duration-150';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#4C9AB2] via-[#5A47B5] to-[#C3A9E0] hover:opacity-95 text-white border border-[#C3A9E0]/55 shadow-[0_8px_24px_rgba(76,154,178,0.38)]';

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

  const isAccountValid = (() => {
    if (id === 'smile-coin') return true;
    if (game.inputType === 'mlbb') {
      return Boolean(userId.trim() && zoneId.trim() && (idCheckResult.status === 'success' || bypassIdCheck));
    }
    if (game.inputType === 'heartopia') return Boolean(userId.trim() && serverField);
    if (game.inputType === 'genshin_global') return Boolean(userId.trim() && serverField);
    if (game.inputType === 'genshin_login') return Boolean(email.trim() && password && userId.trim());
    return Boolean(userId.trim());
  })();

  const isFormValid = (() => {
    if (!selectedPkg || !paymentMethod) return false;
    if (id === 'smile-coin') return paymentMethod === 'wallet' || paymentMethod === 'mmqr';
    return isAccountValid;
  })();

  const getTargetAccountText = () => {
    const cleanUid = userId.trim();
    const cleanZone = zoneId.trim();
    if (id === 'smile-coin') return cleanUid || userEmail || 'Instant Code Delivery';
    if (!cleanUid && !email.trim()) return 'Not filled';
    if (isTelegramGame) {
      const cleaned = cleanUid.replace(/^@+/, '');
      return cleaned ? `@${cleaned}` : 'Not filled';
    }
    if (game.inputType === 'mlbb') {
      return idCheckResult.name
        ? `${idCheckResult.name}\n${cleanUid} (${cleanZone})`
        : cleanZone
          ? `${cleanUid} (${cleanZone})`
          : cleanUid;
    }
    if (game.inputType === 'pubg') {
      return idCheckResult.name ? `${idCheckResult.name}\nID: ${cleanUid}` : cleanUid;
    }
    if (game.inputType === 'heartopia') return `UID: ${cleanUid} (${serverField})`;
    if (game.inputType === 'genshin_login') return `UID: ${cleanUid} (${email.trim()})`;
    if (game.inputType === 'genshin_global') {
      return idCheckResult.name
        ? `${idCheckResult.name}\nUID: ${cleanUid} (${serverField})`
        : `UID: ${cleanUid} (${serverField})`;
    }
    return cleanZone ? `${cleanUid} (${cleanZone})` : cleanUid;
  };

  // Start Direct MMQR Checkout
  const startDirectMmqrCheckout = async () => {
    if (!selectedPkg || !game) return;
    const cleanUid = userId.trim();
    const cleanZone = zoneId.trim();

    if (isTelegramGame) {
      const cleanTg = cleanUid.replace(/^@+/, '');
      if (!/^[a-zA-Z0-9_]{5,32}$/.test(cleanTg)) {
        alert('Telegram Username မှန်ကန်စွာ ထည့်ပါ (ဥပမာ - @username)');
        return;
      }
    }

    setMmqrError('');
    setMmqrFulfilling(false);
    fulfillWaitRef.current = 0;
    setMmqrGenerating(true);
    try {
      const isSmileCoin = id === 'smile-coin';
      const effectivePlayerId = isSmileCoin
        ? cleanUid || userEmail || 'SmileCoin-MMQR'
        : cleanUid;
      const savedPlayerId = isTelegramGame
        ? `@${cleanUid.replace(/^@+/, '')}`
        : effectivePlayerId;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const res = await fetch('/api/myanmyanpay/create', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          txType: 'direct_order',
          clientToken: activeDirectMmqr?.clientToken,
          order: {
            game_name: game.name,
            category_id: isSmileCoin ? 'smileonecode' : game.fzrCat || game.dbCat,
            offer_id: isSmileCoin
              ? String(selectedPkg.jcProductId || extractOfferId(selectedPkg))
              : extractOfferId(selectedPkg),
            item_name: selectedPkg.name,
            item_price: subtotalPrice,
            player_id: effectivePlayerId,
            saved_player_id: savedPlayerId,
            zone_id: cleanZone || '',
            extra: game.inputType === 'genshin_login' ? `${email.trim()}|${password}` : serverField,
            target_account: getTargetAccountText().replace(/\n/g, ' '),
            is_gift_card: isGiftCardGame,
            is_telegram: isTelegramGame,
            is_manual_only: isManualOnlyGame,
            is_smile_coin: isSmileCoin,
            jc_product: isSmileCoin ? 'smileonecode' : undefined,
            qty: 1,
            user_email: userEmail || null,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok || !data?.payment) {
        alert(data?.error || 'MMQR ထုတ်ရာတွင် အမှားဖြစ်နေပါသည်။');
        return;
      }

      const enriched = {
        ...data.payment,
        summaryTitle: `${game.name} — ${selectedPkg.name}`,
      };
      setActiveDirectMmqr(enriched);
      saveDirectMmqrCache(enriched);
    } catch (err: any) {
      alert(err?.message || 'Network error generating MMQR');
    } finally {
      setMmqrGenerating(false);
    }
  };

  const handleCancelDirectMmqr = async () => {
    if (!activeDirectMmqr) return;
    setMmqrCancelling(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      await fetch('/api/myanmyanpay/cancel', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          orderId: activeDirectMmqr.orderId,
          clientToken: activeDirectMmqr.clientToken,
        }),
      });
      fulfillWaitRef.current = 0;
      setMmqrFulfilling(false);
      setActiveDirectMmqr(null);
      saveDirectMmqrCache(null);
    } catch {
      setMmqrError('Cancel failed, please retry.');
    } finally {
      setMmqrCancelling(false);
    }
  };

  const openPaymentModal = () => {
    if (!isFormValid) return;
    if (paymentMethod === 'mmqr') {
      startDirectMmqrCheckout();
      return;
    }
    setShowPaymentModal(true);
  };

  const confirmOrder = async () => {
    setIsUploading(true);
    setAutoTopupNote('');
    setIssuedCodes([]);

    const cleanUid = userId.trim();
    const cleanZone = zoneId.trim();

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
      `💰 <b>Amount :</b> ${Number(selectedPkg.price).toLocaleString()} MMK\n` +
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
      `📦 <b>Package :</b> ${escapeHtml(selectedPkg.name)} (<code>${escapeHtml(extractOfferId(selectedPkg))}</code>)\n` +
      `👤 <b>Account :</b> <code>${escapeHtml(opts.account)}</code>\n` +
      `💰 <b>Amount :</b> ${Number(selectedPkg.price).toLocaleString()} MMK\n` +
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
      const targetAcc = getTargetAccountText().replace(/\n/g, ' ');

      // ==================== 1. SMILE COIN AUTO CODE ====================
      if (id === 'smile-coin') {
        if (paymentMethod !== 'wallet') {
          alert('Smile Coin Auto-Code ဝယ်ယူရန် MMQR သို့မဟုတ် Wallet ကို ရွေးချယ်ပေးပါ။');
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
            accountInfo: cleanUid || userEmail,
            product: 'smileonecode',
            productid: selectedPkg.jcProductId || extractOfferId(selectedPkg),
            itemName: selectedPkg.name,
            sellPriceMmk: selectedPkg.price,
            qty: 1,
          }),
        });

        const { rawText, json: autoData } = await safeParseResponse(autoRes);

        if (autoRes.status === 202 || autoData?.pending) {
          setAutoTopupNote(
            `⏳ Order Processing ဖြစ်နေပါသည် (ID: #${autoData?.orderId || 'N/A'}) — Supplier ဘက်မှ Code ထုတ်ပေးနေဆဲဖြစ်၍ ခဏအကြာ Order History တွင် ပြန်ကြည့်ပေးပါ။`
          );
          setShowPaymentModal(false);
          setOrderSuccess(true);
          setIsUploading(false);
          return;
        }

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
        if (typeof autoData.newBalance === 'number') {
          setWalletBalance(autoData.newBalance);
        }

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
        const cleanTg = cleanUid.replace(/^@+/, '');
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
        setWalletBalance(newBalance);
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
      const savedPlayerId = isTelegramGame ? `@${cleanUid.replace(/^@+/, '')}` : cleanUid;

      const { data: insertData, error: insertError } = await supabase
        .from('orders')
        .insert([
          {
            game_name: game.name,
            player_id: savedPlayerId,
            zone_id: cleanZone || null,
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
          setWalletBalance(originalWalletBalance);
        }
        throw insertError;
      }

      const newOrderId = insertData && insertData[0] ? insertData[0].id : null;

      // ==================== 5. AUTOMATIC WALLET API FULFILLMENT ====================
      const shouldRunAutoApi = paymentMethod === 'wallet' && !isManualOnlyGame;

      if (shouldRunAutoApi) {
        const endpoint = isTelegramGame ? '/api/telegram/auto' : '/api/order';
        const fzrCategory = game.fzrCat || game.dbCat;
        const fzrOffer = extractOfferId(selectedPkg);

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
                player_id: cleanUid,
              }
            : {
                order_id: newOrderId,
                kind: 'topup',
                category_id: fzrCategory,
                offer_id: fzrOffer,
                player_id: cleanUid,
                zone_id: cleanZone || '',
                extra: game.inputType === 'genshin_login' ? `${email.trim()}|${password}` : serverField,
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
          if (refunded) setWalletBalance(originalWalletBalance);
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
        `💰 <b>ဈေးနှုန်း :</b> ${Number(selectedPkg.price).toLocaleString()} MMK\n` +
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
          account: getTargetAccountText().replace(/\n/g, ' '),
          refunded: false,
        })
      );
      alert('Error processing order: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const stepItems = [
    { label: 'Choose Amount', done: Boolean(selectedPkg), icon: '🛍️', color: 'from-violet-500 to-fuchsia-500' },
    { label: 'Account Data', done: isAccountValid, icon: '👤', color: 'from-pink-500 to-rose-500' },
    { label: 'Choose Payment Method', done: Boolean(paymentMethod), icon: '💳', color: 'from-sky-500 to-indigo-500' },
    { label: 'Confirm Order', done: isFormValid, icon: '✓', color: 'from-amber-400 to-orange-500' },
  ];

  // Reusable Verification Status Banner for MLBB / MCGG / PUBG / Genshin
  const renderIdCheckBanner = (requireConfirmationOnError: boolean) => {
    if (!checkerGameSlug) return null;

    if (isCheckingId) {
      return (
        <div className="text-[#8ee3fc] text-xs font-bold py-1 flex items-center gap-2">
          <span className="inline-block w-3 h-3 rounded-full border-2 border-[#8ee3fc] border-t-transparent animate-spin" />
          <span>Checking Account...</span>
        </div>
      );
    }

    if (idCheckResult.status === 'idle') return null;

    if (idCheckResult.status === 'success') {
      return (
        <div className="w-full px-4 py-2.5 rounded-xl border text-xs font-bold flex flex-wrap items-center justify-between gap-2 bg-emerald-500/15 border-emerald-400/40 text-emerald-200">
          <span>
            ✓ Account found — Nickname: <strong className="text-white">{idCheckResult.name}</strong> {idCheckResult.flag}
          </span>
          <div className="flex items-center gap-2">
            {idCheckResult.region && (
              <span className="text-[10px] uppercase opacity-85">{idCheckResult.region}</span>
            )}
            {checkerGameSlug === 'mlbb' && (
              <Link
                href="/check-region"
                className="text-[10px] font-black text-[#8ee3fc] hover:text-white underline underline-offset-2"
              >
                2x / Bundle စစ်ရန် →
              </Link>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="w-full px-4 py-3 rounded-xl border text-xs font-bold space-y-2.5 bg-amber-500/15 border-amber-400/45 text-amber-100">
        <div className="flex items-center justify-between gap-2">
          <span>
            {idCheckResult.apiUnavailable
              ? '⚠️ ID စစ်သည့် Server ခေတ္တ Busy ဖြစ်နေပါသည်'
              : '⚠️ Account ရှာမတွေ့ပါ — ID နှင့် Server ပြန်စစ်ပေးပါ'}
          </span>
          <button
            type="button"
            onClick={() => setIdRetryCount((c) => c + 1)}
            className="px-2.5 py-1 rounded-lg bg-[#191252]/80 border border-amber-300/40 text-[10px] font-black text-amber-200 hover:text-white shrink-0"
          >
            🔄 ပြန်စစ်မည်
          </button>
        </div>

        {requireConfirmationOnError && (
          <label className="flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-white pt-1.5 border-t border-amber-300/20">
            <input
              type="checkbox"
              checked={bypassIdCheck}
              onChange={(e) => setBypassIdCheck(e.target.checked)}
              className="w-4 h-4 accent-[#4C9AB2] rounded shrink-0"
            />
            <span>ID နှင့် Server မှန်ကန်ကြောင်း သေချာပါသည် (ဆက်လက်ဝယ်ယူမည်)</span>
          </label>
        )}
      </div>
    );
  };

  return (
    <main className="min-h-screen pb-28 relative bg-[#191252] text-white font-sans overflow-x-hidden selection:bg-[#C3A9E0]/40">
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-2">
          {/* BREADCRUMB */}
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#C3A9E0]/75 mb-3">
            <Link href="/" className="hover:text-white transition-colors">🏠</Link>
            <span>›</span>
            <Link href="/all-games" className="hover:text-white transition-colors">All Games</Link>
            <span>›</span>
            <span className="text-white font-bold truncate">{game.name}</span>
          </div>

          {/* ==================== HERO GAME BANNER ==================== */}
          <div className={`relative w-full p-5 md:p-7 overflow-hidden flex flex-col md:flex-row items-center md:items-start mb-6 ${glassIridescentCard}`}>
            <div className="absolute right-[-10px] md:right-8 top-1/2 -translate-y-1/2 w-28 h-28 md:w-[200px] md:h-[200px] opacity-20 md:opacity-75 pointer-events-none flex items-center justify-center">
              <img
                src="/painggyi-logo-clear.png"
                alt="Paing Gyi Logo"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-6 w-full md:w-[72%]">
              <div className="w-20 h-20 md:w-24 md:h-24 flex-shrink-0 rounded-2xl overflow-hidden border border-[#C3A9E0]/45 bg-[#281E76] flex items-center justify-center shadow-lg">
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
                      target.className = 'w-14 h-14 object-contain opacity-80';
                    }
                  }}
                />
              </div>

              <div className="text-center md:text-left flex flex-col justify-center">
                <h1 className="text-xl md:text-2xl font-black tracking-tight leading-tight text-white">
                  {game.name}
                </h1>
                <p className="text-xs md:text-sm text-[#8ee3fc] font-semibold mt-0.5">{game.sub}</p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 md:gap-3.5 text-[10px] md:text-xs font-bold text-[#F5F0DC]/85 mt-2.5">
                  <span className="flex items-center gap-1 whitespace-nowrap"><span className="text-amber-300">★</span> Verified Service</span>
                  <span className="text-[#C3A9E0]/35">•</span>
                  <span className="flex items-center gap-1 whitespace-nowrap">
                    <span className="text-[#8ee3fc]">👥</span>
                    {orderCount > 0 ? `${orderCount}+ players` : 'Active players'}
                  </span>
                  <span className="text-[#C3A9E0]/35">•</span>
                  <span className="flex items-center gap-1 whitespace-nowrap"><span className="text-emerald-300">⚡</span> Instant process</span>
                </div>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-3.5">
                  <span className="px-3 py-1 bg-[#191252]/75 border border-[#C3A9E0]/35 text-[#F5F0DC] text-[10px] font-bold rounded-full">
                    CS 24/7
                  </span>
                  <span className="px-3 py-1 bg-[#191252]/75 border border-[#C3A9E0]/35 text-[#F5F0DC] text-[10px] font-bold rounded-full">
                    ⚡ Instant Process
                  </span>
                  <span className="px-3 py-1 bg-[#191252]/75 border border-[#C3A9E0]/35 text-[#F5F0DC] text-[10px] font-bold rounded-full">
                    🛡️ 100% Safe
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== 4-STEP HORIZONTAL PROGRESS BAR ==================== */}
          <div className="relative mb-7 px-2">
            <div className="hidden sm:block absolute left-10 right-10 top-5 h-[2px] bg-[#C3A9E0]/20" />
            <div className="grid grid-cols-4 gap-2 relative z-10">
              {stepItems.map((st, idx) => (
                <div key={idx} className="flex flex-col items-center text-center gap-1.5">
                  <div
                    className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-sm font-black border transition-all ${
                      st.done
                        ? `bg-gradient-to-br ${st.color} border-white/60 text-white shadow-[0_0_16px_rgba(195,169,224,0.5)]`
                        : 'bg-[#241C61]/90 border-[#C3A9E0]/35 text-[#C3A9E0]/80'
                    }`}
                  >
                    {st.icon}
                  </div>
                  <span className={`text-[10px] md:text-xs font-bold leading-tight ${st.done ? 'text-white' : 'text-[#C3A9E0]/65'}`}>
                    {st.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {mmqrError && (
            <div className="mb-5 rounded-2xl bg-rose-500/20 border border-rose-400/45 px-4 py-3 text-xs font-bold text-rose-200">
              {mmqrError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-7">
              {/* ==================== SECTION 1: CHOOSE AMOUNT ==================== */}
              <section>
                <h2 className="text-base md:text-lg font-black text-white mb-3">Choose Amount</h2>

                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex flex-wrap gap-2">
                    {availablePkgTabs.map((tab) => {
                      const active = pkgTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPkgTab(tab.id)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                            active
                              ? primaryGlassBtn
                              : 'bg-[#241C61]/80 border border-[#C3A9E0]/25 text-[#C3A9E0] hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[#C3A9E0]/70">Filter:</span>
                    <select
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as 'default' | 'low' | 'high')}
                      className="bg-[#191252]/85 border border-[#C3A9E0]/30 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-[#4C9AB2]"
                    >
                      <option value="default" className="bg-[#191252]">Default</option>
                      <option value="low" className="bg-[#191252]">Price: Low to High</option>
                      <option value="high" className="bg-[#191252]">Price: High to Low</option>
                    </select>
                  </div>
                </div>

                {isLoadingPrices ? (
                  <div className={`text-center text-[#C3A9E0] py-10 font-medium animate-pulse text-sm ${glassSubCard}`}>
                    Loading packages...
                  </div>
                ) : filteredPackages.length === 0 ? (
                  <div className={`text-center text-[#C3A9E0]/60 py-10 text-sm ${glassSubCard}`}>No items available yet.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {filteredPackages.map((pkg: any) => {
                      const isSelected = selectedPkg?.id === pkg.id;
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => setSelectedPkg(pkg)}
                          className={`group p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-all duration-150 transform-gpu ${
                            isSelected
                              ? 'bg-gradient-to-r from-[#413C8F]/95 via-[#4D3B94]/95 to-[#2C5B7C]/90 border-2 border-[#C3A9E0] shadow-[0_8px_22px_rgba(195,169,224,0.25)] -translate-y-0.5'
                              : 'bg-[#241C61]/85 border border-[#C3A9E0]/25 hover:border-[#C3A9E0]/55 hover:bg-[#2E2575]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-[#191252]/90 border border-[#C3A9E0]/30 overflow-hidden shrink-0 flex items-center justify-center">
                              <img
                                src={game.img}
                                alt=""
                                className="w-full h-full object-cover"
                                onError={(e) => { e.currentTarget.src = '/painggyi-logo-clear.png'; }}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs md:text-sm font-black text-white truncate">{pkg.name}</div>
                              <div className="text-[10px] text-[#C3A9E0]/75 truncate">
                                {pkg.bonus || (isGiftCardGame ? 'Instant Auto Code' : 'Auto Top-up')}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-black whitespace-nowrap ${
                              isSelected
                                ? 'bg-white text-[#191252]'
                                : 'bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] text-[#191252]'
                            }`}
                          >
                            {Number(pkg.price).toLocaleString()} MMK
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* ==================== SECTION 2: ACCOUNT DATA ==================== */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base md:text-lg font-black text-white">Account Data</h2>
                  {(userId || zoneId || email) && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserId('');
                        setZoneId('');
                        setEmail('');
                        setPassword('');
                        setBypassIdCheck(false);
                        setIdCheckResult({ status: 'idle', name: '', region: '', flag: '' });
                      }}
                      className="text-xs font-bold text-[#C3A9E0]/75 hover:text-white transition-colors"
                    >
                      ✕ Clear
                    </button>
                  )}
                </div>

                <div className={`p-4 md:p-5 space-y-4 ${glassCard}`}>
                  {game.inputType === 'mlbb' && (
                    <div className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">
                            Game ID <span className="text-rose-400">*</span>
                          </label>
                          <input type="text" placeholder="Enter User ID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">
                            Server ID <span className="text-rose-400">*</span>
                          </label>
                          <input type="text" placeholder="Enter Zone ID" className={glassInput} value={zoneId} onChange={(e) => setZoneId(e.target.value)} />
                        </div>
                      </div>

                      {renderIdCheckBanner(true)}
                    </div>
                  )}

                  {(game.inputType === 'pubg' || game.inputType === 'eafc' || game.inputType === 'dynamic_game') && (
                    <div className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Player ID / Account ID <span className="text-rose-400">*</span></label>
                          <input type="text" placeholder="Enter Player ID / Account" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Server / Zone (Optional)</label>
                          <input type="text" placeholder="Optional" className={glassInput} value={zoneId} onChange={(e) => setZoneId(e.target.value)} />
                        </div>
                      </div>

                      {checkerGameSlug === 'pubg' && renderIdCheckBanner(false)}
                    </div>
                  )}

                  {game.inputType === 'capcut' && (
                    <div>
                      <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">CapCut User ID <span className="text-rose-400">*</span></label>
                      <input type="text" placeholder="Enter User ID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                    </div>
                  )}

                  {game.inputType === 'genshin_global' && (
                    <div className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Genshin UID <span className="text-rose-400">*</span></label>
                          <input type="text" placeholder="Enter Genshin UID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Server <span className="text-rose-400">*</span></label>
                          <select className={glassInput} value={serverField} onChange={(e) => setServerField(e.target.value)}>
                            <option value="asia" className="bg-[#191252] text-white">Asia</option>
                            <option value="america" className="bg-[#191252] text-white">America</option>
                            <option value="europe" className="bg-[#191252] text-white">Europe</option>
                            <option value="tw_hk_mo" className="bg-[#191252] text-white">TW, HK, MO</option>
                          </select>
                        </div>
                      </div>

                      {renderIdCheckBanner(false)}
                    </div>
                  )}

                  {game.inputType === 'genshin_login' && (
                    <div className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">HoYoverse Email <span className="text-rose-400">*</span></label>
                          <input type="email" placeholder="Email Address" className={glassInput} value={email} onChange={(e) => setEmail(e.target.value)} />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Password <span className="text-rose-400">*</span></label>
                          <input type="password" placeholder="Password" className={glassInput} value={password} onChange={(e) => setPassword(e.target.value)} />
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Genshin UID <span className="text-rose-400">*</span></label>
                        <input type="text" placeholder="Enter Genshin UID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                      </div>
                    </div>
                  )}

                  {(game.inputType === 'username' || game.inputType === 'email') && (
                    <div>
                      <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">
                        {id === 'smile-coin'
                          ? 'Note / Smile Account (Optional)'
                          : isTelegramGame
                            ? 'Telegram Username (@username)'
                            : isGiftCardGame
                              ? 'Email Address (For Receipt / Backup)'
                              : 'Account ID / Email'}{' '}
                        {id !== 'smile-coin' && <span className="text-rose-400">*</span>}
                      </label>
                      <input
                        type="text"
                        placeholder={
                          id === 'smile-coin'
                            ? 'ဝယ်ယူပြီးသည်နှင့် Voucher Code တန်းပေါ်လာပါမည် (Optional)'
                            : isTelegramGame
                              ? 'Enter Telegram Username (e.g. @painggyi)'
                              : isGiftCardGame
                                ? 'MMQR သို့မဟုတ် Wallet ဖြင့်ဝယ်ပါက Code တန်းပေါ်လာပါမည်'
                                : 'Enter Player ID, Username, or Email'
                        }
                        className={glassInput}
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                      />
                    </div>
                  )}

                  {game.inputType === 'heartopia' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">User ID <span className="text-rose-400">*</span></label>
                        <input type="text" placeholder="Enter User ID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-[#C3A9E0] mb-1.5 block uppercase tracking-wider">Server <span className="text-rose-400">*</span></label>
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

              {/* ==================== SECTION 3: CHOOSE PAYMENT METHOD (DIRECT vs WALLET) ==================== */}
              <section>
                <h2 className="text-base md:text-lg font-black text-white mb-3.5">Choose Payment Method</h2>

                {/* 2 Split Pill Tabs */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentTab('direct');
                      if (id === 'smile-coin') {
                        setPaymentMethod('mmqr');
                      } else if (paymentMethod === 'wallet') {
                        setPaymentMethod('');
                      }
                    }}
                    className={`py-3 px-4 rounded-full text-xs md:text-sm font-black transition-all ${
                      paymentTab === 'direct'
                        ? primaryGlassBtn
                        : 'bg-[#241C61]/85 border border-[#C3A9E0]/25 text-[#C3A9E0] hover:text-white'
                    }`}
                  >
                    {id === 'smile-coin' ? 'Direct MMQR (Auto)' : 'Direct Payment'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentTab('wallet');
                      setPaymentMethod('wallet');
                    }}
                    className={`py-3 px-4 rounded-full text-xs md:text-sm font-black transition-all ${
                      paymentTab === 'wallet'
                        ? primaryGlassBtn
                        : 'bg-[#241C61]/85 border border-[#C3A9E0]/25 text-[#C3A9E0] hover:text-white'
                    }`}
                  >
                    Wallet ထဲကငွေနဲ့ ဝယ်မည်
                  </button>
                </div>

                {/* Direct Payment Methods Grid (4 cols + MMQR row 2; Smile Coin -> MMQR only) */}
                {paymentTab === 'direct' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(id === 'smile-coin'
                      ? directPaymentMethods.filter((pm) => pm.id === 'mmqr')
                      : directPaymentMethods
                    ).map((pm) => {
                      const isSelected = paymentMethod === pm.id;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPaymentMethod(pm.id)}
                          className={`p-4 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all duration-150 transform-gpu ${
                            isSelected
                              ? 'bg-gradient-to-br from-[#4C9AB2]/55 via-[#413C8F]/90 to-[#C3A9E0]/45 border-2 border-[#C3A9E0] shadow-lg -translate-y-0.5'
                              : 'bg-[#241C61]/85 border border-[#C3A9E0]/20 hover:border-[#C3A9E0]/55 hover:bg-[#2E2575]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center overflow-hidden shadow">
                            <img
                              src={pm.img}
                              alt={pm.name}
                              className="w-full h-full object-contain"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                e.currentTarget.parentElement!.innerHTML = `<span class="text-[#191252] font-black text-[10px]">${pm.name}</span>`;
                              }}
                            />
                          </div>
                          <span className={`text-[11px] font-bold ${isSelected ? 'text-white' : 'text-[#C3A9E0]'}`}>
                            {pm.name}
                          </span>
                          <span className={`text-[10px] font-semibold ${pm.id === 'mmqr' ? 'text-[#F5F0DC]' : 'text-[#C3A9E0]/75'}`}>
                            {pm.feeLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  /* Wallet Tab Card */
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('wallet')}
                        className={`p-4 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all duration-150 ${
                          paymentMethod === 'wallet'
                            ? 'bg-gradient-to-br from-[#4C9AB2]/55 via-[#413C8F]/90 to-[#C3A9E0]/45 border-2 border-[#C3A9E0] shadow-lg -translate-y-0.5'
                            : 'bg-[#241C61]/85 border border-[#C3A9E0]/20 hover:border-[#C3A9E0]/55'
                        }`}
                      >
                        <div className="w-11 h-11 flex items-center justify-center">
                          <img
                            src="/wallet-clean.png"
                            alt="Wallet"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              e.currentTarget.src = '/painggyi-logo-clear.png';
                            }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-white">Paing Gyi Wallet</span>
                        <span className="text-[10px] font-semibold text-emerald-300">Free admin</span>
                      </button>
                    </div>

                    <div className={`p-4 flex flex-wrap items-center justify-between gap-3 ${glassSubCard}`}>
                      <div>
                        {userEmail ? (
                          <>
                            <p className="text-xs font-black text-[#F5F0DC]">
                              Wallet Balance: {walletBalance !== null ? walletBalance.toLocaleString() : '...'} MMK
                            </p>
                            <p className="text-[11px] text-[#C3A9E0]/75">{userEmail}</p>
                          </>
                        ) : (
                          <p className="text-xs font-bold text-amber-200">
                            Wallet ဖြင့်ဝယ်ရန် အကောင့်အရင် Login ဝင်ပေးပါ။
                          </p>
                        )}
                      </div>
                      {!userEmail ? (
                        <Link href="/login" className={`px-4 py-2 rounded-full text-xs font-black ${primaryGlassBtn}`}>
                          Login
                        </Link>
                      ) : (
                        <Link href="/wallet" className="px-4 py-2 rounded-full text-xs font-black bg-[#191252]/85 border border-[#C3A9E0]/35 text-[#8ee3fc] hover:text-white">
                          + Top Up Wallet
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* ==================== RIGHT COLUMN: ORDER SUMMARY ==================== */}
            <div className="lg:col-span-1">
              <div className={`sticky top-24 p-5 md:p-6 ${glassIridescentCard}`}>
                <h3 className="text-[#C3A9E0] text-[10px] md:text-xs font-black uppercase tracking-widest mb-4 border-b border-[#C3A9E0]/25 pb-3">
                  ORDER SUMMARY
                </h3>

                <div className="flex items-center gap-3 mb-5">
                  <img
                    src={game.img}
                    alt={game.name}
                    className="w-11 h-11 rounded-xl object-cover border border-[#C3A9E0]/45"
                    onError={(e) => { e.currentTarget.src = '/painggyi-logo-clear.png'; }}
                  />
                  <div className="min-w-0">
                    <h4 className="text-white font-black text-xs md:text-sm truncate">{game.name}</h4>
                    <p className="text-[#8ee3fc] text-[11px] font-bold mt-0.5 truncate">
                      {selectedPkg ? selectedPkg.name : 'No amount selected'}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 mb-5 text-xs">
                  <div>
                    <p className="text-[#C3A9E0]/65 text-[10px] uppercase tracking-wider mb-1">TARGET ACCOUNT</p>
                    <p className="text-white font-bold whitespace-pre-line break-words">
                      {getTargetAccountText()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#C3A9E0]/65 text-[10px] uppercase tracking-wider mb-1">PAYMENT METHOD</p>
                    <p className="text-white font-bold">
                      {getPaymentMethodDisplayName(paymentMethod)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#C3A9E0]/25 pt-4 mb-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#C3A9E0]/80">Subtotal</span>
                    <span className="text-white font-bold">{subtotalPrice.toLocaleString()} MMK</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#C3A9E0]/80">Service Fee</span>
                    <span className="text-white font-bold">{serviceFee.toLocaleString()} MMK</span>
                  </div>
                </div>

                <div className="flex justify-between items-center border-t border-[#C3A9E0]/25 pt-4 mb-5">
                  <span className="text-white font-bold text-sm">Total Payment</span>
                  <span className="text-[#F5F0DC] font-black text-lg md:text-xl">
                    {totalPaymentPrice.toLocaleString()} MMK
                  </span>
                </div>

                <button
                  type="button"
                  onClick={openPaymentModal}
                  disabled={!isFormValid || mmqrGenerating}
                  className={`w-full py-3.5 rounded-full font-black text-xs md:text-sm tracking-wide transition-all ${
                    isFormValid && !mmqrGenerating
                      ? primaryGlassBtn
                      : 'bg-[#191252]/75 border border-[#C3A9E0]/20 text-[#C3A9E0]/45 cursor-not-allowed'
                  }`}
                >
                  {mmqrGenerating
                    ? 'Generating MMQR...'
                    : !selectedPkg
                      ? 'Select an amount'
                      : !isFormValid
                        ? 'Complete data first'
                        : 'Pay Now'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-50">
        <BottomNav />
      </div>

      {/* ==================== DIRECT MMQR PAYMENT MODAL ==================== */}
      {activeDirectMmqr && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-[#191252]/90 px-4 backdrop-blur-sm overflow-y-auto py-6">
          <div className="w-full max-w-lg">
            {mmqrFulfilling && (
              <div className="mb-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 px-4 py-3 text-center text-xs font-black text-emerald-200 animate-pulse">
                ⚡ MMQR ငွေလက်ခံရရှိပြီးပါပြီ! Voucher Code ထုတ်ပေးနေပါသည် ခဏစောင့်ပါ...
              </div>
            )}
            <MyanMyanPayQRCard
              payment={activeDirectMmqr}
              title={activeDirectMmqr.summaryTitle || `${game.name} (MMQR)`}
              subtitle="Open your bank or wallet app, scan this QR, and pay the exact amount. Your order is delivered automatically."
              cancelling={mmqrCancelling}
              onCancel={handleCancelDirectMmqr}
              onExpired={() => {
                fulfillWaitRef.current = 0;
                setMmqrFulfilling(false);
                setActiveDirectMmqr(null);
                saveDirectMmqrCache(null);
                setMmqrError('MMQR code expired (15 mins). Please click Pay Now to create a new QR.');
              }}
            />
          </div>
        </div>
      )}

      {/* ==================== MANUAL / WALLET PAYMENT MODAL ==================== */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#191252]/85 px-4 backdrop-blur-sm">
          <div className="bg-gradient-to-br from-[#281E76] via-[#3A3482] to-[#191252] p-5 md:p-7 rounded-3xl border border-[#C3A9E0]/45 w-full max-w-md shadow-2xl relative text-white overflow-hidden">
            <button
              type="button"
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
                  <span className="text-[#F5F0DC] font-black text-lg md:text-xl">{subtotalPrice.toLocaleString()} MMK</span>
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
                  <span className="text-[#F5F0DC] font-black text-lg md:text-xl">{subtotalPrice.toLocaleString()} MMK</span>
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
              type="button"
              onClick={confirmOrder}
              disabled={isUploading || (paymentMethod !== 'wallet' && !slipFile)}
              className={`w-full py-3.5 md:py-4 rounded-full font-black text-xs md:text-sm uppercase tracking-wider transition-opacity duration-150 relative z-10 ${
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
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#191252]/85 px-4 backdrop-blur-sm">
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
                  type="button"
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
              type="button"
              onClick={() => (window.location.href = '/')}
              className={`relative z-10 inline-block font-black py-3 px-8 rounded-full w-full text-xs md:text-sm ${primaryGlassBtn}`}
            >
              Return Home
            </button>
          </div>
        </div>
      )}
    </main>
  );
}