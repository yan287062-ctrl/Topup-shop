import { NextResponse } from 'next/server';
import { createMMPayClient, finalizeDirectOrderPayment, finalizeSuccessPayment } from '../../../../lib/mmpay';
import { getServiceSupabase } from '../../../../lib/server-supabase';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const nonce = request.headers.get('x-mmpay-nonce') || '';
    const signature = request.headers.get('x-mmpay-signature') || '';

    if (!nonce || !signature || !rawBody) {
      return NextResponse.json({ error: 'Missing webhook signature headers' }, { status: 400 });
    }

    let eventType = '';
    let verifiedTx: any = null;

    const mmpay = createMMPayClient();
    mmpay
      .onTxSuccess((tx: any) => {
        eventType = 'SUCCESS';
        verifiedTx = tx;
      })
      .onTxFail((tx: any) => {
        eventType = 'FAILED';
        verifiedTx = tx;
      })
      .onTxCancel((tx: any) => {
        eventType = 'CANCELLED';
        verifiedTx = tx;
      })
      .onTxExpire((tx: any) => {
        eventType = 'EXPIRED';
        verifiedTx = tx;
      })
      .onTxRefund((tx: any) => {
        eventType = 'REFUNDED';
        verifiedTx = tx;
      })
      .onHeartbeat((tx: any) => {
        eventType = 'HEARTBEAT';
        verifiedTx = tx;
      });

    await mmpay.listen(rawBody, nonce, signature);

    let parsed: any = verifiedTx;
    if (!parsed) {
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        parsed = null;
      }
    }

    const orderId = String(parsed?.orderId || '').trim();
    const status = String(eventType || parsed?.status || '').toUpperCase();

    if (orderId) {
      const supabase = getServiceSupabase();
      if (status === 'SUCCESS') {
        const { data: txRow } = await supabase
          .from('mmpay_transactions')
          .select('tx_type')
          .eq('order_id', orderId)
          .maybeSingle();

        if (txRow?.tx_type === 'direct_order') {
          await finalizeDirectOrderPayment(orderId, parsed?.transactionRefId, parsed?.vendor);
        } else {
          await finalizeSuccessPayment(orderId, parsed?.transactionRefId, parsed?.vendor);
        }
      } else if (['FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED'].includes(status)) {
        await supabase
          .from('mmpay_transactions')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('order_id', orderId)
          .eq('credited', false);
      }
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err: any) {
    console.error('MMQR Webhook verification failed:', err?.message || err);
    return NextResponse.json({ error: 'Verification failed' }, { status: 400 });
  }
}