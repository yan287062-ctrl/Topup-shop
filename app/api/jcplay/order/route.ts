import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  createJcplayOrder,
  queryJcplayOrder,
} from '../../../../lib/jcplay';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

const BOT_TOKEN = '8916421457:AAHfALcMnORdMSoGc0gpEXEKzNqqLmPWvN0';
const CHAT_ID = '1934339791';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Order Status Query Action
    if (body?.action === 'query' && body?.orderId) {
      const qRes = await queryJcplayOrder(String(body.orderId).trim());
      return NextResponse.json(
        {
          ok: qRes.status === 200,
          status: qRes.status,
          data: qRes.data,
        },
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

    if (!userEmail || !productid || (!adminDirect && !sellPriceMmk)) {
      return NextResponse.json(
        { ok: false, error: 'အချက်အလက် မပြည့်စုံပါ။' },
        { status: 400, headers: corsHeaders }
      );
    }

    const cleanEmail = String(userEmail).trim();
    const orderQty = Math.max(1, Number(qty) || 1);
    const totalPriceMmk = (Number(sellPriceMmk) || 0) * orderQty;

    let currentBalance = 0;
    let newBalance = 0;

    // Admin Direct Order မဟုတ်မှသာ Users Wallet စစ်ဆေးပြီး ငွေဖြတ်မည်
    if (!adminDirect) {
      const { data: walletList, error: walletErr } = await supabaseAdmin
        .from('users_wallet')
        .select('balance')
        .ilike('email', cleanEmail);

      if (walletErr) {
        return NextResponse.json(
          { ok: false, error: 'Database Error: ' + walletErr.message },
          { status: 500, headers: corsHeaders }
        );
      }

      if (!walletList || walletList.length === 0) {
        return NextResponse.json(
          { ok: false, error: 'Wallet အကောင့် မတွေ့ပါ။ ငွေအရင်ဖြည့်ပါ။' },
          { status: 400, headers: corsHeaders }
        );
      }

      currentBalance = Number(walletList[0].balance || 0);
      if (currentBalance < totalPriceMmk) {
        return NextResponse.json(
          { ok: false, error: 'သင့် Wallet တွင် ငွေလုံလောက်မှု မရှိပါ။' },
          { status: 400, headers: corsHeaders }
        );
      }

      newBalance = currentBalance - totalPriceMmk;
      const { error: deductErr } = await supabaseAdmin
        .from('users_wallet')
        .update({ balance: newBalance })
        .ilike('email', cleanEmail);

      if (deductErr) {
        return NextResponse.json(
          { ok: false, error: 'ငွေဖြတ်ရာတွင် အမှားဖြစ်နေပါသည်: ' + deductErr.message },
          { status: 500, headers: corsHeaders }
        );
      }
    }

    // JCPlay API မှ Code ဝယ်ယူခြင်း
    const reqId = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let jcRes = await createJcplayOrder({
      product,
      productid: String(productid),
      qty: orderQty,
      order_request_id: reqId,
    });

    for (let i = 0; i < 10; i++) {
      if (jcRes.status !== 202 && jcRes.status !== 429) break;
      const waitSec = jcRes.retryAfter ? Math.min(Number(jcRes.retryAfter), 5) : 3;
      await new Promise((r) => setTimeout(r, waitSec * 1000));
      jcRes = await queryJcplayOrder(reqId);
    }

    // JCPlay မအောင်မြင်ပါက Wallet ငွေပြန်အမ်းခြင်း (Auto Refund)
    if (jcRes.status !== 200 || !jcRes.data?.codes?.length) {
      if (!adminDirect) {
        await supabaseAdmin
          .from('users_wallet')
          .update({ balance: currentBalance })
          .ilike('email', cleanEmail);
      }

      return NextResponse.json(
        {
          ok: false,
          error:
            jcRes.data?.message ||
            (adminDirect
              ? 'JCPlay မှ Code ထုတ်ယူ၍ မရပါ။'
              : 'JCPlay မှ Code ထုတ်ယူ၍ မရပါ (Wallet ငွေပြန်အမ်းပြီးပါပြီ)။'),
          detail: jcRes.data,
        },
        { status: 502, headers: corsHeaders }
      );
    }

    const codes: string[] = jcRes.data.codes;
    const codesText = codes.join('\n');
    const costUsd = Number(jcRes.data.price || 0);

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
          status: 'completed',
          user_email: cleanEmail,
        },
      ])
      .select();

    const dbOrderId = orderInsert?.[0]?.id || reqId;

    const tgText =
      `✅ <b>SC Coin Auto-Order အောင်မြင်ပါသည် (#${dbOrderId})</b>\n\n` +
      `👤 <b>ဝယ်သူ:</b> ${cleanEmail}\n` +
      `📦 <b>Package:</b> ${itemName || productid} (x${orderQty})\n` +
      `💵 <b>ရောင်းဈေး:</b> ${totalPriceMmk.toLocaleString()} Ks\n` +
      `📉 <b>အရင်း (USD):</b> $${costUsd}\n` +
      `🎟️ <b>Code:</b> <code>${codesText}</code>`;

    fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: tgText,
        parse_mode: 'HTML',
      }),
    }).catch(() => {});

    return NextResponse.json(
      {
        ok: true,
        orderId: dbOrderId,
        requestId: reqId,
        codes,
        newBalance,
      },
      { headers: corsHeaders }
    );
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Server Error' },
      { status: 500, headers: corsHeaders }
    );
  }
}