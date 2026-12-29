import { NextRequest, NextResponse } from 'next/server';
import {
  bulkEpinFetch,
  extractBulkEpinCodes,
  verifyBulkEpinSignature,
} from '../../../../lib/bulkepin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-bulkepin-signature');
    const eventHeader = req.headers.get('x-bulkepin-event') || '';
    const eventId = req.headers.get('x-bulkepin-event-id') || '';

    if (!verifyBulkEpinSignature(rawBody, signature)) {
      return NextResponse.json({ ok: false, error: 'Invalid signature' }, { status: 401 });
    }

    let payload: any = {};
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
    }

    const event = String(payload?.event || eventHeader);
    if (event === 'webhook.test' || event === 'order.created') {
      return NextResponse.json({ ok: true, received: event, event_id: eventId });
    }

    // Fetch latest order details from GET /orders/{id} per Bulk Epin webhook spec
    const orderId = String(payload?.data?.order?.id || '').trim();
    if (event === 'order.status_changed' && orderId) {
      const latest = await bulkEpinFetch(`/orders/${encodeURIComponent(orderId)}`, {
        timeoutMs: 8000,
      });
      const order = latest.ok && latest.data?.order ? latest.data.order : payload?.data?.order;
      const status = String(order?.status || '').toLowerCase();
      const codes = status === 'completed' ? extractBulkEpinCodes(order) : [];

      const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
      const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
      if (botToken && chatId && ['completed', 'failed', 'cancelled', 'refunded'].includes(status)) {
        const msg =
          `🔔 <b>Bulk Epin Webhook (${status.toUpperCase()})</b>\n` +
          `🆔 Order: <code>${orderId}</code>\n` +
          `📦 Item: ${order?.title || order?.product_key || '-'}\n` +
          `💵 Total: $${Number(order?.total_usd || 0).toFixed(4)}\n` +
          (codes.length > 0 ? `🎟️ Codes: <code>${codes.join(' | ')}</code>\n` : '') +
          (order?.error ? `❌ Error: <code>${order.error}</code>` : '');

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text: msg, parse_mode: 'HTML' }),
        }).catch(() => {});
      }
    }

    return NextResponse.json({ ok: true, received: event, event_id: eventId });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Webhook error' }, { status: 500 });
  }
}