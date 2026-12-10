import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const FAZER_API_KEY = process.env.FAZERCARDS_API_KEY || 'fc_b81b5a48bd470b2a29e6de1b';
const FZR_BASE = 'https://api.fzr.cards';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://admin.painggyishop.cyou/api/supabase';
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxlamZoc3V3YWptemlrbXVkbWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc3NjA4NzUsImV4cCI6MjEwMzMzNjg3NX0.x3EVXbqCmrq0yiGlKI6GrWadKWU9TuXKs5F3w8uJNQA';
const supabase = createClient(supabaseUrl, supabaseKey);

const GIFT_CARD_CATEGORIES = new Set([
  'discord_global',
  'discord_us',
  'app_store_itunes_us',
  'netflix_us',
  'roblox_global',
  'roblox_id',
  'roblox_robux_us',
  'minecraft_minecoins',
]);

function getHeaders() {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': 'Mozilla/5.0 (compatible; PaingGyiShop/1.0)',
    'X-API-Key': FAZER_API_KEY,
    Authorization: `Bearer ${FAZER_API_KEY}`,
  };
}

function normalizeCategoryId(raw: string): string {
  const clean = String(raw || '').trim();
  const lower = clean.toLowerCase();
  if (lower === 'pubg_mobile' || lower === 'pubg_mobile_manual') {
    return 'pubg_mobile_auto';
  }
  return clean;
}

function extractGiftCardCodes(data: any): string[] {
  const orderObj = data?.order || data?.data || data || {};
  const rawList =
    (Array.isArray(orderObj?.cards) && orderObj.cards) ||
    (Array.isArray(data?.cards) && data.cards) ||
    (Array.isArray(orderObj?.codes) && orderObj.codes) ||
    (Array.isArray(data?.codes) && data.codes) ||
    (Array.isArray(orderObj?.items) && orderObj.items) ||
    [];

  const codes: string[] = [];

  for (const item of rawList) {
    if (typeof item === 'string' && item.trim()) {
      codes.push(item.trim());
    } else if (item && typeof item === 'object') {
      const mainVal =
        item.code ||
        item.pin ||
        item.link ||
        item.url ||
        item.activation_link ||
        item.redeem_code ||
        item.voucher ||
        item.card_code ||
        item.key ||
        item.value;
      const serial = item.serial || item.serial_number || item.card_number;

      if (mainVal && serial && String(serial) !== String(mainVal)) {
        codes.push(`${String(mainVal).trim()} (Serial: ${String(serial).trim()})`);
      } else if (mainVal) {
        codes.push(String(mainVal).trim());
      } else if (serial) {
        codes.push(String(serial).trim());
      }
    }
  }

  if (codes.length === 0) {
    const single =
      orderObj?.code ||
      orderObj?.pin ||
      orderObj?.link ||
      orderObj?.url ||
      data?.code ||
      data?.pin;
    if (typeof single === 'string' && single.trim()) {
      codes.push(single.trim());
    }
  }

  return codes;
}

async function resolveFzrFieldKeys(categoryId: string, offerId: string): Promise<string[]> {
  try {
    const res = await fetch(
      `${FZR_BASE}/api/v2/topups/offers?category_id=${encodeURIComponent(categoryId)}`,
      { headers: getHeaders(), cache: 'no-store' }
    );
    if (res.ok) {
      const json = await res.json();

      if (Array.isArray(json?.fields) && json.fields.length > 0) {
        return json.fields
          .map((f: any) => (typeof f === 'string' ? f : f?.key || f?.name || f?.id))
          .filter(Boolean);
      }

      const offers = Array.isArray(json) ? json : json?.offers || json?.items || json?.data || [];
      const found =
        offers.find(
          (o: any) => String(o.offer_id || o.id || '').toLowerCase() === offerId.toLowerCase()
        ) || offers[0];

      if (found) {
        if (Array.isArray(found.fields)) {
          return found.fields
            .map((f: any) => (typeof f === 'string' ? f : f?.key || f?.name || f?.id))
            .filter(Boolean);
        }
        if (found.fields && typeof found.fields === 'object') {
          return Object.keys(found.fields);
        }
      }
    }
  } catch {}
  return [];
}

function buildSmartFields(
  schemaKeys: string[],
  playerId?: string,
  zoneId?: string,
  extra?: string
): Record<string, string> {
  const cleanPlayer = String(playerId || '').trim();
  const cleanZone = String(zoneId || '').trim();
  const cleanExtra = String(extra || '').trim();

  const hasLoginPair = cleanExtra.includes('|');
  const [loginEmail, loginPassword] = hasLoginPair ? cleanExtra.split('|') : ['', ''];

  const positionalValues = hasLoginPair
    ? [cleanPlayer, loginEmail, loginPassword].filter(Boolean)
    : [cleanPlayer, cleanZone, cleanExtra].filter(Boolean);

  const result: Record<string, string> = {};

  if (schemaKeys.length > 0) {
    schemaKeys.forEach((key, idx) => {
      const k = key.toLowerCase();

      if (hasLoginPair && (k.includes('email') || k.includes('login'))) {
        if (loginEmail) result[key] = loginEmail.trim();
      } else if (hasLoginPair && k.includes('pass')) {
        if (loginPassword) result[key] = loginPassword.trim();
      } else if (k.includes('zone') || k.includes('server') || k.includes('region')) {
        if (cleanZone) {
          result[key] = cleanZone;
        } else if (cleanExtra && !hasLoginPair) {
          result[key] = cleanExtra;
        }
      } else if (
        k.includes('player') ||
        k.includes('user') ||
        k.includes('uid') ||
        k.includes('account') ||
        k.includes('email') ||
        k === 'id'
      ) {
        if (cleanPlayer) result[key] = cleanPlayer;
      } else if (positionalValues[idx] !== undefined) {
        result[key] = positionalValues[idx];
      }
    });
  } else {
    if (cleanPlayer) result.player_id = cleanPlayer;
    if (cleanZone) result.server_id = cleanZone;
  }

  return result;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawCategoryId = searchParams.get('category_id')?.trim();
    const typeParam = (searchParams.get('type') || '').toLowerCase();

    if (!rawCategoryId) {
      return NextResponse.json({ ok: false, error: 'Missing category_id' }, { status: 400 });
    }

    const categoryId = normalizeCategoryId(rawCategoryId);
    const preferGiftCard =
      typeParam === 'giftcard' ||
      typeParam === 'gift_card' ||
      GIFT_CARD_CATEGORIES.has(categoryId.toLowerCase());

    const usdToMmk = Number(process.env.FAZERCARDS_USD_TO_MMK || 4500);
    const profitPercent = Number(process.env.FAZERCARDS_PROFIT_PERCENT || 5);
    const multiplier = 1 + profitPercent / 100;

    const fetchGiftCardOffers = async () => {
      const res = await fetch(
        `${FZR_BASE}/api/v2/giftcards/cards?category_id=${encodeURIComponent(categoryId)}`,
        { headers: getHeaders(), cache: 'no-store' }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        return { ok: false as const, status: res.status || 502, data };
      }

      const cards = Array.isArray(data.cards)
        ? data.cards
        : Array.isArray(data.offers)
          ? data.offers
          : Array.isArray(data.items)
            ? data.items
            : [];

      const packages = cards.map((c: any) => {
        const cid = c.card_id || c.offer_id || c.id;
        return {
          id: cid,
          offer_id: cid,
          card_id: cid,
          name: c.name || c.title || cid,
          bonus: 'Instant Gift Code',
          price_usd: c.price_usd,
          price: Math.ceil(Number(c.price_usd || 0) * usdToMmk * multiplier),
        };
      });

      return {
        ok: true as const,
        payload: {
          ok: true,
          kind: 'gift_card',
          category_id: data.category_id || categoryId,
          name: data.name,
          cards,
          packages,
        },
      };
    };

    const fetchTopupOffers = async () => {
      const res = await fetch(
        `${FZR_BASE}/api/v2/topups/offers?category_id=${encodeURIComponent(categoryId)}`,
        { headers: getHeaders(), cache: 'no-store' }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        return { ok: false as const, status: res.status || 502, data };
      }

      const offers = Array.isArray(data.offers) ? data.offers : [];
      const packages = offers.map((o: any) => ({
        id: o.offer_id,
        offer_id: o.offer_id,
        name: o.name,
        bonus: 'Auto Top-up',
        price_usd: o.price_usd,
        price: Math.ceil(Number(o.price_usd || 0) * usdToMmk * multiplier),
      }));

      return {
        ok: true as const,
        payload: {
          ok: true,
          kind: 'topup',
          category_id: data.category_id || categoryId,
          name: data.name,
          fields: data.fields || [],
          offers,
          packages,
        },
      };
    };

    if (preferGiftCard) {
      const gc = await fetchGiftCardOffers();
      if (gc.ok) return NextResponse.json(gc.payload);
      return NextResponse.json(
        { ok: false, error: gc.data?.error || `FazerCards HTTP ${gc.status}`, code: gc.data?.code },
        { status: gc.status }
      );
    }

    const topup = await fetchTopupOffers();
    if (topup.ok) return NextResponse.json(topup.payload);

    // Fallback to gift cards if not found in topups
    if (topup.status === 404) {
      const gc = await fetchGiftCardOffers();
      if (gc.ok) return NextResponse.json(gc.payload);
    }

    return NextResponse.json(
      { ok: false, error: topup.data?.error || `FazerCards HTTP ${topup.status}`, code: topup.data?.code },
      { status: topup.status }
    );
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      order_id,
      category_id,
      offer_id,
      card_id,
      quantity,
      kind,
      fields,
      player_id,
      zone_id,
      extra,
    } = body;

    const itemId = String(card_id || offer_id || '').trim();
    if (!category_id || !itemId) {
      return NextResponse.json(
        { success: false, ok: false, error: 'category_id နှင့် offer_id / card_id မပြည့်စုံပါ' },
        { status: 400 }
      );
    }

    const finalCategoryId = normalizeCategoryId(String(category_id));
    const isGiftCard =
      String(kind || '').toLowerCase() === 'giftcard' ||
      String(kind || '').toLowerCase() === 'gift_card' ||
      GIFT_CARD_CATEGORIES.has(finalCategoryId.toLowerCase());

    const idempotencyKey = order_id
      ? `pg_order_${order_id}`
      : `pg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    // ==================== GIFT CARD AUTO ORDER ====================
    if (isGiftCard) {
      const qty = Math.min(100, Math.max(1, Number(quantity || 1)));
      const response = await fetch(`${FZR_BASE}/api/v2/giftcards/order`, {
        method: 'POST',
        headers: {
          ...getHeaders(),
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          category_id: finalCategoryId,
          card_id: itemId,
          quantity: qty,
        }),
      });

      const rawText = await response.text();
      let data: any = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { error: rawText.slice(0, 200) };
      }

      if (!response.ok || data?.ok === false) {
        return NextResponse.json(
          {
            success: false,
            ok: false,
            kind: 'giftcard',
            code: data?.code || '',
            error: data?.error || data?.message || `FazerCards HTTP ${response.status}`,
            details: data,
          },
          { status: response.status || 502 }
        );
      }

      const orderObj = data?.order || data?.data || data || {};
      const providerOrderId = String(
        orderObj.public_id || orderObj.order_id || orderObj.id || ''
      );
      const codes = extractGiftCardCodes(data);

      if (order_id) {
        await supabase
          .from('orders')
          .update({
            status: 'done',
            ...(codes.length > 0 ? { zone_id: codes.join(' | ') } : {}),
          })
          .eq('id', order_id);
      }

      return NextResponse.json(
        {
          success: true,
          ok: true,
          kind: 'giftcard',
          orderId: providerOrderId,
          codes,
          order: orderObj,
          data,
        },
        { status: 200 }
      );
    }

    // ==================== GAME TOP-UP AUTO ORDER ====================
    let finalFields: Record<string, string> = {};
    if (fields && typeof fields === 'object' && Object.keys(fields).length > 0) {
      finalFields = fields;
    } else {
      const schemaKeys = await resolveFzrFieldKeys(finalCategoryId, itemId);
      finalFields = buildSmartFields(schemaKeys, player_id, zone_id, extra);
    }

    const response = await fetch(`${FZR_BASE}/api/v2/topups/order`, {
      method: 'POST',
      headers: {
        ...getHeaders(),
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        category_id: finalCategoryId,
        offer_id: itemId,
        fields: finalFields,
      }),
    });

    const rawText = await response.text();
    let data: any = {};
    try {
      data = JSON.parse(rawText);
    } catch {
      data = { error: rawText.slice(0, 200) };
    }

    if (!response.ok || data?.ok === false) {
      return NextResponse.json(
        {
          success: false,
          ok: false,
          kind: 'topup',
          code: data?.code || '',
          error: data?.error || data?.message || `FazerCards HTTP ${response.status}`,
          sent_fields: finalFields,
          details: data,
        },
        { status: response.status || 502 }
      );
    }

    const orderObj = data?.order || data?.data || data || {};
    const providerOrderId = String(
      orderObj.public_id || orderObj.order_id || orderObj.id || ''
    );

    if (order_id) {
      await supabase.from('orders').update({ status: 'done' }).eq('id', order_id);
    }

    return NextResponse.json(
      {
        success: true,
        ok: true,
        kind: 'topup',
        orderId: providerOrderId,
        order: orderObj,
        data,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, ok: false, error: error.message },
      { status: 500 }
    );
  }
}