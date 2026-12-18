import { NextRequest } from 'next/server';
import { MMPaySDK } from 'mmpay-node-sdk';
import { getServiceSupabase } from './server-supabase';
import { createJcplayOrder, queryJcplayOrder } from './jcplay';
import { POST as executeFzrOrder } from '../app/api/order/route';
import { POST as executeTelegramOrder } from '../app/api/telegram/auto/route';

export function createMMPayClient() {
  const appId = process.env.MYANMYANPAY_APP_ID;
  const publishableKey = process.env.MYANMYANPAY_PUBLISHABLE_KEY;
  const secretKey = process.env.MYANMYANPAY_SECRET_KEY;
  const apiBaseUrl = process.env.MYANMYANPAY_API_BASE_URL || 'https://ezapi.myanmyanpay.com';

  if (!appId || !publishableKey || !secretKey) {
    throw new Error('Missing MyanMyanPay credentials in environment variables');
  }

  return new MMPaySDK({
    appId,
    publishableKey,
    secretKey,
    apiBaseUrl,
  });
}

async function notifyAdminTelegram(htmlText: string) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: htmlText, parse_mode: 'HTML' }),
    });
  } catch {}
}

export async function finalizeSuccessPayment(
  orderId: string,
  transactionRefId?: string,
  vendor?: string
) {
  const supabase = getServiceSupabase();
  const { data, error } = await supabase.rpc('complete_mmpay_topup', {
    p_order_id: orderId,
    p_tx_ref_id: transactionRefId || null,
    p_vendor: vendor || null,
  });

  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;

  if (row?.credited_now) {
    const msg =
      `<b>⚡ MMQR Auto Wallet Top-up</b>\n` +
      `Order: <code>${orderId}</code>\n` +
      `User: ${row.user_email}\n` +
      `Credited: ${Number(row.amount || 0).toLocaleString()} MMK\n` +
      `Vendor: ${vendor || 'MMQR'}\n` +
      `New Balance: ${Number(row.new_balance || 0).toLocaleString()} MMK`;
    notifyAdminTelegram(msg);
  }

  return row;
}

export async function finalizeDirectOrderPayment(
  mmpayOrderId: string,
  transactionRefId?: string,
  vendor?: string
) {
  const supabase = getServiceSupabase();
  const { data, error } = await supabase.rpc('claim_mmpay_direct_order', {
    p_order_id: mmpayOrderId,
    p_tx_ref_id: transactionRefId || null,
    p_vendor: vendor || null,
  });

  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;

  if (!row) return null;
  if (!row.claimed_now) {
    return {
      claimedNow: false,
      dbOrderId: row.db_order_id,
      fulfillmentResult: row.fulfillment_result || null,
    };
  }

  const payload = row.order_payload || {};
  const isManualOnly = Boolean(payload.is_manual_only);
  const isTelegram = Boolean(payload.is_telegram);
  const isGiftCard = Boolean(payload.is_gift_card);
  const isSmileCoin =
    Boolean(payload.is_smile_coin) ||
    String(payload.category_id || '').toLowerCase() === 'smileonecode' ||
    String(payload.category_id || '').toLowerCase() === 'smilecoin';

  const slipRef = `MMQR:${transactionRefId || mmpayOrderId}`;
  const basePlayerId = payload.saved_player_id || payload.player_id || row.user_email || 'MMQR-Customer';

  const { data: insertedOrder, error: insertErr } = await supabase
    .from('orders')
    .insert([
      {
        game_name: payload.game_name || (isSmileCoin ? 'Smile coin' : 'Game Top-up'),
        player_id: basePlayerId,
        zone_id: payload.zone_id || null,
        item_name: payload.item_name || '',
        price: Number(row.amount || payload.item_price || 0),
        payment_method: 'mmqr',
        slip_url: slipRef,
        status: isManualOnly ? 'pending' : 'approved',
        user_email: row.user_email || payload.user_email || null,
      },
    ])
    .select('id')
    .single();

  if (insertErr || !insertedOrder?.id) {
    const failResult = {
      status: 'error',
      note: 'ငွေလက်ခံရရှိပြီးပါပြီ — Admin မှ စစ်ဆေးဖြည့်သွင်းပေးပါမည်။',
      error: insertErr?.message || 'Failed to record order',
    };
    await supabase
      .from('mmpay_transactions')
      .update({ fulfillment_result: failResult, updated_at: new Date().toISOString() })
      .eq('order_id', mmpayOrderId);
    return { claimedNow: true, dbOrderId: null, fulfillmentResult: failResult };
  }

  const dbOrderId = insertedOrder.id;
  const paidTotalMmk = Number(row.amount || 0) + Number(row.fee || 0);
  let fulfillmentResult: any = {
    status: 'pending',
    dbOrderId,
    codes: [] as string[],
    providerRef: '',
    note: '⏳ MMQR ငွေပေးချေမှု အောင်မြင်ပါပြီ — Admin မှ မိနစ်ပိုင်းအတွင်း ဖြည့်သွင်းပေးပါမည်။',
  };

  if (isSmileCoin) {
    // ==================== JCPLAY SMILE COIN AUTO CODE VIA MMQR ====================
    const reqId = `mmqr-${mmpayOrderId}`;
    const jcProduct = String(payload.jc_product || 'smileonecode').trim();
    const jcProductId = String(payload.offer_id || '').trim();
    const jcQty = Math.min(20, Math.max(1, Math.floor(Number(payload.qty) || 1)));

    try {
      let jcRes = await createJcplayOrder({
        product: jcProduct,
        productid: jcProductId,
        qty: jcQty,
        order_request_id: reqId,
      });
      const createStatus = jcRes.status;

      if (createStatus === 202) {
        for (let i = 0; i < 8; i++) {
          if (jcRes.status !== 202 && jcRes.status !== 429) break;
          const waitSec = jcRes.retryAfter ? Math.min(Number(jcRes.retryAfter), 4) : 3;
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
        const providerRef = String(jcRes.data?.order_id || reqId);

        await supabase
          .from('orders')
          .update({
            status: 'done',
            player_id: `${basePlayerId} | Code: ${codes.join(', ')}`,
            zone_id: codes.join(' | '),
          })
          .eq('id', dbOrderId);

        fulfillmentResult = {
          status: 'done',
          dbOrderId,
          providerRef,
          requestId: reqId,
          codes,
          note: '⚡ MMQR ငွေပေးချေမှု အောင်မြင်ပါပြီ! သင့် Smile Coin Code ကို အောက်တွင် Copy ကူးယူနိုင်ပါပြီ။',
        };

        await notifyAdminTelegram(
          `🧾 <b>MMQR SMILE COIN AUTO-CODE (SUCCESS)</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `🆔 <b>Order ID :</b> <code>#${dbOrderId}</code>\n` +
            `🔗 <b>MMQR Ref :</b> <code>${transactionRefId || mmpayOrderId}</code>\n` +
            `🔗 <b>JCPlay ID :</b> <code>${providerRef}</code>\n` +
            `📦 <b>Package :</b> ${payload.item_name} (x${jcQty})\n` +
            `👤 <b>Customer :</b> ${row.user_email || basePlayerId}\n` +
            `💰 <b>Paid :</b> ${paidTotalMmk.toLocaleString()} MMK (${vendor || 'MMQR'})\n` +
            `🎟️ <b>Code :</b> <code>${codes.join('\n')}</code>\n` +
            `✅ <b>Status : COMPLETED</b>`
        );
      } else {
        const isAmbiguous =
          jcRes.status === 202 ||
          (createStatus === 202 &&
            (jcRes.status === 429 || jcRes.status === 500 || jcRes.status === 503)) ||
          createStatus === 409 ||
          createStatus === 500 ||
          createStatus === 503;

        if (isAmbiguous) {
          await supabase
            .from('orders')
            .update({
              status: 'processing',
              player_id: `${basePlayerId} | PendingReq: ${reqId}`,
            })
            .eq('id', dbOrderId);

          fulfillmentResult = {
            status: 'processing',
            dbOrderId,
            requestId: reqId,
            codes: [],
            note: `✅ MMQR ငွေပေးချေမှု အောင်မြင်ပါပြီ — Supplier ဘက်မှ Code ထုတ်ပေးနေဆဲဖြစ်ပါသည် (Order #${dbOrderId})။ ခဏအကြာ Order History တွင် ပြန်ကြည့်နိုင်ပြီး မရောက်ပါက Admin ထံ ဆက်သွယ်ပေးပါ။`,
          };

          await notifyAdminTelegram(
            `⏳ <b>MMQR SMILE COIN PENDING (QUERY NEEDED)</b>\n` +
              `🆔 <b>Order ID :</b> <code>#${dbOrderId}</code>\n` +
              `🔗 <b>ReqID :</b> <code>${reqId}</code>\n` +
              `🔗 <b>MMQR Ref :</b> <code>${transactionRefId || mmpayOrderId}</code>\n` +
              `📦 <b>Package :</b> ${payload.item_name}\n` +
              `💰 <b>Paid :</b> ${paidTotalMmk.toLocaleString()} MMK\n` +
              `📡 <b>JCPlay Status :</b> <code>${jcRes.status}</code>`
          );
        } else {
          const errMsg = jcRes.data?.message || `HTTP ${jcRes.status}`;
          await supabase.from('orders').update({ status: 'pending' }).eq('id', dbOrderId);

          fulfillmentResult = {
            status: 'pending_manual',
            dbOrderId,
            requestId: reqId,
            codes: [],
            error: errMsg,
            note: `✅ MMQR ငွေပေးချေမှု အောင်မြင်ပါပြီ (Order #${dbOrderId}) — Auto Code ခေတ္တနှောင့်နှေးနေ၍ Admin မှ ချက်ချင်း ထုတ်ပေးပါမည်။`,
          };

          await notifyAdminTelegram(
            `⚠️ <b>PAID VIA MMQR — SMILE COIN API FAILED</b>\n` +
              `🆔 <b>Order ID :</b> <code>#${dbOrderId}</code>\n` +
              `🔗 <b>MMQR Ref :</b> <code>${transactionRefId || mmpayOrderId}</code>\n` +
              `📦 <b>Package :</b> ${payload.item_name} (ID: ${jcProductId})\n` +
              `👤 <b>Customer :</b> ${row.user_email || basePlayerId}\n` +
              `💰 <b>Paid :</b> ${paidTotalMmk.toLocaleString()} MMK\n` +
              `❌ <b>JCPlay Error :</b> <code>${errMsg}</code>\n` +
              `⚡ Admin Panel တွင် ဝင်ရောက်စစ်ဆေးပေးပါ။`
          );
        }
      }
    } catch (err: any) {
      await supabase
        .from('orders')
        .update({
          status: 'processing',
          player_id: `${basePlayerId} | PendingReq: ${reqId}`,
        })
        .eq('id', dbOrderId);

      fulfillmentResult = {
        status: 'processing',
        dbOrderId,
        requestId: reqId,
        codes: [],
        error: err?.message || 'JCPlay connection timeout',
        note: `✅ MMQR ငွေပေးချေမှု အောင်မြင်ပါပြီ (Order #${dbOrderId}) — Admin မှ စစ်ဆေးပြီး Code ပို့ပေးပါမည်။`,
      };

      await notifyAdminTelegram(
        `⚠️ <b>MMQR SMILE COIN TIMEOUT (CHECK BEFORE RETRY)</b>\n` +
          `🆔 <b>Order ID :</b> <code>#${dbOrderId}</code>\n` +
          `🔗 <b>ReqID :</b> <code>${reqId}</code>\n` +
          `💰 <b>Paid :</b> ${paidTotalMmk.toLocaleString()} MMK\n` +
          `❌ <b>Error :</b> <code>${err?.message || 'Timeout'}</code>`
      );
    }
  } else if (!isManualOnly) {
    try {
      let apiRes: Response;
      if (isTelegram) {
        apiRes = await executeTelegramOrder(
          new NextRequest('http://internal/api/telegram/auto', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              order_id: dbOrderId,
              telegram_username: payload.saved_player_id || payload.player_id,
              item_name: payload.item_name,
              offer_id: payload.offer_id,
            }),
          })
        );
      } else {
        apiRes = await executeFzrOrder(
          new NextRequest('http://internal/api/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              order_id: dbOrderId,
              kind: isGiftCard ? 'giftcard' : 'topup',
              category_id: payload.category_id,
              card_id: isGiftCard ? payload.offer_id : undefined,
              offer_id: payload.offer_id,
              quantity: 1,
              player_id: payload.player_id,
              zone_id: payload.zone_id || '',
              extra: payload.extra || '',
            }),
          })
        );
      }

      const apiJson: any = await apiRes.json().catch(() => null);
      const ok = apiRes.ok && Boolean(apiJson?.ok || apiJson?.success);

      if (ok) {
        const providerRef = String(
          apiJson?.orderId ||
            apiJson?.provider_order_id ||
            apiJson?.order?.public_id ||
            apiJson?.order?.id ||
            ''
        );
        const codes: string[] = Array.isArray(apiJson?.codes)
          ? apiJson.codes.filter((c: any) => typeof c === 'string' && c.trim())
          : [];

        await supabase
          .from('orders')
          .update({
            status: 'done',
            ...(codes.length > 0
              ? { zone_id: codes.join(' | ') }
              : isTelegram && providerRef
                ? { zone_id: providerRef }
                : {}),
          })
          .eq('id', dbOrderId);

        fulfillmentResult = {
          status: 'done',
          dbOrderId,
          providerRef,
          codes,
          note: providerRef
            ? `⚡ MMQR Auto စနစ်ဖြင့် အောင်မြင်စွာ ဖြည့်သွင်းပြီးပါပြီ! (Ref: ${providerRef})`
            : '⚡ MMQR Auto စနစ်ဖြင့် စက္ကန့်ပိုင်းအတွင်း အောင်မြင်စွာ ဖြည့်သွင်းပြီးပါပြီ!',
        };

        await notifyAdminTelegram(
          `🧾 <b>DIRECT MMQR AUTO ORDER (SUCCESS)</b>\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `🆔 <b>Order ID :</b> <code>#${dbOrderId}</code>\n` +
            `🔗 <b>MMQR Ref :</b> <code>${transactionRefId || mmpayOrderId}</code>\n` +
            (providerRef ? `🔗 <b>API Ref :</b> <code>${providerRef}</code>\n` : '') +
            `🎮 <b>Product :</b> ${payload.game_name}\n` +
            `📦 <b>Package :</b> ${payload.item_name}\n` +
            `👤 <b>Account :</b> <code>${payload.target_account || payload.player_id}</code>\n` +
            `💰 <b>Paid :</b> ${paidTotalMmk.toLocaleString()} MMK (${vendor || 'MMQR'})\n` +
            `✅ <b>Status : COMPLETED</b>`
        );
      } else {
        const errMsg = apiJson?.error || apiJson?.message || `HTTP ${apiRes.status}`;
        await supabase.from('orders').update({ status: 'pending' }).eq('id', dbOrderId);
        fulfillmentResult = {
          status: 'pending_manual',
          dbOrderId,
          codes: [],
          providerRef: '',
          error: errMsg,
          note: '✅ MMQR ငွေပေးချေမှု အောင်မြင်ပါပြီ — Auto API ခေတ္တနှောင့်နှေးနေ၍ Admin မှ ချက်ချင်း ဖြည့်သွင်းပေးပါမည်။',
        };

        await notifyAdminTelegram(
          `⚠️ <b>PAID VIA MMQR — AUTO API FAILED (MANUAL NEEDED)</b>\n` +
            `🆔 <b>Order ID :</b> <code>#${dbOrderId}</code>\n` +
            `🔗 <b>MMQR Ref :</b> <code>${transactionRefId || mmpayOrderId}</code>\n` +
            `🎮 <b>Product :</b> ${payload.game_name} — ${payload.item_name}\n` +
            `👤 <b>Account :</b> <code>${payload.target_account || payload.player_id}</code>\n` +
            `💰 <b>Paid :</b> ${paidTotalMmk.toLocaleString()} MMK\n` +
            `❌ <b>API Error :</b> <code>${errMsg}</code>\n` +
            `⚡ Admin Panel တွင် ဝင်ရောက်ဖြည့်သွင်းပေးပါ။`
        );
      }
    } catch (err: any) {
      await supabase.from('orders').update({ status: 'pending' }).eq('id', dbOrderId);
      fulfillmentResult = {
        status: 'pending_manual',
        dbOrderId,
        codes: [],
        error: err?.message || 'Fulfillment error',
        note: '✅ MMQR ငွေပေးချေမှု အောင်မြင်ပါပြီ — Admin မှ မိနစ်ပိုင်းအတွင်း စစ်ဆေးဖြည့်သွင်းပေးပါမည်။',
      };
    }
  } else {
    await notifyAdminTelegram(
      `💰 <b>PAID DIRECT MMQR ORDER (MANUAL SERVICE)</b>\n` +
        `🆔 <b>Order ID :</b> <code>#${dbOrderId}</code>\n` +
        `🔗 <b>MMQR Ref :</b> <code>${transactionRefId || mmpayOrderId}</code>\n` +
        `🎮 <b>Product :</b> ${payload.game_name}\n` +
        `📦 <b>Package :</b> ${payload.item_name}\n` +
        `👤 <b>Account :</b> <code>${payload.target_account || payload.player_id}</code>\n` +
        `💰 <b>Paid :</b> ${paidTotalMmk.toLocaleString()} MMK\n` +
        `✅ <i>ငွေဝင်ပြီးသားဖြစ်ပါသည် — Admin Panel တွင် ဖြည့်သွင်းပေးပါ။</i>`
    );
  }

  await supabase
    .from('mmpay_transactions')
    .update({
      db_order_id: String(dbOrderId),
      fulfillment_result: fulfillmentResult,
      updated_at: new Date().toISOString(),
    })
    .eq('order_id', mmpayOrderId);

  return { claimedNow: true, dbOrderId, fulfillmentResult };
}