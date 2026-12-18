import { NextResponse } from 'next/server';
import { getAuthenticatedUser, getServiceSupabase } from '../../../../lib/server-supabase';
import { createMMPayClient, finalizeDirectOrderPayment, finalizeSuccessPayment } from '../../../../lib/mmpay';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    const { searchParams } = new URL(request.url);
    const requestedOrderId = searchParams.get('orderId')?.trim();
    const clientToken = searchParams.get('clientToken')?.trim();
    const txTypeFilter = searchParams.get('txType')?.trim();
    const supabase = getServiceSupabase();

    if (!user && !(requestedOrderId && clientToken)) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    let tx: any = null;
    if (requestedOrderId) {
      let q = supabase.from('mmpay_transactions').select('*').eq('order_id', requestedOrderId);
      if (clientToken) {
        q = q.eq('client_token', clientToken);
      } else if (user) {
        q = q.eq('user_email', user.email);
      }
      const { data } = await q.maybeSingle();
      tx = data;
    } else if (user) {
      let q = supabase
        .from('mmpay_transactions')
        .select('*')
        .eq('user_email', user.email)
        .eq('status', 'PENDING')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1);
      if (txTypeFilter) {
        q = q.eq('tx_type', txTypeFilter);
      }
      const { data } = await q.maybeSingle();
      tx = data;
    }

    if (!tx) {
      return NextResponse.json({ ok: true, payment: null });
    }

    let fulfillmentResult = tx.fulfillment_result || null;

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
            if (tx.tx_type === 'direct_order') {
              const res = await finalizeDirectOrderPayment(tx.order_id, remote?.transactionRefId, remote?.vendor);
              fulfillmentResult = res?.fulfillmentResult || fulfillmentResult;
            } else {
              await finalizeSuccessPayment(tx.order_id, remote?.transactionRefId, remote?.vendor);
            }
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

    const fee = Number(tx.fee || 0);
    const totalAmount = Number(tx.total_amount || Number(tx.amount) + fee);

    return NextResponse.json({
      ok: true,
      payment: {
        orderId: tx.order_id,
        txType: tx.tx_type || 'wallet',
        amount: tx.amount,
        fee,
        totalAmount,
        currency: 'MMK',
        qr: tx.qr_string,
        status: tx.status,
        credited: Boolean(tx.credited),
        expiresAt: tx.expires_at,
        clientToken: tx.client_token || undefined,
        fulfillmentResult,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Status check failed' }, { status: 500 });
  }
}