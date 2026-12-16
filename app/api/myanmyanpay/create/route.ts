import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { checkStoreGuards, getAuthenticatedUser, getServiceSupabase } from '../../../../lib/server-supabase';
import { createMMPayClient } from '../../../../lib/mmpay';
import { calculateMmqrFee } from '../../../../lib/mmpay-config';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const txType = body?.txType === 'direct_order' ? 'direct_order' : 'wallet';
    const user = await getAuthenticatedUser(request);
    const supabase = getServiceSupabase();
    const nowIso = new Date().toISOString();

    if (txType === 'wallet') {
      if (!user) {
        return NextResponse.json({ ok: false, error: 'Please sign in first.' }, { status: 401 });
      }

      const guard = await checkStoreGuards(user.email);
      if (guard.blocked) {
        return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status });
      }

      const { data: existing } = await supabase
        .from('mmpay_transactions')
        .select('order_id, amount, fee, total_amount, qr_string, status, expires_at, client_token')
        .eq('user_email', user.email)
        .eq('tx_type', 'wallet')
        .eq('status', 'PENDING')
        .gt('expires_at', nowIso)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing) {
        const existingFee = Number(existing.fee || 0);
        const existingTotal = Number(existing.total_amount || Number(existing.amount) + existingFee);
        return NextResponse.json({
          ok: true,
          reused: true,
          payment: {
            orderId: existing.order_id,
            txType: 'wallet',
            amount: existing.amount,
            fee: existingFee,
            totalAmount: existingTotal,
            currency: 'MMK',
            qr: existing.qr_string,
            status: existing.status,
            expiresAt: existing.expires_at,
            clientToken: existing.client_token || undefined,
          },
        });
      }

      await supabase
        .from('mmpay_transactions')
        .update({ status: 'EXPIRED', updated_at: nowIso })
        .eq('user_email', user.email)
        .eq('tx_type', 'wallet')
        .eq('status', 'PENDING')
        .lte('expires_at', nowIso);

      const baseAmount = Math.floor(Number(body?.amount || 0));
      if (!Number.isFinite(baseAmount) || baseAmount < 500 || baseAmount > 5000000) {
        return NextResponse.json(
          { ok: false, error: 'Invalid amount (500 - 5,000,000 MMK).' },
          { status: 400 }
        );
      }

      const fee = calculateMmqrFee(baseAmount);
      const totalAmount = baseAmount + fee;
      const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
      const orderId = `PGW-${Date.now()}-${rand}`;
      const clientToken = crypto.randomUUID();

      const mmpay = createMMPayClient();
      const res = await mmpay.pay({
        orderId,
        amount: totalAmount,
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
          tx_type: 'wallet',
          amount: baseAmount,
          fee,
          total_amount: totalAmount,
          currency: 'MMK',
          status: 'PENDING',
          qr_string: res.qr,
          vendor_qr_ref_id: res.vendorQrRefId || null,
          client_token: clientToken,
          expires_at: expiresAt,
        },
      ]);

      if (insertErr) throw insertErr;

      return NextResponse.json({
        ok: true,
        reused: false,
        payment: {
          orderId: res.orderId || orderId,
          txType: 'wallet',
          amount: baseAmount,
          fee,
          totalAmount,
          currency: 'MMK',
          qr: res.qr,
          status: 'PENDING',
          expiresAt,
          clientToken,
        },
      });
    }

    const order = body?.order || {};
    const categoryId = String(order.category_id || '').trim();
    const offerId = String(order.offer_id || '').trim();
    const gameName = String(order.game_name || '').trim();
    const itemName = String(order.item_name || '').trim();
    const playerId = String(order.player_id || '').trim();
    const effectiveEmail = user?.email || (order.user_email ? String(order.user_email).trim().toLowerCase() : null);

    if (!gameName || !itemName || !playerId) {
      return NextResponse.json({ ok: false, error: 'Missing required game order details.' }, { status: 400 });
    }

    const guard = await checkStoreGuards(effectiveEmail || undefined, playerId, offerId || undefined);
    if (guard.blocked) {
      return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status });
    }

    const existingToken = String(body?.clientToken || '').trim();
    if (existingToken) {
      const { data: existingDirect } = await supabase
        .from('mmpay_transactions')
        .select('order_id, amount, fee, total_amount, qr_string, status, expires_at, client_token')
        .eq('client_token', existingToken)
        .eq('tx_type', 'direct_order')
        .eq('status', 'PENDING')
        .gt('expires_at', nowIso)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingDirect) {
        const f = Number(existingDirect.fee || 0);
        return NextResponse.json({
          ok: true,
          reused: true,
          payment: {
            orderId: existingDirect.order_id,
            txType: 'direct_order',
            amount: existingDirect.amount,
            fee: f,
            totalAmount: Number(existingDirect.total_amount || Number(existingDirect.amount) + f),
            currency: 'MMK',
            qr: existingDirect.qr_string,
            status: existingDirect.status,
            expiresAt: existingDirect.expires_at,
            clientToken: existingDirect.client_token,
          },
        });
      }
    }

    let verifiedPrice = Math.floor(Number(order.item_price || 0));
    if (offerId) {
      const scopedId = categoryId ? `${categoryId}__${offerId}` : offerId;
      const { data: dbPrice } = await supabase
        .from('game_prices')
        .select('price')
        .or(`id.eq.${offerId},id.eq.${scopedId},offer_id.eq.${offerId}`)
        .limit(1)
        .maybeSingle();

      if (dbPrice?.price && Number(dbPrice.price) > 0) {
        verifiedPrice = Math.floor(Number(dbPrice.price));
      }
    }

    if (!Number.isFinite(verifiedPrice) || verifiedPrice < 500 || verifiedPrice > 5000000) {
      return NextResponse.json({ ok: false, error: 'Invalid item price (500 - 5,000,000 MMK).' }, { status: 400 });
    }

    const fee = calculateMmqrFee(verifiedPrice);
    const totalAmount = verifiedPrice + fee;
    const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
    const orderId = `PGD-${Date.now()}-${rand}`;
    const clientToken = crypto.randomUUID();

    const mmpay = createMMPayClient();
    const res = await mmpay.pay({
      orderId,
      amount: totalAmount,
      currency: 'MMK',
    });

    if (!res?.qr) {
      return NextResponse.json(
        { ok: false, error: res?.message || 'Failed to generate MMQR from MyanMyanPay' },
        { status: 502 }
      );
    }

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const orderPayload = {
      game_name: gameName,
      category_id: categoryId,
      offer_id: offerId,
      item_name: itemName,
      item_price: verifiedPrice,
      player_id: playerId,
      saved_player_id: String(order.saved_player_id || playerId),
      zone_id: String(order.zone_id || ''),
      extra: String(order.extra || ''),
      target_account: String(order.target_account || playerId),
      is_gift_card: Boolean(order.is_gift_card),
      is_telegram: Boolean(order.is_telegram),
      is_manual_only: Boolean(order.is_manual_only),
      user_email: effectiveEmail,
    };

    const { error: insertErr } = await supabase.from('mmpay_transactions').insert([
      {
        order_id: res.orderId || orderId,
        user_email: effectiveEmail,
        tx_type: 'direct_order',
        amount: verifiedPrice,
        fee,
        total_amount: totalAmount,
        currency: 'MMK',
        status: 'PENDING',
        qr_string: res.qr,
        vendor_qr_ref_id: res.vendorQrRefId || null,
        client_token: clientToken,
        order_payload: orderPayload,
        expires_at: expiresAt,
      },
    ]);

    if (insertErr) throw insertErr;

    return NextResponse.json({
      ok: true,
      reused: false,
      payment: {
        orderId: res.orderId || orderId,
        txType: 'direct_order',
        amount: verifiedPrice,
        fee,
        totalAmount,
        currency: 'MMK',
        qr: res.qr,
        status: 'PENDING',
        expiresAt,
        clientToken,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unable to create MMQR payment' },
      { status: 500 }
    );
  }
}