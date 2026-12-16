import { NextResponse } from 'next/server';
import { getAuthenticatedUser, getServiceSupabase } from '../../../../lib/server-supabase';
import { createMMPayClient } from '../../../../lib/mmpay';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    const body = await request.json();
    const orderId = String(body?.orderId || '').trim();
    const clientToken = String(body?.clientToken || '').trim();

    if (!orderId) {
      return NextResponse.json({ ok: false, error: 'orderId is required' }, { status: 400 });
    }
    if (!user && !clientToken) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getServiceSupabase();
    let q = supabase.from('mmpay_transactions').select('*').eq('order_id', orderId);
    if (clientToken) {
      q = q.eq('client_token', clientToken);
    } else if (user) {
      q = q.eq('user_email', user.email);
    }
    const { data: tx } = await q.maybeSingle();

    if (!tx) {
      return NextResponse.json({ ok: false, error: 'Transaction not found' }, { status: 404 });
    }

    if (tx.status === 'SUCCESS' || tx.credited) {
      return NextResponse.json({ ok: false, error: 'Payment is already completed' }, { status: 409 });
    }

    try {
      const mmpay = createMMPayClient();
      await mmpay.cancel({ orderId });
    } catch {}

    await supabase
      .from('mmpay_transactions')
      .update({ status: 'CANCELLED', updated_at: new Date().toISOString() })
      .eq('order_id', orderId);

    return NextResponse.json({ ok: true, status: 'CANCELLED' });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Cancel failed' }, { status: 500 });
  }
}