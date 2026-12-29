import { NextResponse } from 'next/server';
import { checkStoreGuards, getServiceSupabase, isValidInternalAdmin } from '../../../lib/server-supabase';
import {
  bulkEpinFetch,
  buildBulkEpinFields,
  extractBulkEpinCodes,
  extractUiFieldsFromOffers,
  normalizeIdempotencyKey,
  pollBulkEpinOrderStatus,
  resolveBulkEpinFieldKeys,
} from '../../../lib/bulkepin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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

function normalizeCategoryId(raw: string): string {
  const clean = String(raw || '').trim();
  const lower = clean.toLowerCase();
  if (lower === 'pubg_mobile' || lower === 'pubg_mobile_manual') {
    return 'pubg_mobile_auto';
  }
  return clean;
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
      typeParam === 'giftcards' ||
      GIFT_CARD_CATEGORIES.has(categoryId.toLowerCase());

    const usdToMmk = Number(process.env.BULKEPIN_USD_TO_MMK || 4500);
    const profitPercent = Number(process.env.BULKEPIN_PROFIT_PERCENT || 5);
    const multiplier = 1 + profitPercent / 100;

    const fetchOffersByKind = async (bulkKind: 'topups' | 'giftcards') => {
      const res = await bulkEpinFetch(
        `/offers?kind=${bulkKind}&id=${encodeURIComponent(categoryId)}`
      );
      if (!res.ok) {
        return {
          ok: false as const,
          status: res.status || 502,
          data: res.data,
          retryAfterSeconds: res.retryAfterSeconds,
        };
      }

      const rawOffers = Array.isArray(res.data?.offers) ? res.data.offers : [];
      const isGc = bulkKind === 'giftcards';
      const packages = rawOffers.map((o: any) => {
        const oid = String(
          (isGc ? o.card_id : o.offer_id) || o.offer_id || o.card_id || o.id || ''
        ).trim();
        const priceUsd = Number(o.price_usd || 0);
        return {
          id: oid,
          offer_id: oid,
          ...(isGc ? { card_id: oid } : {}),
          name: o.name || o.title || oid,
          bonus: isGc ? 'Instant Gift Code' : 'Auto Top-up',
          price_usd: priceUsd,
          price: Math.ceil(priceUsd * usdToMmk * multiplier),
        };
      });

      const uiFields = extractUiFieldsFromOffers(res.data);

      return {
        ok: true as const,
        payload: {
          ok: true,
          kind: isGc ? 'gift_card' : 'topup',
          category_id: categoryId,
          name: res.data?.name || categoryId,
          fields: uiFields,
          ...(isGc ? { cards: rawOffers } : { offers: rawOffers }),
          packages,
        },
      };
    };

    if (preferGiftCard) {
      const gc = await fetchOffersByKind('giftcards');
      if (gc.ok) return NextResponse.json(gc.payload);
      return NextResponse.json(
        {
          ok: false,
          error: gc.data?.error || `Bulk Epin HTTP ${gc.status}`,
          code: gc.data?.code,
          retry_after_seconds: gc.retryAfterSeconds,
        },
        { status: gc.status }
      );
    }

    const topup = await fetchOffersByKind('topups');
    if (topup.ok) return NextResponse.json(topup.payload);

    if (topup.status === 404) {
      const gc = await fetchOffersByKind('giftcards');
      if (gc.ok) return NextResponse.json(gc.payload);
    }

    return NextResponse.json(
      {
        ok: false,
        error: topup.data?.error || `Bulk Epin HTTP ${topup.status}`,
        code: topup.data?.code,
        retry_after_seconds: topup.retryAfterSeconds,
      },
      { status: topup.status }
    );
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let lockedOrderId: string | number | null = null;
  let originalStatus = 'pending';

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
        { success: false, ok: false, error: 'Missing category_id or offer_id/card_id' },
        { status: 400 }
      );
    }

    const finalCategoryId = normalizeCategoryId(String(category_id));
    const isInternal = isValidInternalAdmin(request);
    const supabase = getServiceSupabase();

    // STRICT SECURITY: Public callers MUST provide a valid, paid, unlocked DB order_id
    if (!isInternal) {
      if (!order_id) {
        return NextResponse.json(
          { success: false, ok: false, error: 'Unauthorized: Valid order_id is required' },
          { status: 401 }
        );
      }

      const { data: orderRow, error: orderErr } = await supabase
        .from('orders')
        .select('id, status, payment_method, price, user_email, player_id, item_name')
        .eq('id', order_id)
        .maybeSingle();

      if (orderErr || !orderRow) {
        return NextResponse.json(
          { success: false, ok: false, error: 'Order not found' },
          { status: 404 }
        );
      }

      const guard = await checkStoreGuards(orderRow.user_email, orderRow.player_id, itemId);
      if (guard.blocked) {
        return NextResponse.json(
          { success: false, ok: false, error: guard.error },
          { status: guard.status }
        );
      }

      const payMethod = String(orderRow.payment_method || '').toLowerCase();
      const statusNow = String(orderRow.status || '').toLowerCase();

      if (
        statusNow === 'done' ||
        statusNow === 'success' ||
        statusNow === 'completed' ||
        statusNow === 'processing' ||
        statusNow === 'refunded'
      ) {
        return NextResponse.json(
          { success: false, ok: false, error: 'Order is already processed or refunded' },
          { status: 409 }
        );
      }

      // Only Wallet orders or Admin-approved orders can trigger Bulk Epin auto top-up
      if (payMethod !== 'wallet' && statusNow !== 'approved') {
        return NextResponse.json(
          { success: false, ok: false, error: 'Order awaits admin approval' },
          { status: 403 }
        );
      }

      // Verify order price against DB game_prices (blocks price tampering)
      const scopedId = `${finalCategoryId}__${itemId}`;
      const { data: dbPrice } = await supabase
        .from('game_prices')
        .select('price')
        .or(`id.eq.${itemId},id.eq.${scopedId},offer_id.eq.${itemId}`)
        .limit(1)
        .maybeSingle();

      const expectedMin = dbPrice?.price ? Math.floor(Number(dbPrice.price) * 0.5) : 100;
      if (Number(orderRow.price || 0) < expectedMin) {
        return NextResponse.json(
          { success: false, ok: false, error: 'Order price validation failed' },
          { status: 400 }
        );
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
        return NextResponse.json(
          { success: false, ok: false, error: 'Order is already being processed' },
          { status: 409 }
        );
      }
      lockedOrderId = order_id;
    }

    const isGiftCard =
      String(kind || '').toLowerCase() === 'giftcard' ||
      String(kind || '').toLowerCase() === 'gift_card' ||
      String(kind || '').toLowerCase() === 'giftcards' ||
      GIFT_CARD_CATEGORIES.has(finalCategoryId.toLowerCase());

    // Account-scoped idempotency key (8–80 chars)
    const idempotencyKey = normalizeIdempotencyKey(
      order_id ? `pg_order_${order_id}` : `pg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
    );

    let payload: Record<string, any>;

    if (isGiftCard) {
      // Bulk Epin giftcards outer quantity is 1–10
      const qty = Math.min(10, Math.max(1, Number(quantity || 1)));
      payload = {
        kind: 'giftcards',
        product_key: finalCategoryId,
        quantity: qty,
        params: {
          category_id: finalCategoryId,
          card_id: itemId,
        },
        idempotency_key: idempotencyKey,
      };
    } else {
      let finalFields: Record<string, string> = {};
      if (fields && typeof fields === 'object' && !Array.isArray(fields) && Object.keys(fields).length > 0) {
        for (const [k, v] of Object.entries(fields)) {
          finalFields[String(k).replace(/^fields\./i, '')] = String(v ?? '');
        }
      } else {
        const schemaKeys = await resolveBulkEpinFieldKeys(finalCategoryId, itemId);
        finalFields = buildBulkEpinFields(schemaKeys, player_id, zone_id, extra);
      }

      payload = {
        kind: 'topups',
        product_key: finalCategoryId,
        quantity: 1,
        params: {
          category_id: finalCategoryId,
          offer_id: itemId,
          fields: finalFields,
        },
        idempotency_key: idempotencyKey,
      };
    }

    const createRes = await bulkEpinFetch('/orders', {
      method: 'POST',
      body: payload,
      timeoutMs: 18000,
    });

    if (!createRes.ok || !createRes.data?.order) {
      if (lockedOrderId) {
        await supabase.from('orders').update({ status: originalStatus }).eq('id', lockedOrderId);
      }
      return NextResponse.json(
        {
          success: false,
          ok: false,
          kind: isGiftCard ? 'giftcard' : 'topup',
          code: createRes.data?.code || '',
          retry_after_seconds: createRes.retryAfterSeconds,
          error: createRes.data?.error || createRes.data?.message || `Bulk Epin HTTP ${createRes.status}`,
        },
        { status: createRes.status || 502 }
      );
    }

    const createdOrder = createRes.data.order;
    const bulkOrderId = String(createdOrder.id || '');

    // Poll Get Order (2 attempts x 5s) because Creation (201) alone is not proof of delivery
    const polled = bulkOrderId
      ? await pollBulkEpinOrderStatus(bulkOrderId, createdOrder, 2, 5000)
      : {
          order: createdOrder,
          status: String(createdOrder.status || '').toLowerCase(),
          isCompleted: String(createdOrder.status || '').toLowerCase() === 'completed',
          isFailed: ['failed', 'cancelled', 'refunded'].includes(
            String(createdOrder.status || '').toLowerCase()
          ),
          isPending: false,
        };

    // If Bulk Epin failed/refunded the order, return error so caller refunds customer wallet
    if (polled.isFailed) {
      if (lockedOrderId) {
        await supabase.from('orders').update({ status: 'failed' }).eq('id', lockedOrderId);
      }
      return NextResponse.json(
        {
          success: false,
          ok: false,
          kind: isGiftCard ? 'giftcard' : 'topup',
          orderId: bulkOrderId,
          code: polled.status,
          error: polled.order?.error || `Bulk Epin order ${polled.status}`,
          order: polled.order,
        },
        { status: 502 }
      );
    }

    const codes = polled.isCompleted ? extractBulkEpinCodes(polled.order) : [];
    const displayRef = bulkOrderId || String(polled.order?.provider_order_id || '');

    if (order_id) {
      if (polled.isCompleted) {
        await supabase
          .from('orders')
          .update({
            status: 'done',
            ...(codes.length > 0 ? { zone_id: codes.join(' | ') } : {}),
          })
          .eq('id', order_id);
      } else {
        // Still processing on supplier side — keep processing so it is NOT double-refunded
        await supabase.from('orders').update({ status: 'processing' }).eq('id', order_id);
      }
    }

    return NextResponse.json({
      success: true,
      ok: true,
      pending: polled.isPending,
      status: polled.status,
      duplicate: Boolean(createRes.data?.duplicate),
      kind: isGiftCard ? 'giftcard' : 'topup',
      orderId: displayRef,
      provider_order_id: polled.order?.provider_order_id || displayRef,
      codes,
      order: polled.order,
      data: createRes.data,
    });
  } catch (error: any) {
    if (lockedOrderId) {
      try {
        const supabase = getServiceSupabase();
        await supabase.from('orders').update({ status: originalStatus }).eq('id', lockedOrderId);
      } catch {}
    }
    return NextResponse.json(
      { success: false, ok: false, error: error.message },
      { status: 500 }
    );
  }
}