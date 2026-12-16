import { NextResponse } from 'next/server';
import { checkStoreGuards, getAuthenticatedUser, getServiceSupabase } from '../../../../lib/server-supabase';
import { createMMPayClient } from '../../../../lib/mmpay';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ ok: false, error: 'Please sign in first.' }, { status: 401 });
    }

    const guard = await checkStoreGuards(user.email);
    if (guard.blocked) {
      return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status });
    }

    const supabase = getServiceSupabase();
    const nowIso = new Date().toISOString();

    // Compliance UX 03 & 04: Return existing active PENDING payment instead of creating spam/duplicate orders
    const { data: existing } = await supabase
      .from('mmpay_transactions')
      .select('order_id, amount, qr_string, status, expires_at, vendor_qr_ref_id')
      .eq('user_email', user.email)
      .eq('status', 'PENDING')
      .gt('expires_at', nowIso)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({
        ok: true,
        reused: true,
        payment: {
          orderId: existing.order_id,
          amount: existing.amount,
          currency: 'MMK',
          qr: existing.qr_string,
          status: existing.status,
          expiresAt: existing.expires_at,
        },
      });
    }

    // Expire any stale pending rows for this user
    await supabase
      .from('mmpay_transactions')
      .update({ status: 'EXPIRED', updated_at: nowIso })
      .eq('user_email', user.email)
      .eq('status', 'PENDING')
      .lte('expires_at', nowIso);

    const body = await request.json();
    const amount = Math.floor(Number(body?.amount || 0));

    if (!Number.isFinite(amount) || amount < 500 || amount > 5000000) {
      return NextResponse.json(
        { ok: false, error: 'Invalid amount (500 - 5,000,000 MMK).' },
        { status: 400 }
      );
    }

    const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
    const orderId = `PGW-${Date.now()}-${rand}`;

    const mmpay = createMMPayClient();
    const res = await mmpay.pay({
      orderId,
      amount,
      currency: 'MMK',
    });

    if (!res?.qr) {
      return NextResponse.json(
        { ok: false, error: res?.message || 'Failed to generate MMQR from MyanMyanPay' },
        { status: 502 }
      );
    }

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const { error: insertErr } = await supabase.from('mmpay_transactions').insert([
      {
        order_id: res.orderId || orderId,
        user_email: user.email,
        amount,
        currency: 'MMK',
        status: 'PENDING',
        qr_string: res.qr,
        vendor_qr_ref_id: res.vendorQrRefId || null,
        expires_at: expiresAt,
      },
    ]);

    if (insertErr) throw insertErr;

    return NextResponse.json({
      ok: true,
      reused: false,
      payment: {
        orderId: res.orderId || orderId,
        amount,
        currency: 'MMK',
        qr: res.qr,
        status: 'PENDING',
        expiresAt,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unable to create MMQR payment' },
      { status: 500 }
    );
  }
}