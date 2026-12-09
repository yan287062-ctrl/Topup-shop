import { NextRequest, NextResponse } from 'next/server';

const BASE_URL = 'https://api.fzr.cards';

function parseTelegramPackage(itemName: string, offerId?: string) {
  const text = `${String(itemName || '')} ${String(offerId || '')}`.toLowerCase().trim();
  const cleanName = String(itemName || '').toLowerCase().trim();

  // 1) Stars detection (e.g. "50 Stars", "1,000 Star", "500 Telegram Stars")
  if (cleanName.includes('star') || cleanName.includes('⭐')) {
    const match = cleanName.replace(/,/g, '').match(/(\d+)/);
    const quantity = match ? Number(match[1]) : 0;
    if (quantity >= 50 && quantity <= 100000) {
      return { kind: 'stars' as const, quantity };
    }
    return {
      kind: 'invalid' as const,
      error: 'Telegram Stars ပမာဏသည် 50 မှ 100,000 အတွင်း ဖြစ်ရပါမည်',
    };
  }

  // 2) Premium detection (3, 6, 12 months / 1 year / 3m, 6m, 12m / မြန်မာလ)
  if (
    cleanName.includes('premium') ||
    cleanName.includes('month') ||
    cleanName.includes('year') ||
    cleanName.includes('လ') ||
    cleanName.includes('နှစ်') ||
    /\b(3|6|12)\s*m\b/.test(cleanName) ||
    /\b1\s*y\b/.test(cleanName)
  ) {
    if (cleanName.includes('12') || cleanName.includes('year') || cleanName.includes('နှစ်') || /\b1\s*y\b/.test(cleanName)) {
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
  if (num >= 50 && num <= 100000) {
    return { kind: 'stars' as const, quantity: num };
  }
  if (num === 3 || num === 6 || num === 12) {
    return { kind: 'premium' as const, months: num };
  }

  return {
    kind: 'invalid' as const,
    error: `Package "${itemName}" ကို Stars (50-100000) သို့မဟုတ် Premium (3/6/12 Months) အဖြစ် မခွဲနိုင်ပါ`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.FAZERCARDS_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { ok: false, error: 'Server တွင် FAZERCARDS_API_KEY မထည့်ရသေးပါ' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const rawUser = String(body?.telegram_username || body?.player_id || '')
      .trim()
      .replace(/^@+/, '');

    if (!/^[a-zA-Z0-9_]{5,32}$/.test(rawUser)) {
      return NextResponse.json(
        { ok: false, error: 'Telegram Username မမှန်ပါ (ဥပမာ - @username၊ စာလုံး ၅ လုံးအနည်းဆုံး ထည့်ပါ)' },
        { status: 400 }
      );
    }

    const parsed = parseTelegramPackage(body?.item_name || '', body?.offer_id || '');
    if (parsed.kind === 'invalid') {
      return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
    }

    const endpoint =
      parsed.kind === 'stars'
        ? `${BASE_URL}/api/v2/telegram/stars/buy`
        : `${BASE_URL}/api/v2/telegram/premium/buy`;

    const payload =
      parsed.kind === 'stars'
        ? { telegram_username: `@${rawUser}`, quantity: parsed.quantity }
        : { telegram_username: `@${rawUser}`, months: parsed.months };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.ok) {
      return NextResponse.json(
        {
          ok: false,
          code: data?.code || 'fazercards_error',
          error: data?.error || 'FazerCards Auto Top-up မအောင်မြင်ပါ',
        },
        { status: res.status || 502 }
      );
    }

    const orderObj = data.order || {};
    const providerOrderId = String(orderObj.public_id || orderObj.order_id || orderObj.id || 'AUTO');

    return NextResponse.json({
      ok: true,
      kind: parsed.kind,
      orderId: providerOrderId,
      order: orderObj,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Server error' },
      { status: 500 }
    );
  }
}