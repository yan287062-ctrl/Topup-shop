import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const FAZER_API_KEY = process.env.FAZERCARDS_API_KEY || 'fc_b81b5a48bd470b2a29e6de1b';
const FZR_BASE = 'https://api.fzr.cards';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://admin.painggyishop.cyou/api/supabase';
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxlamZoc3V3YWptemlrbXVkbWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc3NjA4NzUsImV4cCI6MjEwMzMzNjg3NX0.x3EVXbqCmrq0yiGlKI6GrWadKWU9TuXKs5F3w8uJNQA';
const supabase = createClient(supabaseUrl, supabaseKey);

function getHeaders() {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': 'Mozilla/5.0 (compatible; PaingGyiShop/1.0)',
    'X-API-Key': FAZER_API_KEY,
    Authorization: `Bearer ${FAZER_API_KEY}`,
  };
}

async function resolveFzrFieldKeys(categoryId: string, offerId: string): Promise<string[]> {
  try {
    const res = await fetch(
      `${FZR_BASE}/api/v2/topups/offers?category_id=${encodeURIComponent(categoryId)}`,
      { headers: getHeaders(), cache: 'no-store' }
    );
    if (res.ok) {
      const json = await res.json();

      // 1) FazerCards v2 returns `fields` at the top-level response
      if (Array.isArray(json?.fields) && json.fields.length > 0) {
        return json.fields
          .map((f: any) => (typeof f === 'string' ? f : f?.key || f?.name || f?.id))
          .filter(Boolean);
      }

      // 2) Fallback: check inside the matched offer object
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
    // Fallback using FazerCards v2 standard keys
    if (cleanPlayer) result.player_id = cleanPlayer;
    if (cleanZone) result.server_id = cleanZone;
  }

  return result;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('category_id')?.trim();

    if (!categoryId) {
      return NextResponse.json({ ok: false, error: 'Missing category_id' }, { status: 400 });
    }

    const res = await fetch(
      `${FZR_BASE}/api/v2/topups/offers?category_id=${encodeURIComponent(categoryId)}`,
      { headers: getHeaders(), cache: 'no-store' }
    );
    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.ok) {
      return NextResponse.json(
        { ok: false, error: data?.error || `FazerCards HTTP ${res.status}`, code: data?.code },
        { status: res.status || 502 }
      );
    }

    const usdToMmk = Number(process.env.FAZERCARDS_USD_TO_MMK || 4500);
    const profitPercent = Number(process.env.FAZERCARDS_PROFIT_PERCENT || 5);
    const multiplier = 1 + profitPercent / 100;

    const offers = Array.isArray(data.offers) ? data.offers : [];
    const packages = offers.map((o: any) => ({
      id: o.offer_id,
      offer_id: o.offer_id,
      name: o.name,
      bonus: 'Auto Top-up',
      price_usd: o.price_usd,
      price: Math.ceil(Number(o.price_usd || 0) * usdToMmk * multiplier),
    }));

    return NextResponse.json({
      ok: true,
      category_id: data.category_id,
      name: data.name,
      fields: data.fields || [],
      offers,
      packages,
    });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { order_id, category_id, offer_id, fields, player_id, zone_id, extra } = body;

    if (!category_id || !offer_id) {
      return NextResponse.json(
        { success: false, ok: false, error: 'category_id နှင့် offer_id မပြည့်စုံပါ' },
        { status: 400 }
      );
    }

    let finalFields: Record<string, string> = {};
    if (fields && typeof fields === 'object' && Object.keys(fields).length > 0) {
      finalFields = fields;
    } else {
      const schemaKeys = await resolveFzrFieldKeys(String(category_id), String(offer_id));
      finalFields = buildSmartFields(schemaKeys, player_id, zone_id, extra);
    }

    const idempotencyKey = order_id
      ? `pg_order_${order_id}`
      : `pg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    const response = await fetch(`${FZR_BASE}/api/v2/topups/order`, {
      method: 'POST',
      headers: {
        ...getHeaders(),
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        category_id: String(category_id),
        offer_id: String(offer_id),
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