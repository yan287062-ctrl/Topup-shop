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
      const offers = Array.isArray(json) ? json : json?.offers || json?.items || json?.data || [];
      const found = offers.find(
        (o: any) => String(o.offer_id || o.id || '').toLowerCase() === offerId.toLowerCase()
      ) || offers[0];

      if (found) {
        if (Array.isArray(found.fields)) {
          return found.fields
            .map((f: any) => (typeof f === 'string' ? f : f?.name || f?.key || f?.id))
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

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { order_id, category_id, offer_id, fields, player_id, zone_id, extra } = body;

    if (!category_id || !offer_id) {
      return NextResponse.json({ success: false, error: 'category_id နှင့် offer_id မပြည့်စုံပါ' }, { status: 400 });
    }

    let finalFields: Record<string, string> = {};
    if (fields && typeof fields === 'object' && Object.keys(fields).length > 0) {
      finalFields = fields;
    } else {
      const schemaKeys = await resolveFzrFieldKeys(String(category_id), String(offer_id));
      const values = [player_id, zone_id, extra].filter((v) => v !== undefined && v !== null && String(v).trim() !== '');
      if (schemaKeys.length > 0) {
        schemaKeys.forEach((key, idx) => {
          if (values[idx] !== undefined) finalFields[key] = String(values[idx]);
        });
      } else {
        if (player_id) finalFields.user_id = String(player_id);
        if (zone_id) finalFields.zone_id = String(zone_id);
        if (extra) finalFields.server = String(extra);
      }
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

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: data?.error || data?.message || `FazerCards HTTP ${response.status}`,
          details: data,
        },
        { status: response.status }
      );
    }

    if (order_id) {
      await supabase.from('orders').update({ status: 'success' }).eq('id', order_id);
    }

    return NextResponse.json({ success: true, data }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}