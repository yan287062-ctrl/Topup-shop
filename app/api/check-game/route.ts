import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type OfferStatus = 'available' | 'used' | 'unknown';

interface OfferItemResult {
  key: string;
  label: string;
  sublabel?: string;
  status: OfferStatus;
  detail?: string;
}

const REGIONS: { code: string; name: string; flag: string; aliases: string[] }[] = [
  { code: 'MM', name: 'Myanmar', flag: '🇲🇲', aliases: ['myanmar', 'burma'] },
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩', aliases: ['indonesia'] },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾', aliases: ['malaysia'] },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬', aliases: ['singapore'] },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭', aliases: ['philippines'] },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭', aliases: ['thailand'] },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳', aliases: ['vietnam', 'viet nam'] },
  { code: 'KH', name: 'Cambodia', flag: '🇰🇭', aliases: ['cambodia'] },
  { code: 'LA', name: 'Laos', flag: '🇱🇦', aliases: ['laos', 'lao'] },
  { code: 'BN', name: 'Brunei', flag: '🇧🇳', aliases: ['brunei'] },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷', aliases: ['brazil'] },
  { code: 'RU', name: 'Russia', flag: '🇷🇺', aliases: ['russia', 'russian'] },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷', aliases: ['turkey', 'turkiye', 'türkiye'] },
  { code: 'US', name: 'United States', flag: '🇺🇸', aliases: ['united states', 'usa'] },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', aliases: ['japan'] },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷', aliases: ['korea'] },
  { code: 'IN', name: 'India', flag: '🇮🇳', aliases: ['india'] },
  { code: 'BD', name: 'Bangladesh', flag: '🇧🇩', aliases: ['bangladesh'] },
  { code: 'NP', name: 'Nepal', flag: '🇳🇵', aliases: ['nepal'] },
  { code: 'PK', name: 'Pakistan', flag: '🇵🇰', aliases: ['pakistan'] },
  { code: 'TW', name: 'Taiwan', flag: '🇹🇼', aliases: ['taiwan'] },
  { code: 'HK', name: 'Hong Kong', flag: '🇭🇰', aliases: ['hong kong'] },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', aliases: ['australia'] },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', aliases: ['united kingdom', 'uk'] },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', aliases: ['canada'] },
];

async function fetchJsonWithTimeout(
  url: string,
  options: {
    method?: 'GET' | 'POST';
    headers?: Record<string, string>;
    body?: string;
    timeoutMs?: number;
  } = {}
): Promise<{ ok: boolean; status: number; data: any }> {
  const { method = 'GET', headers = {}, body, timeoutMs = 8000 } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json, text/plain, */*',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        ...headers,
      },
      body,
      cache: 'no-store',
      signal: controller.signal,
    });
    const text = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

function getRegionInfo(rawValue?: string) {
  const cleaned = String(rawValue || '').trim();
  if (!cleaned) return { code: 'GLOBAL', name: 'Global', flag: '🌐' };

  const upper = cleaned.toUpperCase();
  const lower = cleaned.toLowerCase();

  const byCode = REGIONS.find((r) => r.code === upper);
  if (byCode) return { code: byCode.code, name: byCode.name, flag: byCode.flag };

  const byAlias = REGIONS.find((r) => r.aliases.some((a) => lower.includes(a)));
  if (byAlias) return { code: byAlias.code, name: byAlias.name, flag: byAlias.flag };

  return { code: upper.slice(0, 12), name: cleaned, flag: '🌐' };
}

function flattenMobapayGoods(shopInfo: any): { shelfGoods: any[]; allGoods: any[] } {
  const shelfGoods: any[] = [];
  const listGoods: any[] = [];

  if (shopInfo && typeof shopInfo === 'object') {
    if (Array.isArray(shopInfo.shelf_location)) {
      for (const shelf of shopInfo.shelf_location) {
        const shelfTitle = String(shelf?.title || shelf?.name || '');
        const list = Array.isArray(shelf?.goods)
          ? shelf.goods
          : Array.isArray(shelf?.good_list)
            ? shelf.good_list
            : [];
        for (const g of list) {
          shelfGoods.push({ ...g, __shelfTitle: shelfTitle });
        }
      }
    }
    if (Array.isArray(shopInfo.good_list)) {
      listGoods.push(...shopInfo.good_list);
    }
  }

  return { shelfGoods, allGoods: [...shelfGoods, ...listGoods] };
}

function resolveGoodStatus(good: any): { status: OfferStatus; detail?: string } {
  if (!good) return { status: 'unknown' };

  const gl = good.goods_limit || good.limit_info || null;
  if (gl && typeof gl === 'object') {
    if (gl.reached_limit === true || gl.is_reached === true || gl.app_limit_is_over === true) {
      return { status: 'used' };
    }
    if (typeof gl.limit_num === 'number' && typeof gl.bought_num === 'number' && gl.limit_num > 0) {
      if (gl.bought_num >= gl.limit_num) {
        return { status: 'used', detail: `${gl.bought_num}/${gl.limit_num}` };
      }
      return { status: 'available', detail: `${gl.limit_num - gl.bought_num} left` };
    }
    if (gl.reached_limit === false) {
      return { status: 'available' };
    }
  }

  if (good.reached_limit === true || good.is_limit === true || good.buy_status === 0) {
    return { status: 'used' };
  }

  return { status: 'available' };
}

function parseMobapayOffers(shopInfo: any): {
  doubleDiamonds: OfferItemResult[];
  bundles: OfferItemResult[];
} {
  const { shelfGoods, allGoods } = flattenMobapayGoods(shopInfo);

  const labelText = (g: any) => {
    if (typeof g?.label === 'string') return g.label;
    if (g?.label && typeof g.label === 'object') {
      return `${g.label.title || ''} ${g.label.caption || ''}`;
    }
    return '';
  };

  const textOf = (g: any) =>
    `${g?.title || ''} ${g?.name || ''} ${labelText(g)} ${g?.__shelfTitle || ''}`
      .toLowerCase()
      .replace(/\s+/g, ' ');

  const findDoubleTier = (baseAmount: number): OfferItemResult => {
    const exactPlus = new RegExp(`^\\s*${baseAmount}\\s*\\+\\s*${baseAmount}\\b`);
    const anyPlus = new RegExp(`\\b${baseAmount}\\s*\\+\\s*${baseAmount}\\b`);

    // Prioritize "Double Diamonds on First Recharge" shelf first
    const matched =
      shelfGoods.find((g) => exactPlus.test(String(g?.title || ''))) ||
      allGoods.find((g) => anyPlus.test(String(g?.title || ''))) ||
      allGoods.find((g) => anyPlus.test(textOf(g)));

    const res = resolveGoodStatus(matched);
    return {
      key: `double_${baseAmount}`,
      label: `${baseAmount} + ${baseAmount} 💎`,
      sublabel: 'First Recharge 2x',
      status: res.status,
      detail: res.detail,
    };
  };

  const findBundle = (
    key: string,
    label: string,
    sublabel: string,
    matcher: (txt: string) => boolean
  ): { item: OfferItemResult; found: boolean } => {
    const matched = allGoods.find((g) => matcher(textOf(g)));
    const res = resolveGoodStatus(matched);
    return {
      found: Boolean(matched),
      item: { key, label, sublabel, status: res.status, detail: res.detail },
    };
  };

  const doubleDiamonds: OfferItemResult[] = [50, 150, 250, 500].map(findDoubleTier);

  const weeklyElite = findBundle(
    'weekly_elite',
    'Weekly Elite Bundle',
    '1x / Week Limit',
    (txt) => txt.includes('weekly') && txt.includes('elite')
  );
  const monthlyEpic = findBundle(
    'monthly_epic',
    'Monthly Epic Bundle',
    '1x / Month Limit',
    (txt) => txt.includes('monthly') && txt.includes('epic')
  );
  const weeklyPass = findBundle(
    'weekly_pass',
    'Weekly Diamond Pass',
    'Stackable Pass',
    (txt) => txt.includes('weekly') && (txt.includes('diamond') || txt.includes('pass')) && !txt.includes('elite')
  );
  const twilightPass = findBundle(
    'twilight_pass',
    'Twilight Pass',
    '1x / Account Limit',
    (txt) => txt.includes('twilight')
  );

  const bundles: OfferItemResult[] = [
    weeklyElite.item,
    monthlyEpic.item,
    weeklyPass.item,
    ...(twilightPass.found ? [twilightPass.item] : []),
  ];

  return { doubleDiamonds, bundles };
}

async function queryMobapayMlbb(userId: string, zoneId: string) {
  const countries = [
    process.env.MOBAPAY_COUNTRY?.trim().toUpperCase() || 'PH',
    'ID',
    'BR',
  ].filter((c, i, arr) => Boolean(c) && arr.indexOf(c) === i);

  let fallbackUser: { status: number; data: any } | null = null;

  for (const country of countries) {
    const url = `https://api.mobapay.com/api/app_shop?app_id=100000&game_user_key=${encodeURIComponent(userId)}&game_server_key=${encodeURIComponent(zoneId)}&country=${encodeURIComponent(country)}&language=en&network=&net=&coupon_id=&shop_id=`;
    const r = await fetchJsonWithTimeout(url, {
      headers: {
        Origin: 'https://www.mobapay.com',
        Referer: 'https://www.mobapay.com/',
      },
      timeoutMs: 8000,
    });

    const d = r.data?.data;
    if (r.data?.code === 0 && d?.user_info?.code === 0) {
      const { allGoods } = flattenMobapayGoods(d?.shop_info);
      if (allGoods.length > 0) {
        return { ok: true, status: r.status, data: d, hasGoods: true };
      }
      if (!fallbackUser) {
        fallbackUser = { status: r.status, data: d };
      }
    }
  }

  if (fallbackUser) {
    return { ok: true, status: fallbackUser.status, data: fallbackUser.data, hasGoods: false };
  }
  return { ok: false, status: 0, data: null, hasGoods: false };
}

async function checkMlbb(userId: string, zoneId: string) {
  const isanUrl = `https://api.isan.eu.org/nickname/ml?id=${encodeURIComponent(userId)}&zone=${encodeURIComponent(zoneId)}`;

  const [isanRes, mobaRes] = await Promise.all([
    fetchJsonWithTimeout(isanUrl, { timeoutMs: 7500 }),
    queryMobapayMlbb(userId, zoneId),
  ]);

  const isanName =
    isanRes.data?.success !== false &&
    isanRes.data?.name &&
    String(isanRes.data.name).toLowerCase() !== 'user not found' &&
    !isanRes.data?.error
      ? String(isanRes.data.name)
      : '';

  const isanCountry = String(isanRes.data?.country || isanRes.data?.region || '').trim();

  const mobaName =
    mobaRes.ok && mobaRes.data?.user_info?.user_name
      ? String(mobaRes.data.user_info.user_name)
      : '';

  const nickname = isanName || mobaName;
  if (!nickname) {
    const bothUpstreamFailed =
      (isanRes.status === 0 || isanRes.status >= 500 || isanRes.status === 429) &&
      (mobaRes.status === 0 || mobaRes.status >= 500 || mobaRes.status === 429);

    return NextResponse.json(
      {
        ok: false,
        apiUnavailable: bothUpstreamFailed,
        error: bothUpstreamFailed
          ? 'ID စစ်ဆေးသည့် Server ခေတ္တ Busy ဖြစ်နေပါသည် — ID မှန်ကန်ကြောင်း သေချာလျှင် ဆက်လက်ဝယ်ယူနိုင်ပါသည်။'
          : 'Account မတွေ့ပါ — User ID နှင့် Server (Zone ID) ကို ပြန်စစ်ပေးပါ။',
      },
      { status: bothUpstreamFailed ? 503 : 404 }
    );
  }

  const regionInfo = getRegionInfo(isanCountry);
  const offers = mobaRes.hasGoods ? parseMobapayOffers(mobaRes.data?.shop_info) : null;

  return NextResponse.json({
    ok: true,
    game: 'mlbb',
    nickname,
    userId,
    zoneId,
    region: regionInfo.code,
    regionName: regionInfo.name,
    flag: regionInfo.flag,
    bundleSource: mobaRes.hasGoods ? 'live' : 'unavailable',
    doubleDiamonds: offers?.doubleDiamonds || [
      { key: 'double_50', label: '50 + 50 💎', sublabel: 'First Recharge 2x', status: 'unknown' },
      { key: 'double_150', label: '150 + 150 💎', sublabel: 'First Recharge 2x', status: 'unknown' },
      { key: 'double_250', label: '250 + 250 💎', sublabel: 'First Recharge 2x', status: 'unknown' },
      { key: 'double_500', label: '500 + 500 💎', sublabel: 'First Recharge 2x', status: 'unknown' },
    ],
    bundles: offers?.bundles || [
      { key: 'weekly_elite', label: 'Weekly Elite Bundle', sublabel: '1x / Week Limit', status: 'unknown' },
      { key: 'monthly_epic', label: 'Monthly Epic Bundle', sublabel: '1x / Month Limit', status: 'unknown' },
      { key: 'weekly_pass', label: 'Weekly Diamond Pass', sublabel: 'Stackable Pass', status: 'unknown' },
    ],
  });
}

async function checkIsanGame(game: string, userId: string, zoneId: string, server: string) {
  const urls: string[] = [];

  if (game === 'mcgg') {
    urls.push(
      `https://api.isan.eu.org/nickname/mcgg?id=${encodeURIComponent(userId)}&zone=${encodeURIComponent(zoneId)}`,
      `https://api.isan.eu.org/nickname/mcgg?id=${encodeURIComponent(userId)}&server=${encodeURIComponent(zoneId)}`
    );
  } else if (game === 'ff') {
    urls.push(`https://api.isan.eu.org/nickname/ff?id=${encodeURIComponent(userId)}`);
  } else if (game === 'genshin') {
    urls.push(`https://api.isan.eu.org/nickname/gi?id=${encodeURIComponent(userId)}`);
  } else if (game === 'hsr') {
    urls.push(`https://api.isan.eu.org/nickname/hsr?id=${encodeURIComponent(userId)}`);
  } else if (game === 'pubg' || game === 'hok') {
    return NextResponse.json(
      {
        ok: false,
        apiUnavailable: true,
        error: `${game.toUpperCase()} Free Checker API ယာယီပိတ်ထားပါသည် — Checkout တွင် ID မှန်ကန်စွာထည့်၍ တိုက်ရိုက်ဝယ်ယူနိုင်ပါသည်။`,
      },
      { status: 503 }
    );
  } else {
    return NextResponse.json({ ok: false, error: 'Unsupported game type' }, { status: 400 });
  }

  let anyNetworkFail = true;
  for (const url of urls) {
    const res = await fetchJsonWithTimeout(url, { timeoutMs: 8000 });
    if (res.status > 0 && res.status < 500 && res.status !== 429) {
      anyNetworkFail = false;
    }
    const d = res.data;
    const rawName = d?.name || d?.nickname || d?.username;
    if (
      res.ok &&
      d?.success !== false &&
      rawName &&
      String(rawName).toLowerCase() !== 'user not found' &&
      !d?.error
    ) {
      const regRaw = d?.country || d?.region || '';
      const regionInfo = regRaw ? getRegionInfo(regRaw) : { code: server || '', name: server || 'Verified Server', flag: '🌐' };
      return NextResponse.json({
        ok: true,
        game,
        nickname: String(rawName),
        userId,
        zoneId: zoneId || server || '',
        region: regionInfo.code,
        regionName: regionInfo.name,
        flag: regionInfo.flag,
      });
    }
  }

  return NextResponse.json(
    {
      ok: false,
      apiUnavailable: anyNetworkFail,
      error: anyNetworkFail
        ? 'Checker Server ခေတ္တ Busy ဖြစ်နေပါသည် — ခဏအကြာ ပြန်စမ်းကြည့်ပါ။'
        : 'Account မတွေ့ပါ — Game ID / Server ကို ပြန်စစ်ပေးပါ။',
    },
    { status: anyNetworkFail ? 503 : 404 }
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const game = (searchParams.get('game') || 'mlbb').trim().toLowerCase();
  const userId = (searchParams.get('id') || '').trim();
  const zoneId = (searchParams.get('zone') || '').trim();
  const server = (searchParams.get('server') || '').trim();

  if (!userId) {
    return NextResponse.json({ ok: false, error: 'Game ID ထည့်ပေးပါ။' }, { status: 400 });
  }
  if ((game === 'mlbb' || game === 'mcgg') && !zoneId) {
    return NextResponse.json({ ok: false, error: 'Server / Zone ID ထည့်ပေးပါ။' }, { status: 400 });
  }

  if (game === 'mlbb') {
    return checkMlbb(userId, zoneId);
  }

  return checkIsanGame(game, userId, zoneId, server);
}