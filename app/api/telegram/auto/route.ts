import { NextRequest, NextResponse } from 'next/server';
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

  // 1) Stars detection (Bulk Epin range: 50 - 10,000)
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

  // 2) Premium detection (3, 6, 12 months)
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
    if (cleanName.includes('6')) {
      return { kind: 'premium' as const, months: 6 };
    }
    if (cleanName.includes('3')) {
      return { kind: 'premium' as const, months: 3 };
    }
  }

  // 3) Fallback numeric check
  const numMatch = text.replace(/,/g, '').match(/\b(\d+)\b/);
  const num = numMatch ? Number(numMatch[1]) : 0;
  if (num >= 50 && num <= 10000) {
    return { kind: 'stars' as const, quantity: num };
  }
  if (num === 3 || num === 6 || num === 12) {
    return { kind: 'premium' as const, months: num };
  }

  return {
    kind: 'invalid' as const,
    error: `Package "${itemName}" ကို Stars (50-10000) သို့မဟုတ် Premium (3/6/12 Months) အဖြစ် မခွဲနိုင်ပါ`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUser = String(body?.telegram_username || body?.player_id || '')
      .trim()
      .replace(/^@+/, '');

    if (!/^[a-zA-Z0-9_]{5,32}$/.test(rawUser)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Telegram Username မမှန်ပါ (ဥပမာ - @username၊ စာလုံး ၅ လုံးအနည်းဆုံး ထည့်ပါ)',
        },
        { status: 400 }
      );
    }

    const parsed = parseTelegramPackage(body?.item_name || '', body?.offer_id || '');
    if (parsed.kind === 'invalid') {
      return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
    }

    const idempotencyKey = normalizeIdempotencyKey(
      body?.order_id
        ? `pg_tg_${body.order_id}`
        : `pg_tg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    );

    const payload =
      parsed.kind === 'stars'
        ? {
            kind: 'telegram-stars',
            product_key: 'telegram-stars',
            quantity: 1,
            params: {
              telegram_username: rawUser,
              quantity: parsed.quantity,
            },
            idempotency_key: idempotencyKey,
          }
        : {
            kind: 'telegram-premium',
            product_key: 'telegram-premium',
            quantity: 1,
            params: {
              telegram_username: rawUser,
              months: parsed.months,
            },
            idempotency_key: idempotencyKey,
          };

    const createRes = await bulkEpinFetch('/orders', {
      method: 'POST',
      body: payload,
      timeoutMs: 18000,
    });

    if (!createRes.ok || !createRes.data?.order) {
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
      return NextResponse.json(
        {
          ok: false,
          code: polled.status,
          error: polled.order?.error || `Telegram order ${polled.status}`,
          order: polled.order,
        },
        { status: 502 }
      );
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
    return NextResponse.json(
      { ok: false, error: err?.message || 'Server error' },
      { status: 500 }
    );
  }
}