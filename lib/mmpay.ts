import { MMPaySDK } from 'mmpay-node-sdk';
import { getServiceSupabase } from './server-supabase';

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
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (botToken && chatId) {
      const msg =
        `<b>MMQR Auto Wallet Top-up</b>\n` +
        `Order: <code>${orderId}</code>\n` +
        `User: ${row.user_email}\n` +
        `Amount: ${Number(row.amount || 0).toLocaleString()} MMK\n` +
        `Vendor: ${vendor || 'MMQR'}\n` +
        `New Balance: ${Number(row.new_balance || 0).toLocaleString()} MMK`;
      fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: msg, parse_mode: 'HTML' }),
      }).catch(() => {});
    }
  }

  return row;
}