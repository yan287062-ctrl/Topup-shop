import { NextResponse } from 'next/server';
import { checkStoreGuards, getServiceSupabase, isValidInternalAdmin } from '../../../lib/server-supabase';

const FZR_BASE = 'https://api.fzr.cards';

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
  const apiKey = process.env.FAZERCARDS_API_KEY;
  if (!apiKey) {
    throw new Error('FAZERCARDS_API_KEY is not configured in Vercel Environment Variables');
  }
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': 'Mozilla/5.0 (compatible; PaingGyiShop/1.0)',
    'X-API-Key': apiKey,
    Authorization: `Bearer ${apiKey}`,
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
        item.code || item.pin || item.link || item.url || item.activation_link ||
        item.redeem_code || item.voucher || item.card_code || item.key || item.value;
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
    const single = orderObj?.code || orderObj?.pin || orderObj?.link || orderObj?.url || data?.code || data?.pin;
    if (typeof single === 'string' && single.trim()) codes.push(single.trim());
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
        return json.fields.map((f: any) => (typeof f === 'string' ? f : f?.key || f?.name || f?.id)).filter(Boolean);
      }
      const offers = Array.isArray(json) ? json : json?.offers || json?.items || json?.data || [];
      const found = offers.find((o: any) => String(o.offer_id || o.id || '').toLowerCase() === offerId.toLowerCase()) || offers[0];
      if (found) {
        if (Array.isArray(found.fields)) {
          return found.fields.map((f: any) => (typeof f === 'string' ? f : f?.key || f?.name || f?.id)).filter(Boolean);
        }
        if (found.fields && typeof found.fields === 'object') return Object.keys(found.fields);
      }
    }
  } catch {}
  return [];
}

function buildSmartFields(schemaKeys: string[], playerId?: string, zoneId?: string, extra?: string): Record<string, string> {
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
        if (cleanZone) result[key] = cleanZone;
        else if (cleanExtra && !hasLoginPair) result[key] = cleanExtra;
      } else if (k.includes('player') || k.includes('user') || k.includes('uid') || k.includes('account') || k.includes('email') || k === 'id') {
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
      typeParam === 'giftcard' || typeParam === 'gift_card' || GIFT_CARD_CATEGORIES.has(categoryId.toLowerCase());

    const usdToMmk = Number(process.env.FAZERCARDS_USD_TO_MMK || 4500);
    const profitPercent = Number(process.env.FAZERCARDS_PROFIT_PERCENT || 5);
    const multiplier = 1 + profitPercent / 100;

    const fetchGiftCardOffers = async () => {
      const res = await fetch(`${FZR_BASE}/api/v2/giftcards/cards?category_id=${encodeURIComponent(categoryId)}`, {
        headers: getHeaders(),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) return { ok: false as const, status: res.status || 502, data };
      const cards = Array.isArray(data.cards) ? data.cards : Array.isArray(data.offers) ? data.offers : Array.isArray(data.items) ? data.items : [];
      const packages = cards.map((c: any) => {
        const cid = c.card_id || c.offer_id || c.id;
        return {
          id: cid, offer_id: cid, card_id: cid,
          name: c.name || c.title || cid,
          bonus: 'Instant Gift Code',
          price_usd: c.price_usd,
          price: Math.ceil(Number(c.price_usd || 0) * usdToMmk * multiplier),
        };
      });
      return { ok: true as const, payload: { ok: true, kind: 'gift_card', category_id: data.category_id || categoryId, name: data.name, cards, packages } };
    };

    const fetchTopupOffers = async () => {
      const res = await fetch(`${FZR_BASE}/api/v2/topups/offers?category_id=${encodeURIComponent(categoryId)}`, {
        headers: getHeaders(),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) return { ok: false as const, status: res.status || 502, data };
      const offers = Array.isArray(data.offers) ? data.offers : [];
      const packages = offers.map((o: any) => ({
        id: o.offer_id, offer_id: o.offer_id, name: o.name, bonus: 'Auto Top-up',
        price_usd: o.price_usd,
        price: Math.ceil(Number(o.price_usd || 0) * usdToMmk * multiplier),
      }));
      return { ok: true as const, payload: { ok: true, kind: 'topup', category_id: data.category_id || categoryId, name: data.name, fields: data.fields || [], offers, packages } };
    };

    if (preferGiftCard) {
      const gc = await fetchGiftCardOffers();
      if (gc.ok) return NextResponse.json(gc.payload);
      return NextResponse.json({ ok: false, error: gc.data?.error || `FazerCards HTTP ${gc.status}`, code: gc.data?.code }, { status: gc.status });
    }

    const topup = await fetchTopupOffers();
    if (topup.ok) return NextResponse.json(topup.payload);
    if (topup.status === 404) {
      const gc = await fetchGiftCardOffers();
      if (gc.ok) return NextResponse.json(gc.payload);
    }
    return NextResponse.json({ ok: false, error: topup.data?.error || `FazerCards HTTP ${topup.status}`, code: topup.data?.code }, { status: topup.status });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let lockedOrderId: string | number | null = null;
  let originalStatus = 'pending';

  try {
    const body = await request.json();
    const { order_id, category_id, offer_id, card_id, quantity, kind, fields, player_id, zone_id, extra } = body;

    const itemId = String(card_id || offer_id || '').trim();
    if (!category_id || !itemId) {
      return NextResponse.json({ success: false, ok: false, error: 'Missing category_id or offer_id/card_id' }, { status: 400 });
    }

    const finalCategoryId = normalizeCategoryId(String(category_id));
    const isInternal = isValidInternalAdmin(request);
    const supabase = getServiceSupabase();

    // STRICT SECURITY: Public callers MUST provide a valid, paid, unlocked DB order_id
    if (!isInternal) {
      if (!order_id) {
        return NextResponse.json({ success: false, ok: false, error: 'Unauthorized: Valid order_id is required' }, { status: 401 });
      }

      const { data: orderRow, error: orderErr } = await supabase
        .from('orders')
        .select('id, status, payment_method, price, user_email, player_id, item_name')
        .eq('id', order_id)
        .maybeSingle();

      if (orderErr || !orderRow) {
        return NextResponse.json({ success: false, ok: false, error: 'Order not found' }, { status: 404 });
      }

      const guard = await checkStoreGuards(orderRow.user_email, orderRow.player_id, itemId);
      if (guard.blocked) {
        return NextResponse.json({ success: false, ok: false, error: guard.error }, { status: guard.status });
      }

      const payMethod = String(orderRow.payment_method || '').toLowerCase();
      const statusNow = String(orderRow.status || '').toLowerCase();

      if (statusNow === 'done' || statusNow === 'success' || statusNow === 'completed' || statusNow === 'processing' || statusNow === 'refunded') {
        return NextResponse.json({ success: false, ok: false, error: 'Order is already processed or refunded' }, { status: 409 });
      }

      // Only Wallet orders or Admin-approved orders can trigger FazerCards auto top-up
      if (payMethod !== 'wallet' && statusNow !== 'approved') {
        return NextResponse.json({ success: false, ok: false, error: 'Order awaits admin approval' }, { status: 403 });
      }

      // Verify order price against DB game_prices (blocks 1 Ks price tampering)
      const scopedId = `${finalCategoryId}__${itemId}`;
      const { data: dbPrice } = await supabase
        .from('game_prices')
        .select('price')
        .or(`id.eq.${itemId},id.eq.${scopedId},offer_id.eq.${itemId}`)
        .limit(1)
        .maybeSingle();

      const expectedMin = dbPrice?.price ? Math.floor(Number(dbPrice.price) * 0.5) : 100;
      if (Number(orderRow.price || 0) < expectedMin) {
        return NextResponse.json({ success: false, ok: false, error: 'Order price validation failed' }, { status: 400 });
      }

      // Atomic lock to prevent double top-up race condition
      originalStatus = statusNow;
      const { data: locked, error: lockErr } = await supabase
        .from('orders')
        .update({ status: 'processing' })
        .eq('id', order_id)
        .eq('status', orderRow.status)
        .select('id')
        .maybeSingle();

      if (lockErr || !locked) {
        return NextResponse.json({ success: false, ok: false, error: 'Order is already being processed' }, { status: 409 });
      }
      lockedOrderId = order_id;
    }

    const isGiftCard =
      String(kind || '').toLowerCase() === 'giftcard' ||
      String(kind || '').toLowerCase() === 'gift_card' ||
      GIFT_CARD_CATEGORIES.has(finalCategoryId.toLowerCase());

    const idempotencyKey = order_id ? `pg_order_${order_id}` : `pg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    if (isGiftCard) {
      const qty = Math.min(20, Math.max(1, Number(quantity || 1)));
      const response = await fetch(`${FZR_BASE}/api/v2/giftcards/order`, {
        method: 'POST',
        headers: { ...getHeaders(), 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ category_id: finalCategoryId, card_id: itemId, quantity: qty }),
      });
      const rawText = await response.text();
      let data: any = {};
      try { data = JSON.parse(rawText); } catch { data = { error: rawText.slice(0, 200) }; }

      if (!response.ok || data?.ok === false) {
        if (lockedOrderId) await supabase.from('orders').update({ status: originalStatus }).eq('id', lockedOrderId);
        return NextResponse.json({ success: false, ok: false, kind: 'giftcard', code: data?.code || '', error: data?.error || data?.message || `FazerCards HTTP ${response.status}` }, { status: response.status || 502 });
      }

      const orderObj = data?.order || data?.data || data || {};
      const providerOrderId = String(orderObj.public_id || orderObj.order_id || orderObj.id || '');
      const codes = extractGiftCardCodes(data);

      if (order_id) {
        await supabase.from('orders').update({ status: 'done', ...(codes.length > 0 ? { zone_id: codes.join(' | ') } : {}) }).eq('id', order_id);
      }
      return NextResponse.json({ success: true, ok: true, kind: 'giftcard', orderId: providerOrderId, codes, order: orderObj, data });
    }

    let finalFields: Record<string, string> = {};
    if (fields && typeof fields === 'object' && Object.keys(fields).length > 0) {
      finalFields = fields;
    } else {
      const schemaKeys = await resolveFzrFieldKeys(finalCategoryId, itemId);
      finalFields = buildSmartFields(schemaKeys, player_id, zone_id, extra);
    }

    const response = await fetch(`${FZR_BASE}/api/v2/topups/order`, {
      method: 'POST',
      headers: { ...getHeaders(), 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ category_id: finalCategoryId, offer_id: itemId, fields: finalFields }),
    });
    const rawText = await response.text();
    let data: any = {};
    try { data = JSON.parse(rawText); } catch { data = { error: rawText.slice(0, 200) }; }

    if (!response.ok || data?.ok === false) {
      if (lockedOrderId) await supabase.from('orders').update({ status: originalStatus }).eq('id', lockedOrderId);
      return NextResponse.json({ success: false, ok: false, kind: 'topup', code: data?.code || '', error: data?.error || data?.message || `FazerCards HTTP ${response.status}` }, { status: response.status || 502 });
    }

    const orderObj = data?.order || data?.data || data || {};
    const providerOrderId = String(orderObj.public_id || orderObj.order_id || orderObj.id || '');

    if (order_id) {
      await supabase.from('orders').update({ status: 'done' }).eq('id', order_id);
    }
    return NextResponse.json({ success: true, ok: true, kind: 'topup', orderId: providerOrderId, order: orderObj, data });
  } catch (error: any) {
    if (lockedOrderId) {
      try {
        const supabase = getServiceSupabase();
        await supabase.from('orders').update({ status: originalStatus }).eq('id', lockedOrderId);
      } catch {}
    }
    return NextResponse.json({ success: false, ok: false, error: error.message }, { status: 500 });
  }
}
