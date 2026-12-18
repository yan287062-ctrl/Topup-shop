import { NextRequest, NextResponse } from 'next/server';
import {
  createJcplayOrder,
  getJcplayProductListCached,
  queryJcplayOrder,
} from '../../../../lib/jcplay';
import {
  checkStoreGuards,
  getServiceSupabase,
  isValidInternalAdmin,
} from '../../../../lib/server-supabase';

export const runtime = 'nodejs';

const ALLOWED_ORIGINS = new Set([
  'https://painggyishop.cyou',
  'https://www.painggyishop.cyou',
  'https://admin.painggyishop.cyou',
]);

function getCorsHeaders(req: NextRequest) {
  const origin = req.headers.get('origin') || '';
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://painggyishop.cyou';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-internal-secret',
  };
}

// တစ်ပြိုင်တည်း ငွေဖြည့်တာနဲ့ မတိုက်မိအောင် လက်ရှိ Balance ပေါ်ပြန်ပေါင်းအမ်းပေးမယ်
async function safeRefundWallet(
  supabaseAdmin: ReturnType<typeof getServiceSupabase>,
  cleanEmail: string,
  amount: number
) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: latest } = await supabaseAdmin
      .from('users_wallet')
      .select('balance')
      .ilike('email', cleanEmail)
      .maybeSingle();

    if (!latest) return;
    const oldBal = Number(latest.balance || 0);
    const { data: updated } = await supabaseAdmin
      .from('users_wallet')
      .update({ balance: oldBal + amount })
      .ilike('email', cleanEmail)
      .eq('balance', oldBal)
      .select('balance')
      .maybeSingle();

    if (updated) return;
  }
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders(req) });
}

export async function POST(req: NextRequest) {
  const corsHeaders = getCorsHeaders(req);
  try {
    const body = await req.json();
    const isInternalAdmin = isValidInternalAdmin(req);

    // Order Status Query Action (Admin-only via x-internal-secret)
    if (body?.action === 'query' && body?.orderId) {
      if (!isInternalAdmin) {
        return NextResponse.json(
          { ok: false, error: 'Unauthorized query' },
          { status: 403, headers: corsHeaders }
        );
      }
      const qRes = await queryJcplayOrder(String(body.orderId).trim());
      return NextResponse.json(
        { ok: qRes.status === 200, status: qRes.status, data: qRes.data },
        { status: qRes.status === 200 ? 200 : 502, headers: corsHeaders }
      );
    }

    const {
      userEmail,
      accountInfo,
      product = 'smileonecode',
      productid,
      itemName,
      sellPriceMmk,
      qty = 1,
      adminDirect = false,
    } = body;

    // BLOCK unauthorized adminDirect backdoor
    if (adminDirect && !isInternalAdmin) {
      return NextResponse.json(
        { ok: false, error: 'Forbidden: Unauthorized adminDirect request' },
        { status: 403, headers: corsHeaders }
      );
    }

    if (!userEmail || !productid) {
      return NextResponse.json(
        { ok: false, error: 'Missing required fields' },
        { status: 400, headers: corsHeaders }
      );
    }

    const cleanEmail = String(userEmail).trim().toLowerCase();
    const orderQty = Math.min(20, Math.max(1, Math.floor(Number(qty) || 1)));
    const supabaseAdmin = getServiceSupabase();

    if (!adminDirect) {
      const guard = await checkStoreGuards(cleanEmail, accountInfo);
      if (guard.blocked) {
        return NextResponse.json(
          { ok: false, error: guard.error },
          { status: guard.status, headers: corsHeaders }
        );
      }
    }

    // SERVER-SIDE PRICE VERIFICATION (getJcplayProductListCached ကို တိုက်ရိုက်သုံးလို့ Fixie Request သက်သာ)
    let totalPriceMmk = Math.max(0, Number(sellPriceMmk) || 0) * orderQty;
    if (!adminDirect) {
      const listRes = await getJcplayProductListCached(String(product));
      const rawData: any = listRes?.data;
      const prodList: any[] = Array.isArray(rawData?.data?.product)
        ? rawData.data.product
        : Array.isArray(rawData?.product)
          ? rawData.product
          : [];

      const foundProd = prodList.find((p: any) => String(p.id) === String(productid));

      if (!foundProd || !Number(foundProd.price)) {
        return NextResponse.json(
          { ok: false, error: 'Invalid product package or live price unavailable' },
          { status: 400, headers: corsHeaders }
        );
      }

      const { data: cfg } = await supabaseAdmin
        .from('game_prices')
        .select('price, base_usd')
        .eq('id', '__pricing_config__')
        .maybeSingle();

      const cfgPrice = cfg ? Number(cfg.price) : 0;
      const rateMmk = cfgPrice > 1000 ? cfgPrice : 4500;
      const unitUsd = Number(foundProd.price);
      const minServerUnitMmk = Math.ceil((unitUsd * rateMmk * 1.02) / 100) * 100;
      const clientUnitMmk = Number(sellPriceMmk) || 0;
      const safeUnitMmk = Math.max(minServerUnitMmk, clientUnitMmk);
      totalPriceMmk = safeUnitMmk * orderQty;
    }

    let currentBalance = 0;
    let newBalance = 0;

    if (!adminDirect) {
      const { data: walletRow, error: walletErr } = await supabaseAdmin
        .from('users_wallet')
        .select('balance')
        .ilike('email', cleanEmail)
        .maybeSingle();

      if (walletErr) {
        return NextResponse.json(
          { ok: false, error: 'Database Error' },
          { status: 500, headers: corsHeaders }
        );
      }
      if (!walletRow) {
        return NextResponse.json(
          { ok: false, error: 'Wallet account not found. Please top up first.' },
          { status: 400, headers: corsHeaders }
        );
      }

      currentBalance = Number(walletRow.balance || 0);
      if (currentBalance < totalPriceMmk) {
        return NextResponse.json(
          { ok: false, error: 'Insufficient wallet balance.' },
          { status: 400, headers: corsHeaders }
        );
      }

      // Atomic conditional balance deduction
      newBalance = currentBalance - totalPriceMmk;
      const { data: deducted, error: deductErr } = await supabaseAdmin
        .from('users_wallet')
        .update({ balance: newBalance })
        .ilike('email', cleanEmail)
        .eq('balance', currentBalance)
        .select('balance')
        .maybeSingle();

      if (deductErr || !deducted) {
        return NextResponse.json(
          { ok: false, error: 'Balance changed, please retry.' },
          { status: 409, headers: corsHeaders }
        );
      }
    }

    const reqId = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    let jcRes: { status: number; data: any; retryAfter: string | null };
    let createStatus = 0;

    try {
      jcRes = await createJcplayOrder({
        product,
        productid: String(productid),
        qty: orderQty,
        order_request_id: reqId,
      });
      createStatus = jcRes.status;
    } catch (jcErr: any) {
      // Network Timeout ဖြစ်ရင် JCPlay ဘက်မှာ Order ဝင်သွားနိုင်လို့ ချက်ချင်း Refund မအမ်းဘဲ processing မှတ်ထားမယ်
      const { data: pendingInsert } = await supabaseAdmin
        .from('orders')
        .insert([
          {
            game_name: 'Smile coin',
            player_id: `${accountInfo || cleanEmail} | PendingReq: ${reqId}`,
            zone_id: null,
            item_name: itemName || `SC ID ${productid}`,
            price: totalPriceMmk,
            payment_method: adminDirect ? 'admin_direct' : 'wallet',
            slip_url: null,
            status: 'processing',
            user_email: cleanEmail,
          },
        ])
        .select();

      const pendingOrderId = pendingInsert?.[0]?.id || reqId;
      if (botToken && chatId) {
        fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: `<b>SC Order Pending/Timeout (#${pendingOrderId})</b>\nReqID: <code>${reqId}</code>\nUser: ${cleanEmail}\nErr: ${jcErr.message}`,
            parse_mode: 'HTML',
          }),
        }).catch(() => {});
      }

      return NextResponse.json(
        {
          ok: false,
          pending: true,
          orderId: pendingOrderId,
          requestId: reqId,
          error: 'Supplier connection timeout. Order saved as processing — please verify before retrying.',
        },
        { status: 202, headers: corsHeaders }
      );
    }

    // 202 Pending ဖြစ်ရင် /queryorder နဲ့ ဆက်စစ်မယ်
    if (createStatus === 202) {
      for (let i = 0; i < 10; i++) {
        if (jcRes.status !== 202 && jcRes.status !== 429) break;
        const waitSec = jcRes.retryAfter ? Math.min(Number(jcRes.retryAfter), 5) : 3;
        await new Promise((r) => setTimeout(r, waitSec * 1000));
        jcRes = await queryJcplayOrder(reqId);
      }
    }

    const isSuccess =
      jcRes.status === 200 &&
      Array.isArray(jcRes.data?.codes) &&
      jcRes.data.codes.length > 0 &&
      (!jcRes.data?.status || jcRes.data.status === 200);

    if (isSuccess) {
      const codes: string[] = jcRes.data.codes;
      const codesText = codes.join('\n');

      const { data: orderInsert } = await supabaseAdmin
        .from('orders')
        .insert([
          {
            game_name: 'Smile coin',
            player_id: `${accountInfo || cleanEmail} | Code: ${codes.join(', ')}`,
            zone_id: null,
            item_name: itemName || `SC ID ${productid}`,
            price: totalPriceMmk,
            payment_method: adminDirect ? 'admin_direct' : 'wallet',
            slip_url: null,
            status: 'done',
            user_email: cleanEmail,
          },
        ])
        .select();

      const dbOrderId = orderInsert?.[0]?.id || reqId;

      if (botToken && chatId) {
        const tgText = `<b>SC Coin Auto-Order (#${dbOrderId})</b>\nUser: ${cleanEmail}\nAmount: ${totalPriceMmk.toLocaleString()} Ks\nCode: <code>${codesText}</code>`;
        fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text: tgText, parse_mode: 'HTML' }),
        }).catch(() => {});
      }

      return NextResponse.json(
        { ok: true, orderId: dbOrderId, requestId: reqId, codes, newBalance },
        { headers: corsHeaders }
      );
    }

    // 202 (သို့) မရေရာတဲ့ Server Error (409/500/503) ဖြစ်နေသေးရင် Refund မအမ်းသေးဘဲ processing သိမ်းမယ်
    const isAmbiguous =
      jcRes.status === 202 ||
      (createStatus === 202 &&
        (jcRes.status === 429 || jcRes.status === 500 || jcRes.status === 503)) ||
      createStatus === 409 ||
      createStatus === 500 ||
      createStatus === 503;

    if (isAmbiguous) {
      const { data: pendingInsert } = await supabaseAdmin
        .from('orders')
        .insert([
          {
            game_name: 'Smile coin',
            player_id: `${accountInfo || cleanEmail} | PendingReq: ${reqId}`,
            zone_id: null,
            item_name: itemName || `SC ID ${productid}`,
            price: totalPriceMmk,
            payment_method: adminDirect ? 'admin_direct' : 'wallet',
            slip_url: null,
            status: 'processing',
            user_email: cleanEmail,
          },
        ])
        .select();

      const pendingOrderId = pendingInsert?.[0]?.id || reqId;

      if (botToken && chatId) {
        fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: `<b>SC Order Pending (#${pendingOrderId})</b>\nReqID: <code>${reqId}</code>\nStatus: ${jcRes.status}\nUser: ${cleanEmail}`,
            parse_mode: 'HTML',
          }),
        }).catch(() => {});
      }

      return NextResponse.json(
        {
          ok: false,
          pending: true,
          orderId: pendingOrderId,
          requestId: reqId,
          error: 'Order is still processing by supplier. Please check status shortly.',
          detail: jcRes.data,
        },
        { status: 202, headers: corsHeaders }
      );
    }

    // တကယ် Fail (400 / 401 / 403 / 404 / 502 / 429 on create / no codes) ဖြစ်မှ Wallet Refund ပြန်အမ်းမယ်
    if (!adminDirect) {
      await safeRefundWallet(supabaseAdmin, cleanEmail, totalPriceMmk);
    }

    return NextResponse.json(
      {
        ok: false,
        error: jcRes.data?.message || 'JCPlay order failed (wallet refunded)',
        detail: jcRes.data,
      },
      { status: 502, headers: corsHeaders }
    );
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Server Error' },
      { status: 500, headers: corsHeaders }
    );
  }
}