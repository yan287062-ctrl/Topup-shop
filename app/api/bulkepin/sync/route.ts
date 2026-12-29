import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase, isValidInternalAdmin } from '../../../../lib/server-supabase';
import { bulkEpinFetch } from '../../../../lib/bulkepin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const TOPUP_CATEGORIES = [
  'mobile_legends_global',
  'mobile_legends_brazil',
  'mobile_legends_philippines',
  'mobile_legends_indonesia',
  'mobile_legends_malaysia',
  'mobile_legends_singapore',
  'mobile_legends_ru',
  'mobile_legends_turkey',
  'mobile_legends_united_states',
  'mobile_legends_special',
  'mobile_legends_exclusive',
  'magic_chess_gogo_global',
  'magic_chess_gogo_id',
  'magic_chess_gogo_my',
  'magic_chess_gogo_ru',
  'pubg_mobile_auto',
  'heartopia',
  'eafc_mobile_id',
  'eafc_mobile_my',
  'eafc_mobile_sg',
  'eafc_mobile_kh',
  'genshin_impact_login',
  'genshin_impact_global',
  'capcut',
];

const GIFTCARD_CATEGORIES = [
  'discord_global',
  'app_store_itunes_us',
  'netflix_us',
  'roblox_global',
  'roblox_id',
  'roblox_robux_us',
  'minecraft_minecoins',
];

type SyncTarget = { categoryId: string; kind: 'topups' | 'giftcards' };

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(req: NextRequest) {
  try {
    if (!isValidInternalAdmin(req)) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const singleCat = String(body?.category_id || '').trim();
    const cleanOld = body?.clean !== false;
    const usdToMmk = Number(body?.usd_to_mmk || process.env.BULKEPIN_USD_TO_MMK || 4500);
    const profitPercent = Number(body?.profit_percent ?? process.env.BULKEPIN_PROFIT_PERCENT ?? 5);
    const multiplier = 1 + profitPercent / 100;

    const supabase = getServiceSupabase();

    // Detect existing game_prices columns so upsert never fails on schema differences
    const { data: sampleRow } = await supabase
      .from('game_prices')
      .select('*')
      .neq('category', 'smileCoin')
      .limit(1)
      .maybeSingle();

    const existingCols = new Set(
      sampleRow ? Object.keys(sampleRow) : ['id', 'category', 'name', 'bonus', 'price']
    );

    const targets: SyncTarget[] = singleCat
      ? [
          {
            categoryId: singleCat,
            kind: GIFTCARD_CATEGORIES.includes(singleCat) ? 'giftcards' : 'topups',
          },
        ]
      : [
          ...TOPUP_CATEGORIES.map((categoryId) => ({ categoryId, kind: 'topups' as const })),
          ...GIFTCARD_CATEGORIES.map((categoryId) => ({ categoryId, kind: 'giftcards' as const })),
        ];

    const summary: {
      category_id: string;
      kind: string;
      count: number;
      error?: string;
    }[] = [];

    // Fetch in small batches of 4 to stay well within Bulk Epin's 120 req/min limit
    for (let i = 0; i < targets.length; i += 4) {
      const batch = targets.slice(i, i + 4);
      await Promise.all(
        batch.map(async ({ categoryId, kind }) => {
          const res = await bulkEpinFetch(
            `/offers?kind=${kind}&id=${encodeURIComponent(categoryId)}`,
            { timeoutMs: 12000 }
          );

          if (!res.ok) {
            summary.push({
              category_id: categoryId,
              kind,
              count: 0,
              error: res.data?.error || `HTTP ${res.status}`,
            });
            return;
          }

          const rawOffers = Array.isArray(res.data?.offers) ? res.data.offers : [];
          if (rawOffers.length === 0) {
            summary.push({ category_id: categoryId, kind, count: 0, error: 'No offers returned' });
            return;
          }

          const isGc = kind === 'giftcards';
          const rows = rawOffers
            .map((o: any) => {
              const oid = String(
                (isGc ? o.card_id : o.offer_id) || o.offer_id || o.card_id || o.id || ''
              ).trim();
              const priceUsd = Number(o.price_usd || 0);
              if (!oid || priceUsd <= 0) return null;

              const mmkPrice = Math.ceil(priceUsd * usdToMmk * multiplier);
              const row: Record<string, any> = {
                id: `${categoryId}__${oid}`,
                category: categoryId,
                price: mmkPrice,
              };

              const itemName = String(o.name || o.title || oid).trim();
              if (existingCols.has('name')) row.name = itemName;
              if (existingCols.has('title')) row.title = itemName;
              if (existingCols.has('offer_id')) row.offer_id = oid;
              if (existingCols.has('bonus')) {
                row.bonus = isGc ? 'Instant Gift Code' : 'Auto Top-up';
              }
              if (existingCols.has('price_usd')) row.price_usd = priceUsd;

              return row;
            })
            .filter(Boolean) as Record<string, any>[];

          if (rows.length === 0) {
            summary.push({ category_id: categoryId, kind, count: 0, error: 'No valid priced offers' });
            return;
          }

          // Only replace old rows after confirming fresh Bulk Epin offers exist
          if (cleanOld) {
            await supabase.from('game_prices').delete().eq('category', categoryId);
          }

          const { error: upsertErr } = await supabase
            .from('game_prices')
            .upsert(rows, { onConflict: 'id' });

          if (upsertErr) {
            summary.push({ category_id: categoryId, kind, count: 0, error: upsertErr.message });
          } else {
            summary.push({ category_id: categoryId, kind, count: rows.length });
          }
        })
      );

      if (i + 4 < targets.length) {
        await sleep(200);
      }
    }

    const totalSynced = summary.reduce((acc, s) => acc + s.count, 0);
    const failed = summary.filter((s) => s.error);

    return NextResponse.json({
      ok: true,
      usd_to_mmk: usdToMmk,
      profit_percent: profitPercent,
      total_categories: targets.length,
      total_synced: totalSynced,
      failed_count: failed.length,
      summary,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Sync error' }, { status: 500 });
  }
}