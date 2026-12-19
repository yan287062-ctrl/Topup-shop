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

const REGION_FLAGS: Record<string, { name: string; flag: string }> = {
  MM: { name: 'Myanmar', flag: '🇲🇲' },
  ID: { name: 'Indonesia', flag: '🇮🇩' },
  MY: { name: 'Malaysia', flag: '🇲🇾' },
  SG: { name: 'Singapore', flag: '🇸🇬' },
  PH: { name: 'Philippines', flag: '🇵🇭' },
  TH: { name: 'Thailand', flag: '🇹🇭' },
  VN: { name: 'Vietnam', flag: '🇻🇳' },
  KH: { name: 'Cambodia', flag: '🇰🇭' },
  LA: { name: 'Laos', flag: '🇱🇦' },
  BR: { name: 'Brazil', flag: '🇧🇷' },
  RU: { name: 'Russia', flag: '🇷🇺' },
  TR: { name: 'Turkey', flag: '🇹🇷' },
  US: { name: 'United States', flag: '🇺🇸' },
  JP: { name: 'Japan', flag: '🇯🇵' },
  KR: { name: 'South Korea', flag: '🇰🇷' },
  IN: { name: 'India', flag: '🇮🇳' },
  BD: { name: 'Bangladesh', flag: '🇧🇩' },
  NP: { name: 'Nepal', flag: '🇳🇵' },
  GLOBAL: { name: 'Global', flag: '🌐' },
};

async function fetchJsonWithTimeout(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 8000
): Promise<{ ok: boolean; status: number; data: any }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json, text/plain, */*',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        ...headers,
      },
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

function getRegionInfo(codeRaw?: string) {
  const code = String(codeRaw || '').trim().toUpperCase();
  if (!code) return { code: '', name: '', flag: '🌐' };
  const found = REGION_FLAGS[code];
  return {
    code,
    name: found ? found.name : code,
    flag: found ? found.flag : '🌐',
  };
}

function flattenMobapayGoods(shopInfo: any): any[] {
  const items: any[] = [];
  if (!shopInfo || typeof shopInfo !== 'object') return items;

  if (Array.isArray(shopInfo.good_list)) {
    items.push(...shopInfo.good_list);
  }
  if (Array.isArray(shopInfo.shelf_location)) {
    for (const shelf of shopInfo.shelf_location) {
      const shelfTitle = String(shelf?.title || shelf?.name || '');
      const list = Array.isArray(shelf?.goods)
        ? shelf.goods
        : Array.isArray(shelf?.good_list)
          ? shelf.good_list
          : [];
      for (const g of list) {
        items.push({ ...g, __shelfTitle: shelfTitle });
      }
    }
  }
  return items;
}

function resolveGoodStatus(good: any): { status: OfferStatus; detail?: string } {
  if (!good) return { status: 'unknown' };

  const gl = good.goods_limit || good.limit_info || null;
  if (gl && typeof gl === 'object') {
    if (gl.reached_limit === true || gl.is_reached === true) {
      return { status: 'used', detail: 'Already purchased' };
    }
    if (typeof gl.remain_num === 'number' && gl.remain_num <= 0) {
      return { status: 'used', detail: '0 remaining' };
    }
    if (typeof gl.limit_num === 'number' && typeof gl.bought_num === 'number' && gl.limit_num > 0) {
      if (gl.bought_num >= gl.limit_num) {
        return { status: 'used', detail: `${gl.bought_num}/${gl.limit_num} bought` };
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
  if (typeof good.remain_times === 'number') {
    return good.remain_times > 0
      ? { status: 'available', detail: `${good.remain_times} left` }
      : { status: 'used' };
  }

  return { status: 'available' };
}

function parseMobapayOffers(goods: any[]): {
  doubleDiamonds: OfferItemResult[];
  bundles: OfferItemResult[];
} {
  const textOf = (g: any) =>
    `${g?.title || ''} ${g?.name || ''} ${g?.label || ''} ${g?.sku || ''} ${g?.__shelfTitle || ''}`
      .toLowerCase()
      .replace(/\s+/g, ' ');

  const findDoubleTier = (baseAmount: number): OfferItemResult => {
    const plusPattern = new RegExp(`\\b${baseAmount}\\s*\\+\\s*${baseAmount}\\b`);
    const numPattern = new RegExp(`\\b${baseAmount}\\b`);

    let matched = goods.find((g) => {
      const txt = textOf(g);
      if (plusPattern.test(txt)) return true;
      const isDoubleHint =
        txt.includes('first') ||
        txt.includes('double') ||
        txt.includes('2x') ||
        g?.label?.toLowerCase?.().includes('2x') ||
        g?.goods_limit?.reached_limit !== undefined;
      const bonusMatch = Number(g?.bonus_num || g?.extra_num || 0) === baseAmount;
      return numPattern.test(txt) && (isDoubleHint || bonusMatch) && !txt.includes('pass') && !txt.includes('bundle');
    });

    if (!matched) {
      matched = goods.find((g) => {
        const title = String(g?.title || '').toLowerCase();
        return numPattern.test(title) && Boolean(g?.goods_limit) && !title.includes('pass') && !title.includes('bundle');
      });
    }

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
  ): OfferItemResult => {
    const matched = goods.find((g) => matcher(textOf(g)));
    const res = resolveGoodStatus(matched);
    return { key, label, sublabel, status: res.status, detail: res.detail };
  };

  const doubleDiamonds: OfferItemResult[] = [50, 150, 250, 500].map(findDoubleTier);

  const bundles: OfferItemResult[] = [
    findBundle(
      'weekly_elite',
      'Weekly Elite Bundle',
      '1x / Week Limit',
      (txt) => txt.includes('weekly') && txt.includes('elite')
    ),
    findBundle(
      'monthly_epic',
      'Monthly Epic Bundle',
      '1x / Month Limit',
      (txt) => txt.includes('monthly') && txt.includes('epic')
    ),
    findBundle(
      'twilight_pass',
      'Twilight Pass',
      '1x / Account Limit',
      (txt) => txt.includes('twilight')
    ),
    findBundle(
      'weekly_pass',
      'Weekly Diamond Pass',
      'Stackable Limit',
      (txt) => txt.includes('weekly') && (txt.includes('diamond') || txt.includes('pass')) && !txt.includes('elite')
    ),
  ];

  return { doubleDiamonds, bundles };
}

async function checkMlbb(userId: string, zoneId: string) {
  const mobaCountry = process.env.MOBAPAY_COUNTRY?.trim() || 'MY';
  const isanUrl = `https://api.isan.eu.org/nickname/ml?id=${encodeURIComponent(userId)}&zone=${encodeURIComponent(zoneId)}`;
  const mobaUrl = `https://api.mobapay.com/api/app_shop?app_id=100000&game_user_key=${encodeURIComponent(userId)}&game_server_key=${encodeURIComponent(zoneId)}&country=${encodeURIComponent(mobaCountry)}&language=en&network=&net=&coupon_id=&shop_id=1001`;

  const [isanRes, mobaRes] = await Promise.all([
    fetchJsonWithTimeout(isanUrl, {}, 7500),
    fetchJsonWithTimeout(
      mobaUrl,
      {
        Origin: 'https://www.mobapay.com',
        Referer: 'https://www.mobapay.com/',
      },
      8500
    ),
  ]);

  const isanName =
    isanRes.data?.name &&
    String(isanRes.data.name).toLowerCase() !== 'user not found' &&
    !isanRes.data?.error
      ? String(isanRes.data.name)
      : '';
  const isanRegion = isanRes.data?.region ? String(isanRes.data.region) : '';

  const mobaData = mobaRes.data?.data;
  const mobaUserOk = mobaRes.data?.code === 0 && mobaData?.user_info?.code === 0;
  const mobaName = mobaUserOk && mobaData?.user_info?.user_name ? String(mobaData.user_info.user_name) : '';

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

  const regionInfo = getRegionInfo(isanRegion || mobaData?.user_info?.country || 'GLOBAL');
  const goods = mobaUserOk ? flattenMobapayGoods(mobaData?.shop_info) : [];
  const bundleAvailable = goods.length > 0;
  const offers = bundleAvailable ? parseMobapayOffers(goods) : null;

  return NextResponse.json({
    ok: true,
    game: 'mlbb',
    nickname,
    userId,
    zoneId,
    region: regionInfo.code,
    regionName: regionInfo.name,
    flag: regionInfo.flag,
    bundleSource: bundleAvailable ? 'live' : 'unavailable',
    doubleDiamonds: offers?.doubleDiamonds || [
      { key: 'double_50', label: '50 + 50 💎', sublabel: 'First Recharge 2x', status: 'unknown' },
      { key: 'double_150', label: '150 + 150 💎', sublabel: 'First Recharge 2x', status: 'unknown' },
      { key: 'double_250', label: '250 + 250 💎', sublabel: 'First Recharge 2x', status: 'unknown' },
      { key: 'double_500', label: '500 + 500 💎', sublabel: 'First Recharge 2x', status: 'unknown' },
    ],
    bundles: offers?.bundles || [
      { key: 'weekly_elite', label: 'Weekly Elite Bundle', sublabel: '1x / Week Limit', status: 'unknown' },
      { key: 'monthly_epic', label: 'Monthly Epic Bundle', sublabel: '1x / Month Limit', status: 'unknown' },
      { key: 'twilight_pass', label: 'Twilight Pass', sublabel: '1x / Account Limit', status: 'unknown' },
      { key: 'weekly_pass', label: 'Weekly Diamond Pass', sublabel: 'Stackable Limit', status: 'unknown' },
    ],
  });
}

async function checkGenericGame(game: string, userId: string, zoneId: string, server: string) {
  const candidateUrls: string[] = [];

  if (game === 'mcgg') {
    candidateUrls.push(
      `https://api.isan.eu.org/nickname/mcgg?id=${encodeURIComponent(userId)}&zone=${encodeURIComponent(zoneId)}`,
      `https://api.isan.eu.org/nickname/magicchess?id=${encodeURIComponent(userId)}&zone=${encodeURIComponent(zoneId)}`,
      `https://api.isan.eu.org/nickname/ml?id=${encodeURIComponent(userId)}&zone=${encodeURIComponent(zoneId)}`
    );
  } else if (game === 'pubg') {
    candidateUrls.push(
      `https://api.isan.eu.org/nickname/pubgm?id=${encodeURIComponent(userId)}`,
      `https://api.isan.eu.org/nickname/pubg?id=${encodeURIComponent(userId)}`
    );
  } else if (game === 'hok') {
    candidateUrls.push(
      `https://api.isan.eu.org/nickname/hok?id=${encodeURIComponent(userId)}`
    );
  } else if (game === 'ff') {
    candidateUrls.push(
      `https://api.isan.eu.org/nickname/ff?id=${encodeURIComponent(userId)}`
    );
  } else if (game === 'genshin') {
    const srv = server || 'os_asia';
    candidateUrls.push(
      `https://api.isan.eu.org/nickname/gi?id=${encodeURIComponent(userId)}&server=${encodeURIComponent(srv)}`
    );
  } else if (game === 'hsr') {
    const srv = server || 'prod_official_asia';
    candidateUrls.push(
      `https://api.isan.eu.org/nickname/hsr?id=${encodeURIComponent(userId)}&server=${encodeURIComponent(srv)}`
    );
  } else {
    return NextResponse.json({ ok: false, error: 'Unsupported game type' }, { status: 400 });
  }

  let anyNetworkFail = true;
  for (const url of candidateUrls) {
    const res = await fetchJsonWithTimeout(url, {}, 7500);
    if (res.status > 0 && res.status < 500 && res.status !== 429) {
      anyNetworkFail = false;
    }
    const d = res.data;
    const rawName = d?.name || d?.nickname || d?.username || d?.data?.name || d?.data?.roleName;
    if (
      res.ok &&
      rawName &&
      String(rawName).toLowerCase() !== 'user not found' &&
      !d?.error
    ) {
      const regCode = d?.region || d?.country || d?.register_country || '';
      const regionInfo = getRegionInfo(regCode);
      return NextResponse.json({
        ok: true,
        game,
        nickname: String(rawName),
        userId,
        zoneId: zoneId || server || '',
        region: regionInfo.code || server || '',
        regionName: regionInfo.name || server || 'Verified Server',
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

  return checkGenericGame(game, userId, zoneId, server);
}