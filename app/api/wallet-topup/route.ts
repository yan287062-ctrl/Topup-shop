import { NextResponse } from 'next/server';
import { checkStoreGuards, getAuthenticatedUser, getServiceSupabase } from '../../../lib/server-supabase';

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ ok: false, error: 'ကျေးဇူးပြု၍ အကောင့်အရင် Login ဝင်ပါ။' }, { status: 401 });
    }

    const guard = await checkStoreGuards(user.email);
    if (guard.blocked) {
      return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status });
    }

    const body = await request.json();
    const amount = Math.floor(Number(body?.amount || 0));
    const slipUrl = String(body?.slip_url || '').trim();
    const methodType = String(body?.type || 'Manual Transfer').trim();
    const invoiceCode = String(body?.invoice_code || '').trim();

    if (!Number.isFinite(amount) || amount < 500 || amount > 5000000) {
      return NextResponse.json({ ok: false, error: 'ငွေပမာဏ မမှန်ကန်ပါ (500 - 5,000,000 MMK)။' }, { status: 400 });
    }
    if (!slipUrl.startsWith('http')) {
      return NextResponse.json({ ok: false, error: 'ငွေလွှဲပြေစာပုံ (Slip) မဖြစ်မနေ တင်ပေးပါ။' }, { status: 400 });
    }

    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('wallet_history')
      .insert([
        {
          email: user.email,
          amount,
          type: methodType,
          slip_url: slipUrl,
          invoice_code: invoiceCode || null,
          status: 'pending',
        },
      ])
      .select()
      .single();

    if (error) throw error;

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (botToken && chatId) {
      const telegramMessage =
        `💰 Wallet Top-up အသစ်ဝင်ပါသည်!\n\n` +
        `📧 အီးမေးလ်: ${user.email}\n` +
        `💵 ပမာဏ: ${amount.toLocaleString()} MMK\n` +
        `💳 ငွေပေးချေမှု: ${methodType}\n` +
        `🧾 ပြေစာနံပါတ်: ${invoiceCode || '-'}\n\n` +
        `🖼️ ငွေလွှဲပြေစာ:\n${slipUrl}\n\n` +
        `⚡ Admin Panel တွင် ဝင်ရောက်စစ်ဆေးပါ။`;

      fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: telegramMessage }),
      }).catch(() => {});
    }

    return NextResponse.json({ ok: true, topup: data });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Top-up submit failed' }, { status: 500 });
  }
}