import { NextRequest, NextResponse } from 'next/server';
import {
  checkStoreGuards,
  getServiceSupabase,
  isValidInternalAdmin,
} from '../../../../lib/server-supabase';
import {
  bulkEpinFetch,
  normalizeIdempotencyKey,
  pollBulkEpinOrderStatus,
} from '../../../../lib/bulkepin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parseTelegramPackage(itemName: string, offerId?: string) {
  const text = `${String(itemName || '')} ${String(offerId || '')}`.toLowerCase().trim();
  const cleanName = String(itemName || '').toLowerCase().trim();

  if (cleanName.includes('star') || cleanName.includes('⭐')) {
    const match = cleanName.replace(/,/g, '').match(/(\d+)/);
    const quantity = match ? Number(match[1]) : 0;
    if (quantity >= 50 && quantity <= 10000) {
      return { kind: 'stars' as const, quantity };
    }
    return {
      kind: 'invalid' as const,
      error: 'Telegram Stars ပမာဏသည် 50 မှ 10,000 အတွင်း ဖြစ်ရပါမည်',
    };
  }

  if (
    cleanName.includes('premium') ||
    cleanName.includes('month') ||
    cleanName.includes('year') ||
    cleanName.includes('လ') ||
    cleanName.includes('နှစ်') ||
    /\b(3|6|12)\s*m\b/.test(cleanName) ||
    /\b1\s*y\b/.test(cleanName)
  ) {
    if (
      cleanName.includes('12') ||
      cleanName.includes('year') ||
      cleanName.includes('နှစ်') ||
      /\b1\s*y\b/.test(cleanName)
    ) {
      return { kind: 'premium' as const, months: 12 };
    }
    if (cleanName.includes('6')) return { kind: 'premium' as const, months: 6 };
    if (cleanName.includes('3')) return { kind: 'premium' as const, months: 3 };
  }

  const numMatch = text.replace(/,/g, '').match(/\b(\d+)\b/);
  const num = numMatch ? Number(numMatch[1]) : 0;
  if (num >= 50 && num <= 10000) return { kind: 'stars' as const, quantity: num };
  if (num === 3 || num === 6 || num === 12) return { kind: 'premium' as const, months: num };

  return {
    kind: 'invalid' as const,
    error: `Package "${itemName}" ကို Stars (50-10000) သို့မဟုတ် Premium (3/6/12 Months) အဖြစ် မခွဲနိုင်ပါ`,
  };
}

export async function POST(req: NextRequest) {
  let lockedOrderId: string | number | null = null;
  let originalStatus = 'pending';

  try {
    const body = await req.json();
    const orderId = body?.order_id;
    const isInternal = isValidInternalAdmin(req);
    const supabase = getServiceSupabase();

    // STRICT SECURITY: Require internal admin secret OR valid paid/approved DB order_id
    if (!isInternal) {
      if (!orderId) {
        return NextResponse.json(
          { ok: false, error: 'Unauthorized: Valid order_id is required' },
          { status: 401 }
        );
      }

      const { data: orderRow, error: orderErr } = await supabase
        .from('orders')
        .select('id, status, payment_method, price, user_email, player_id')
        .eq('id', orderId)
        .maybeSingle();

      if (orderErr || !orderRow) {
        return NextResponse.json({ ok: false, error: 'Order not found' }, { status: 404 });
      }

      const guard = await checkStoreGuards(orderRow.user_email, orderRow.player_id);
      if (guard.blocked) {
        return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status });
      }

      const payMethod = String(orderRow.payment_method || '').toLowerCase();
      const statusNow = String(orderRow.status || '').toLowerCase();
      if (['done', 'success', 'completed', 'processing', 'refunded'].includes(statusNow)) {
        return NextResponse.json(
          { ok: false, error: 'Order is already processed or refunded' },
          { status: 409 }
        );
      }
      if (payMethod !== 'wallet' && statusNow !== 'approved') {
        return NextResponse.json({ ok: false, error: 'Order awaits admin approval' }, { status: 403 });
      }
      if (Number(orderRow.price || 0) < 1000) {
        return NextResponse.json({ ok: false, error: 'Order price validation failed' }, { status: 400 });
      }

      originalStatus = statusNow;
      const { data: locked } = await supabase
        .from('orders')
        .update({ status: 'processing' })
        .eq('id', orderId)
        .eq('status', orderRow.status)
        .select('id')
        .maybeSingle();

      if (!locked) {
        return NextResponse.json({ ok: false, error: 'Order is already being processed' }, { status: 409 });
      }
      lockedOrderId = orderId;
    }

    const rawUser = String(body?.telegram_username || body?.player_id || '')
      .trim()
      .replace(/^@+/, '');

    if (!/^[a-zA-Z0-9_]{5,32}$/.test(rawUser)) {
      if (lockedOrderId) await supabase.from('orders').update({ status: originalStatus }).eq('id', lockedOrderId);
      return NextResponse.json(
        { ok: false, error: 'Telegram Username မမှန်ပါ (ဥပမာ - @username၊ စာလုံး ၅ လုံးအနည်းဆုံး ထည့်ပါ)' },
        { status: 400 }
      );
    }

    const parsed = parseTelegramPackage(body?.item_name || '', body?.offer_id || '');
    if (parsed.kind === 'invalid') {
      if (lockedOrderId) await supabase.from('orders').update({ status: originalStatus }).eq('id', lockedOrderId);
      return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
    }

    const idempotencyKey = normalizeIdempotencyKey(
      orderId ? `pg_tg_${orderId}` : `pg_tg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    );

    const payload =
      parsed.kind === 'stars'
        ? {
            kind: 'telegram-stars',
            product_key: 'telegram-stars',
            quantity: 1,
            params: { telegram_username: rawUser, quantity: parsed.quantity },
            idempotency_key: idempotencyKey,
          }
        : {
            kind: 'telegram-premium',
            product_key: 'telegram-premium',
            quantity: 1,
            params: { telegram_username: rawUser, months: parsed.months },
            idempotency_key: idempotencyKey,
          };

    const createRes = await bulkEpinFetch('/orders', {
      method: 'POST',
      body: payload,
      timeoutMs: 18000,
    });

    if (!createRes.ok || !createRes.data?.order) {
      if (lockedOrderId) await supabase.from('orders').update({ status: originalStatus }).eq('id', lockedOrderId);
      return NextResponse.json(
        {
          ok: false,
          code: createRes.data?.code || 'bulkepin_error',
          retry_after_seconds: createRes.retryAfterSeconds,
          error: createRes.data?.error || 'Bulk Epin Telegram Auto Top-up မအောင်မြင်ပါ',
        },
        { status: createRes.status || 502 }
      );
    }

    const createdOrder = createRes.data.order;
    const bulkOrderId = String(createdOrder.id || '');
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

    if (polled.isFailed) {
      if (lockedOrderId) await supabase.from('orders').update({ status: 'failed' }).eq('id', lockedOrderId);
      return NextResponse.json(
        { ok: false, code: polled.status, error: polled.order?.error || `Telegram order ${polled.status}` },
        { status: 502 }
      );
    }

    if (orderId && polled.isCompleted) {
      await supabase
        .from('orders')
        .update({ status: 'done', ...(bulkOrderId ? { zone_id: bulkOrderId } : {}) })
        .eq('id', orderId);
    }

    return NextResponse.json({
      ok: true,
      pending: polled.isPending,
      status: polled.status,
      kind: parsed.kind,
      orderId: bulkOrderId || 'AUTO',
      order: polled.order,
    });
  } catch (err: any) {
    if (lockedOrderId) {
      try {
        const supabase = getServiceSupabase();
        await supabase.from('orders').update({ status: originalStatus }).eq('id', lockedOrderId);
      } catch {}
    }
    return NextResponse.json({ ok: false, error: err?.message || 'Server error' }, { status: 500 });
  }
}