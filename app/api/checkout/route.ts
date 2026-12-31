import { NextResponse } from 'next/server';
import {
  checkStoreGuards,
  getAuthenticatedUser,
  getServiceSupabase,
} from '../../../lib/server-supabase';
import {
  bulkEpinFetch,
  extractBulkEpinCodes,
  normalizeIdempotencyKey,
  pollBulkEpinOrderStatus,
} from '../../../lib/bulkepin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const GIFT_CARD_CATEGORIES = new Set([
  'discord_global',
  'discord_us',
  'app_store_itunes_us',
  'netflix_us',
  'roblox_global',
  'roblox_id',
  'roblox_robux_us',
  'minecraft_minecoins',
]);

type ValidTelegramPkg =
  | { kind: 'stars'; quantity: number }
  | { kind: 'premium'; months: number };

type ParsedTelegramPkg = ValidTelegramPkg | { kind: 'invalid'; error: string };

function normalizeCategoryId(raw: string): string {
  const clean = String(raw || '').trim();
  const lower = clean.toLowerCase();
  if (lower === 'pubg_mobile' || lower === 'pubg_mobile_manual') {
    return 'pubg_mobile_auto';
  }
  return clean;
}

function normalizeText(s: string): string {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function parseTelegramPackage(itemName: string, offerId?: string): ParsedTelegramPkg {
  const text = `${String(itemName || '')} ${String(offerId || '')}`.toLowerCase().trim();
  const cleanName = String(itemName || '').toLowerCase().trim();

  if (cleanName.includes('star') || cleanName.includes('⭐')) {
    const match = cleanName.replace(/,/g, '').match(/(\d+)/);
    const quantity = match ? Number(match[1]) : 0;
    if (quantity >= 50 && quantity <= 10000) {
      return { kind: 'stars', quantity };
    }
    return {
      kind: 'invalid',
      error: 'Telegram Stars ပမာဏသည် 50 မှ 10,000 အတွင်း ဖြစ်ရပါမည်',
    };
  }

  if (
    cleanName.includes('premium') ||
    cleanName.includes('month') ||
    cleanName.includes('year') ||
    cleanName.includes('လ') ||
    cleanName.includes('နှစ်') ||
    /\b(3|6|12)\s*m\b/.test(cleanName) ||
    /\b1\s*y\b/.test(cleanName)
  ) {
    if (
      cleanName.includes('12') ||
      cleanName.includes('year') ||
      cleanName.includes('နှစ်') ||
      /\b1\s*y\b/.test(cleanName)
    ) {
      return { kind: 'premium', months: 12 };
    }
    if (cleanName.includes('6')) return { kind: 'premium', months: 6 };
    if (cleanName.includes('3')) return { kind: 'premium', months: 3 };
  }

  const numMatch = text.replace(/,/g, '').match(/\b(\d+)\b/);
  const num = numMatch ? Number(numMatch[1]) : 0;
  if (num >= 50 && num <= 10000) return { kind: 'stars', quantity: num };
  if (num === 3 || num === 6 || num === 12) return { kind: 'premium', months: num };

  return {
    kind: 'invalid',
    error: `Package "${itemName}" ကို Stars (50-10000) သို့မဟုတ် Premium (3/6/12 Months) အဖြစ် မခွဲနိုင်ပါ`,
  };
}

async function resolveTopupFields(
  categoryId: string,
  offerId: string,
  playerId: string,
  zoneId: string,
  extra: string
): Promise<Record<string, string>> {
  const res = await bulkEpinFetch(
    `/offers?kind=topups&id=${encodeURIComponent(categoryId)}`,
    { timeoutMs: 10000 }
  );

  const toKeys = (raw: any): string[] => {
    if (!Array.isArray(raw)) return [];
    return raw
      .map((f: any) => (typeof f === 'string' ? f : String(f?.key || f?.name || f?.id || '')))
      .map((k: string) => k.replace(/^fields\./i, '').trim())
      .filter(Boolean);
  };

  let schemaKeys: string[] = [];
  if (res.ok && res.data) {
    const offers = Array.isArray(res.data?.offers) ? res.data.offers : [];
    const matched = offers.find(
      (o: any) => String(o?.offer_id || o?.id || '').toLowerCase() === offerId.toLowerCase()
    );
    schemaKeys = toKeys(matched?.ui?.fields || matched?.fields);
    if (schemaKeys.length === 0) schemaKeys = toKeys(res.data?.ui?.fields || res.data?.fields);
    if (schemaKeys.length === 0 && offers[0]) {
      schemaKeys = toKeys(offers[0]?.ui?.fields || offers[0]?.fields);
    }
  }

  const p1 = String(playerId || '').trim();
  const p2 = String(zoneId || '').trim();
  const p3 = String(extra || '').trim();
  const [loginEmail, loginPass] = p3.includes('|') ? p3.split('|') : ['', ''];
  const positional = [p1, p2, p3].filter(Boolean);

  const fields: Record<string, string> = {};
  if (schemaKeys.length > 0) {
    schemaKeys.forEach((key, idx) => {
      const k = key.toLowerCase();
      if (k.includes('password') || k.includes('pass')) {
        if (loginPass) fields[key] = loginPass;
      } else if (k.includes('email') || k.includes('mail')) {
        if (loginEmail) fields[key] = loginEmail;
        else if (p1) fields[key] = p1;
      } else if (k.includes('zone') || k.includes('server') || k.includes('region')) {
        if (p2) fields[key] = p2;
        else if (p3 && !p3.includes('|')) fields[key] = p3;
      } else if (
        k.includes('player') ||
        k.includes('user') ||
        k.includes('uid') ||
        k.includes('account') ||
        k === 'id'
      ) {
        if (p1) fields[key] = p1;
      } else if (positional[idx] !== undefined) {
        fields[key] = positional[idx];
      }
    });
  } else {
    if (p1) fields.player_id = p1;
    if (p2) fields.server_id = p2;
  }

  return fields;
}

async function resolveAuthoritativePrice(
  supabase: ReturnType<typeof getServiceSupabase>,
  opts: {
    categoryId: string;
    dbCat: string;
    pkgId: string;
    offerId: string;
    itemName: string;
    isGiftCard: boolean;
    isTelegram: boolean;
    isManualOnly: boolean;
    clientPrice: number;
  }
): Promise<number | null> {
  const {
    categoryId,
    dbCat,
    pkgId,
    offerId,
    itemName,
    isGiftCard,
    isTelegram,
    isManualOnly,
    clientPrice,
  } = opts;

  const candidateCats = Array.from(new Set([dbCat, categoryId].filter(Boolean)));
  const candidateIds = Array.from(
    new Set(
      [
        pkgId,
        offerId,
        categoryId && offerId ? `${categoryId}__${offerId}` : '',
        dbCat && offerId ? `${dbCat}__${offerId}` : '',
      ].filter(Boolean)
    )
  );

  if (candidateIds.length > 0) {
    const { data: idRows } = await supabase
      .from('game_prices')
      .select('id, category, name, price')
      .in('id', candidateIds);

    if (Array.isArray(idRows) && idRows.length > 0) {
      const catMatch = idRows.find((r: any) =>
        candidateCats.some((c) => String(r.category || '').toLowerCase() === c.toLowerCase())
      );
      const chosen = catMatch || idRows[0];
      if (Number(chosen?.price) > 0) return Number(chosen.price);
    }
  }

  for (const cat of candidateCats) {
    const { data: catRows } = await supabase
      .from('game_prices')
      .select('id, name, price')
      .ilike('category', cat);

    if (Array.isArray(catRows) && catRows.length > 0) {
      const targetName = normalizeText(itemName);
      const targetOffer = offerId.toLowerCase();
      const matched = catRows.find((r: any) => {
        const rid = String(r.id || '').toLowerCase();
        const stripped = rid.includes('__') ? rid.split('__').slice(1).join('__') : rid;
        return (
          (targetOffer && (rid === targetOffer || stripped === targetOffer)) ||
          (targetName && normalizeText(r.name || '') === targetName)
        );
      });
      if (Number(matched?.price) > 0) return Number(matched?.price);
    }
  }

  if (!isManualOnly && !isTelegram && categoryId && offerId) {
    const bulkKind = isGiftCard ? 'giftcards' : 'topups';
    const res = await bulkEpinFetch(
      `/offers?kind=${bulkKind}&id=${encodeURIComponent(categoryId)}`,
      { timeoutMs: 10000 }
    );
    if (res.ok && Array.isArray(res.data?.offers)) {
      const target = offerId.toLowerCase();
      const found = res.data.offers.find((o: any) => {
        const oid = String(
          (isGiftCard ? o.card_id : o.offer_id) || o.offer_id || o.card_id || o.id || ''
        ).toLowerCase();
        return oid === target;
      });
      const usd = Number(found?.price_usd || 0);
      if (usd > 0) {
        const usdToMmk = Number(process.env.BULKEPIN_USD_TO_MMK || 4500);
        const profitPercent = Number(process.env.BULKEPIN_PROFIT_PERCENT || 5);
        return Math.ceil(usd * usdToMmk * (1 + profitPercent / 100));
      }
    }
  }

  if (isManualOnly && Number.isFinite(clientPrice) && clientPrice >= 500) {
    return Math.floor(clientPrice);
  }

  return null;
}

async function deductWalletAtomically(
  supabase: ReturnType<typeof getServiceSupabase>,
  email: string,
  amount: number
): Promise<
  | { ok: true; walletId: any; newBalance: number }
  | { ok: false; status: number; error: string }
> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: wallet, error } = await supabase
      .from('users_wallet')
      .select('id, balance')
      .ilike('email', email)
      .limit(1)
      .maybeSingle();

    if (error) {
      return { ok: false, status: 500, error: 'Database Error: ' + error.message };
    }
    if (!wallet) {
      return {
        ok: false,
        status: 404,
        error: 'Wallet အကောင့် မတွေ့ပါ သို့မဟုတ် ငွေဖြည့်သွင်းထားခြင်း မရှိသေးပါ။',
      };
    }

    const currentBalance = Number(wallet.balance || 0);
    if (currentBalance < amount) {
      return {
        ok: false,
        status: 400,
        error: 'သင့် Wallet တွင် ငွေလုံလောက်မှု မရှိပါ။ ကျေးဇူးပြု၍ ငွေအရင်ဖြည့်ပါ။',
      };
    }

    const nextBalance = currentBalance - amount;
    const { data: updated, error: updErr } = await supabase
      .from('users_wallet')
      .update({ balance: nextBalance })
      .eq('id', wallet.id)
      .eq('balance', wallet.balance)
      .select('balance')
      .maybeSingle();

    if (updErr) {
      return {
        ok: false,
        status: 500,
        error: 'ငွေဖြတ်ရာတွင် အမှားအယွင်းဖြစ်နေပါသည်: ' + updErr.message,
      };
    }
    if (updated) {
      return { ok: true, walletId: wallet.id, newBalance: Number(updated.balance) };
    }
  }

  return { ok: false, status: 409, error: 'Wallet busy, ခေတ္တစောင့်ပြီး ထပ်မံကြိုးစားပါ။' };
}

async function refundWalletAtomically(
  supabase: ReturnType<typeof getServiceSupabase>,
  walletId: any,
  refundAmount: number
): Promise<{ refunded: boolean; newBalance?: number }> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: wallet } = await supabase
      .from('users_wallet')
      .select('id, balance')
      .eq('id', walletId)
      .maybeSingle();

    if (!wallet) return { refunded: false };

    const nextBalance = Number(wallet.balance || 0) + refundAmount;
    const { data: updated } = await supabase
      .from('users_wallet')
      .update({ balance: nextBalance })
      .eq('id', wallet.id)
      .eq('balance', wallet.balance)
      .select('balance')
      .maybeSingle();

    if (updated) {
      return { refunded: true, newBalance: Number(updated.balance) };
    }
  }
  return { refunded: false };
}

export async function POST(request: Request) {
  const supabase = getServiceSupabase();

  try {
    const body = await request.json();
    const action = String(body?.action || 'order').trim();

    if (action === 'account_upgrade') {
      const user = await getAuthenticatedUser(request);
      if (!user) {
        return NextResponse.json(
          { ok: false, error: 'ကျေးဇူးပြု၍ အကောင့်အရင် Login ဝင်ပါ။' },
          { status: 401 }
        );
      }

      const guard = await checkStoreGuards(user.email);
      if (guard.blocked) {
        return NextResponse.json(
          { ok: false, error: guard.error || 'Store unavailable' },
          { status: guard.status || 403 }
        );
      }

      const slipUrl = String(body?.slip_url || '').trim();
      const targetLevelName = String(body?.target_level_name || '').trim();
      const currentLevel = String(body?.current_level || '').trim();
      const paymentMethod = String(body?.payment_method || 'manual').trim();
      const price = Math.floor(Number(body?.price || 0));

      if (!slipUrl.startsWith('http') || !targetLevelName || price < 1000) {
        return NextResponse.json(
          { ok: false, error: 'Upgrade အချက်အလက် သို့မဟုတ် Slip မပြည့်စုံပါ။' },
          { status: 400 }
        );
      }

      const { data: order, error } = await supabase
        .from('orders')
        .insert([
          {
            game_name: 'Account Upgrade',
            player_id: user.email,
            zone_id: currentLevel || null,
            item_name: `Upgrade to ${targetLevelName}`,
            price,
            payment_method: paymentMethod,
            slip_url: slipUrl,
            status: 'pending',
            user_email: user.email,
          },
        ])
        .select('id')
        .single();

      if (error) throw error;
      return NextResponse.json({ ok: true, orderId: order.id });
    }

    const paymentMethod = String(body?.payment_method || '').trim().toLowerCase();
    const gameName = String(body?.game_name || '').trim();
    const rawCategoryId = String(body?.category_id || '').trim();
    const dbCat = String(body?.db_cat || rawCategoryId).trim();
    const pkgId = String(body?.pkg_id || '').trim();
    const offerId = String(body?.offer_id || '').trim();
    const itemName = String(body?.item_name || '').trim();
    const playerId = String(body?.player_id || '').trim();
    const zoneId = String(body?.zone_id || '').trim();
    const extra = String(body?.extra || '').trim();
    const slipUrl = String(body?.slip_url || '').trim();
    const isTelegram = Boolean(body?.is_telegram);
    const isManualOnly = Boolean(body?.is_manual_only);
    const finalCategoryId = normalizeCategoryId(rawCategoryId || dbCat);
    const isGiftCard =
      Boolean(body?.is_giftcard) || GIFT_CARD_CATEGORIES.has(finalCategoryId.toLowerCase());

    if (!paymentMethod || !gameName || !itemName || !playerId) {
      return NextResponse.json(
        { ok: false, error: 'အော်ဒါအချက်အလက် မပြည့်စုံပါ။' },
        { status: 400 }
      );
    }

    const authUser = await getAuthenticatedUser(request);

    if (paymentMethod === 'wallet' && !authUser) {
      return NextResponse.json(
        { ok: false, error: 'Wallet ဖြင့်ဝယ်ရန် အကောင့်ဝင် (Login) ထားရန် လိုအပ်ပါသည်။' },
        { status: 401 }
      );
    }

    const effectiveEmail =
      authUser?.email || String(body?.user_email || '').trim().toLowerCase() || null;

    const guard = await checkStoreGuards(effectiveEmail || undefined, playerId, pkgId || offerId);
    if (guard.blocked) {
      return NextResponse.json(
        { ok: false, error: guard.error || 'Store unavailable' },
        { status: guard.status || 403 }
      );
    }

    let parsedTg: ValidTelegramPkg | null = null;
    if (isTelegram && paymentMethod === 'wallet' && !isManualOnly) {
      const cleanTg = playerId.replace(/^@+/, '');
      if (!/^[a-zA-Z0-9_]{5,32}$/.test(cleanTg)) {
        return NextResponse.json(
          { ok: false, error: 'Telegram Username မှန်ကန်စွာ ထည့်ပါ (ဥပမာ - @username)' },
          { status: 400 }
        );
      }
      const checkedTg = parseTelegramPackage(itemName, offerId);
      if (checkedTg.kind === 'invalid') {
        return NextResponse.json({ ok: false, error: checkedTg.error }, { status: 400 });
      }
      parsedTg = checkedTg;
    }

    const savedPlayerId = isTelegram ? `@${playerId.replace(/^@+/, '')}` : playerId;

    if (paymentMethod !== 'wallet') {
      if (!slipUrl.startsWith('http')) {
        return NextResponse.json(
          { ok: false, error: 'ကျေးဇူးပြု၍ ငွေလွှဲပြေစာ (Screenshot) အရင်တင်ပေးပါ။' },
          { status: 400 }
        );
      }

      const resolvedPrice =
        (await resolveAuthoritativePrice(supabase, {
          categoryId: finalCategoryId,
          dbCat,
          pkgId,
          offerId,
          itemName,
          isGiftCard,
          isTelegram,
          isManualOnly: true,
          clientPrice: Number(body?.price || 0),
        })) || Math.floor(Number(body?.price || 0));

      const { data: order, error: insErr } = await supabase
        .from('orders')
        .insert([
          {
            game_name: gameName,
            player_id: savedPlayerId,
            zone_id: zoneId || null,
            item_name: itemName,
            price: resolvedPrice,
            payment_method: paymentMethod,
            slip_url: slipUrl,
            status: 'pending',
            user_email: effectiveEmail,
          },
        ])
        .select('id')
        .single();

      if (insErr) throw insErr;

      return NextResponse.json({
        ok: true,
        manual: true,
        orderId: order.id,
        price: resolvedPrice,
      });
    }

    const serverPrice = await resolveAuthoritativePrice(supabase, {
      categoryId: finalCategoryId,
      dbCat,
      pkgId,
      offerId,
      itemName,
      isGiftCard,
      isTelegram,
      isManualOnly,
      clientPrice: Number(body?.price || 0),
    });

    if (!serverPrice || serverPrice <= 0) {
      return NextResponse.json(
        { ok: false, error: 'ပစ္စည်းဈေးနှုန်း စစ်ဆေး၍ မရပါ။ Admin ထံ ဆက်သွယ်ပါ။' },
        { status: 400 }
      );
    }

    const deductRes = await deductWalletAtomically(supabase, authUser!.email, serverPrice);
    if (!deductRes.ok) {
      return NextResponse.json({ ok: false, error: deductRes.error }, { status: deductRes.status });
    }

    const { data: orderRow, error: orderErr } = await supabase
      .from('orders')
      .insert([
        {
          game_name: gameName,
          player_id: savedPlayerId,
          zone_id: zoneId || null,
          item_name: itemName,
          price: serverPrice,
          payment_method: 'wallet',
          slip_url: null,
          status: isManualOnly ? 'pending' : 'processing',
          user_email: authUser!.email,
        },
      ])
      .select('id')
      .single();

    if (orderErr || !orderRow) {
      const ref = await refundWalletAtomically(supabase, deductRes.walletId, serverPrice);
      return NextResponse.json(
        {
          ok: false,
          error: orderErr?.message || 'Order creation failed',
          refunded: ref.refunded,
          newBalance: ref.newBalance ?? deductRes.newBalance,
        },
        { status: 500 }
      );
    }

    const newOrderId = orderRow.id;

    if (isManualOnly) {
      return NextResponse.json({
        ok: true,
        manual: true,
        orderId: newOrderId,
        price: serverPrice,
        newBalance: deductRes.newBalance,
      });
    }

    const idempotencyKey = normalizeIdempotencyKey(`pg_order_${newOrderId}`);
    let bulkPayload: Record<string, any>;

    if (isTelegram && parsedTg) {
      const cleanTgUser = playerId.replace(/^@+/, '');
      bulkPayload =
        parsedTg.kind === 'stars'
          ? {
              kind: 'telegram-stars',
              product_key: 'telegram-stars',
              quantity: 1,
              params: { telegram_username: cleanTgUser, quantity: parsedTg.quantity },
              idempotency_key: idempotencyKey,
            }
          : {
              kind: 'telegram-premium',
              product_key: 'telegram-premium',
              quantity: 1,
              params: { telegram_username: cleanTgUser, months: parsedTg.months },
              idempotency_key: idempotencyKey,
            };
    } else if (isGiftCard) {
      if (!finalCategoryId || !offerId) {
        const ref = await refundWalletAtomically(supabase, deductRes.walletId, serverPrice);
        await supabase
          .from('orders')
          .update({ status: ref.refunded ? 'refunded' : 'failed' })
          .eq('id', newOrderId);
        return NextResponse.json(
          {
            ok: false,
            orderId: newOrderId,
            error: 'Missing gift card ID',
            refunded: ref.refunded,
            newBalance: ref.newBalance,
          },
          { status: 400 }
        );
      }
      bulkPayload = {
        kind: 'giftcards',
        product_key: finalCategoryId,
        quantity: 1,
        params: { category_id: finalCategoryId, card_id: offerId },
        idempotency_key: idempotencyKey,
      };
    } else {
      if (!finalCategoryId || !offerId) {
        const ref = await refundWalletAtomically(supabase, deductRes.walletId, serverPrice);
        await supabase
          .from('orders')
          .update({ status: ref.refunded ? 'refunded' : 'failed' })
          .eq('id', newOrderId);
        return NextResponse.json(
          {
            ok: false,
            orderId: newOrderId,
            error: 'Missing topup offer ID',
            refunded: ref.refunded,
            newBalance: ref.newBalance,
          },
          { status: 400 }
        );
      }
      const finalFields = await resolveTopupFields(
        finalCategoryId,
        offerId,
        playerId,
        zoneId,
        extra
      );
      bulkPayload = {
        kind: 'topups',
        product_key: finalCategoryId,
        quantity: 1,
        params: { category_id: finalCategoryId, offer_id: offerId, fields: finalFields },
        idempotency_key: idempotencyKey,
      };
    }

    const createRes = await bulkEpinFetch('/orders', {
      method: 'POST',
      body: bulkPayload,
      timeoutMs: 18000,
    });

    if (!createRes.ok || !createRes.data?.order) {
      const ref = await refundWalletAtomically(supabase, deductRes.walletId, serverPrice);
      await supabase
        .from('orders')
        .update({ status: ref.refunded ? 'refunded' : 'failed' })
        .eq('id', newOrderId);

      return NextResponse.json(
        {
          ok: false,
          orderId: newOrderId,
          code: createRes.data?.code || '',
          error:
            createRes.data?.error ||
            createRes.data?.message ||
            `Bulk Epin HTTP ${createRes.status}`,
          refunded: ref.refunded,
          newBalance: ref.newBalance ?? deductRes.newBalance,
        },
        { status: createRes.status || 502 }
      );
    }

    const createdOrder = createRes.data.order;
    const bulkOrderId = String(createdOrder.id || '');
    const polled = bulkOrderId
      ? await pollBulkEpinOrderStatus(bulkOrderId, createdOrder, 2, 5000)
      : {
          order: createdOrder,
          status: String(createdOrder.status || '').toLowerCase(),
          isCompleted: String(createdOrder.status || '').toLowerCase() === 'completed',
          isFailed: ['failed', 'cancelled', 'refunded'].includes(
            String(createdOrder.status || '').toLowerCase()
          ),
          isPending: false,
        };

    if (polled.isFailed) {
      const ref = await refundWalletAtomically(supabase, deductRes.walletId, serverPrice);
      await supabase
        .from('orders')
        .update({ status: ref.refunded ? 'refunded' : 'failed' })
        .eq('id', newOrderId);

      return NextResponse.json(
        {
          ok: false,
          orderId: newOrderId,
          providerRef: bulkOrderId,
          code: polled.status,
          error: polled.order?.error || `Bulk Epin order ${polled.status}`,
          refunded: ref.refunded,
          newBalance: ref.newBalance ?? deductRes.newBalance,
        },
        { status: 502 }
      );
    }

    const codes = polled.isCompleted ? extractBulkEpinCodes(polled.order) : [];
    const providerRef = bulkOrderId || String(polled.order?.provider_order_id || '');

    if (polled.isCompleted) {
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
        .eq('id', newOrderId);
    }

    return NextResponse.json({
      ok: true,
      manual: false,
      pending: polled.isPending,
      status: polled.status,
      orderId: newOrderId,
      providerRef,
      codes,
      price: serverPrice,
      newBalance: deductRes.newBalance,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Checkout server error' },
      { status: 500 }
    );
  }
}