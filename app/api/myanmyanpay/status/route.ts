import { NextResponse } from 'next/server';
import { getAuthenticatedUser, getServiceSupabase } from '../../../../lib/server-supabase';
import { createMMPayClient, finalizeSuccessPayment } from '../../../../lib/mmpay';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const requestedOrderId = searchParams.get('orderId')?.trim();
    const supabase = getServiceSupabase();

    let tx: any = null;
    if (requestedOrderId) {
      const { data } = await supabase
        .from('mmpay_transactions')
        .select('*')
        .eq('order_id', requestedOrderId)
        .eq('user_email', user.email)
        .maybeSingle();
      tx = data;
    } else {
      // Restore active pending order on page reload (Compliance UX 02)
      const { data } = await supabase
        .from('mmpay_transactions')
        .select('*')
        .eq('user_email', user.email)
        .eq('status', 'PENDING')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      tx = data;
    }

    if (!tx) {
      return NextResponse.json({ ok: true, payment: null });
    }

    // If still PENDING, verify live status with MyanMyanPay as backup to webhook
    if (tx.status === 'PENDING') {
      const isExpired = new Date(tx.expires_at).getTime() <= Date.now();
      if (isExpired) {
        await supabase
          .from('mmpay_transactions')
          .update({ status: 'EXPIRED', updated_at: new Date().toISOString() })
          .eq('order_id', tx.order_id);
        tx.status = 'EXPIRED';
      } else {
        try {
          const mmpay = createMMPayClient();
          const remote = await mmpay.get({ orderId: tx.order_id });
          const remoteStatus = String(remote?.status || '').toUpperCase();

          if (remoteStatus === 'SUCCESS') {
            await finalizeSuccessPayment(tx.order_id, remote?.transactionRefId, remote?.vendor);
            tx.status = 'SUCCESS';
            tx.credited = true;
          } else if (remoteStatus === 'FAILED' || remoteStatus === 'CANCELLED' || remoteStatus === 'EXPIRED') {
            await supabase
              .from('mmpay_transactions')
              .update({ status: remoteStatus, updated_at: new Date().toISOString() })
              .eq('order_id', tx.order_id);
            tx.status = remoteStatus;
          }
        } catch {}
      }
    }

    return NextResponse.json({
      ok: true,
      payment: {
        orderId: tx.order_id,
        amount: tx.amount,
        currency: 'MMK',
        qr: tx.qr_string,
        status: tx.status,
        credited: Boolean(tx.credited),
        expiresAt: tx.expires_at,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Status check failed' }, { status: 500 });
  }
}