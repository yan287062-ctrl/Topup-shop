import crypto from 'crypto';

export const BULKEPIN_BASE =
  (process.env.BULKEPIN_BASE_URL || 'https://bulkepin.com/api/public/v1').replace(/\/+$/, '');

export interface BulkEpinFieldDef {
  key: string;
  label?: string;
  type?: string;
  required?: boolean;
}

export interface BulkEpinResponse<T = any> {
  ok: boolean;
  status: number;
  data: T;
  retryAfterSeconds?: number;
}

export function getBulkEpinApiKey(): string {
  const apiKey = process.env.BULKEPIN_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('BULKEPIN_API_KEY is not configured in Environment Variables');
  }
  return apiKey;
}

export function getBulkEpinHeaders(): Record<string, string> {
  const apiKey = getBulkEpinApiKey();
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    Authorization: `Bearer ${apiKey}`,
    'X-API-Key': apiKey,
    'User-Agent': 'PaingGyiShop/1.0',
  };
}

export function normalizeIdempotencyKey(raw: string): string {
  let clean = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9._:-]/g, '_')
    .slice(0, 80);
  if (clean.length < 8) {
    clean = `pg_ord_${clean}`.slice(0, 80);
  }
  if (clean.length < 8) {
    clean = `${clean}_${Date.now()}`.slice(0, 80);
  }
  return clean;
}

export async function bulkEpinFetch<T = any>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: Record<string, any>;
    timeoutMs?: number;
  } = {}
): Promise<BulkEpinResponse<T>> {
  const { method = 'GET', body, timeoutMs = 15000 } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${BULKEPIN_BASE}${path.startsWith('/') ? path : `/${path}`}`, {
      method,
      headers: getBulkEpinHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: controller.signal,
    });

    const rawText = await res.text();
    let data: any = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = { ok: false, error: rawText.slice(0, 300) || `Bulk Epin HTTP ${res.status}` };
    }

    const retryHeader = res.headers.get('retry-after');
    const retryAfterSeconds =
      Number(data?.retry_after_seconds || retryHeader || 0) || undefined;

    return {
      ok: res.ok && data?.ok !== false,
      status: res.status,
      data,
      retryAfterSeconds,
    };
  } catch (err: any) {
    const isAbort = err?.name === 'AbortError';
    return {
      ok: false,
      status: isAbort ? 504 : 502,
      data: {
        ok: false,
        code: isAbort ? 'timeout' : 'network_error',
        error: isAbort ? 'Bulk Epin request timed out' : err?.message || 'Bulk Epin network error',
      } as any,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function extractUiFieldsFromOffers(data: any, offerId?: string): BulkEpinFieldDef[] {
  const normalizeList = (raw: any): BulkEpinFieldDef[] => {
    if (!Array.isArray(raw)) return [];
    return raw
      .map((f: any) => {
        if (typeof f === 'string') return { key: f };
        const key = String(f?.key || f?.name || f?.id || '').trim();
        if (!key) return null;
        return {
          key,
          label: f?.label ? String(f.label) : undefined,
          type: f?.type ? String(f.type) : undefined,
          required: typeof f?.required === 'boolean' ? f.required : undefined,
        };
      })
      .filter(Boolean) as BulkEpinFieldDef[];
  };

  // 1) Offer-level merged ui.fields takes priority when offerId matches
  const offers = Array.isArray(data?.offers) ? data.offers : [];
  if (offerId && offers.length > 0) {
    const target = offerId.toLowerCase();
    const matched = offers.find(
      (o: any) => String(o?.offer_id || o?.card_id || o?.id || '').toLowerCase() === target
    );
    if (matched) {
      const fromOfferUi = normalizeList(matched?.ui?.fields);
      if (fromOfferUi.length > 0) return fromOfferUi;
      const fromOfferFields = normalizeList(matched?.fields);
      if (fromOfferFields.length > 0) return fromOfferFields;
    }
  }

  // 2) Response-level ui.fields or fields
  const fromRootUi = normalizeList(data?.ui?.fields);
  if (fromRootUi.length > 0) return fromRootUi;

  const fromRootFields = normalizeList(data?.fields);
  if (fromRootFields.length > 0) return fromRootFields;

  // 3) Fallback to first offer's ui.fields
  if (offers[0]) {
    const firstUi = normalizeList(offers[0]?.ui?.fields || offers[0]?.fields);
    if (firstUi.length > 0) return firstUi;
  }

  return [];
}

export async function resolveBulkEpinFieldKeys(categoryId: string, offerId: string): Promise<string[]> {
  try {
    const res = await bulkEpinFetch(
      `/offers?kind=topups&id=${encodeURIComponent(categoryId)}`,
      { timeoutMs: 10000 }
    );
    if (res.ok) {
      return extractUiFieldsFromOffers(res.data, offerId).map((f) => f.key);
    }
  } catch {}
  return [];
}

export function buildBulkEpinFields(
  schemaKeys: string[],
  playerId?: string,
  zoneId?: string,
  extra?: string
): Record<string, string> {
  const cleanPlayer = String(playerId || '').trim();
  const cleanZone = String(zoneId || '').trim();
  const cleanExtra = String(extra || '').trim();
  const hasLoginPair = cleanExtra.includes('|');
  const [loginEmail, loginPassword] = hasLoginPair ? cleanExtra.split('|') : ['', ''];
  const positionalValues = hasLoginPair
    ? [cleanPlayer, loginEmail, loginPassword].filter(Boolean)
    : [cleanPlayer, cleanZone, cleanExtra].filter(Boolean);

  const result: Record<string, string> = {};
  if (schemaKeys.length > 0) {
    schemaKeys.forEach((rawKey, idx) => {
      const key = rawKey.replace(/^fields\./i, '').trim();
      const k = key.toLowerCase();
      if (hasLoginPair && (k.includes('email') || k.includes('login'))) {
        if (loginEmail) result[key] = loginEmail.trim();
      } else if (hasLoginPair && k.includes('pass')) {
        if (loginPassword) result[key] = loginPassword.trim();
      } else if (k.includes('zone') || k.includes('server') || k.includes('region')) {
        if (cleanZone) result[key] = cleanZone;
        else if (cleanExtra && !hasLoginPair) result[key] = cleanExtra;
      } else if (
        k.includes('player') ||
        k.includes('user') ||
        k.includes('uid') ||
        k.includes('account') ||
        k.includes('email') ||
        k === 'id'
      ) {
        if (cleanPlayer) result[key] = cleanPlayer;
      } else if (positionalValues[idx] !== undefined) {
        result[key] = String(positionalValues[idx]);
      }
    });
  } else {
    if (cleanPlayer) result.player_id = cleanPlayer;
    if (cleanZone) result.server_id = cleanZone;
  }

  return result;
}

export function extractBulkEpinCodes(orderOrData: any): string[] {
  const orderObj = orderOrData?.order || orderOrData?.data || orderOrData || {};
  const delivery = orderObj?.delivery;
  const rawLists = [
    orderObj?.codes,
    orderOrData?.codes,
    delivery?.codes,
    delivery?.cards,
    delivery?.keys,
    delivery?.items,
  ];

  const codes: string[] = [];
  for (const list of rawLists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (typeof item === 'string' && item.trim()) {
        codes.push(item.trim());
      } else if (item && typeof item === 'object') {
        const mainVal =
          item.code ||
          item.pin ||
          item.key ||
          item.voucher ||
          item.redeem_code ||
          item.card_code ||
          item.link ||
          item.url ||
          item.value;
        const serial = item.serial || item.serial_number || item.card_number;
        if (mainVal && serial && String(serial) !== String(mainVal)) {
          codes.push(`${String(mainVal).trim()} (Serial: ${String(serial).trim()})`);
        } else if (mainVal) {
          codes.push(String(mainVal).trim());
        } else if (serial) {
          codes.push(String(serial).trim());
        }
      }
    }
    if (codes.length > 0) break;
  }

  if (codes.length === 0 && delivery && typeof delivery === 'object' && !Array.isArray(delivery)) {
    const single = delivery.code || delivery.pin || delivery.key || delivery.voucher || delivery.link;
    if (typeof single === 'string' && single.trim()) {
      codes.push(single.trim());
    }
  }

  return Array.from(new Set(codes));
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function pollBulkEpinOrderStatus(
  bulkOrderId: string,
  initialOrder: any,
  maxAttempts = 2,
  delayMs = 5000
): Promise<{
  order: any;
  status: string;
  isCompleted: boolean;
  isFailed: boolean;
  isPending: boolean;
}> {
  let latestOrder = initialOrder || {};
  let status = String(latestOrder?.status || '').toLowerCase();

  const isTerminalDone = (s: string) => s === 'completed';
  const isTerminalFail = (s: string) => s === 'failed' || s === 'cancelled' || s === 'refunded';

  for (let i = 0; i < maxAttempts; i++) {
    if (isTerminalDone(status) || isTerminalFail(status)) break;
    await sleep(delayMs);

    const pollRes = await bulkEpinFetch(`/orders/${encodeURIComponent(bulkOrderId)}`, {
      timeoutMs: 10000,
    });
    if (pollRes.ok && pollRes.data?.order) {
      latestOrder = pollRes.data.order;
      status = String(latestOrder?.status || '').toLowerCase();
    } else if (pollRes.status === 429) {
      break;
    }
  }

  return {
    order: latestOrder,
    status,
    isCompleted: isTerminalDone(status),
    isFailed: isTerminalFail(status),
    isPending: !isTerminalDone(status) && !isTerminalFail(status),
  };
}

export function verifyBulkEpinSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.BULKEPIN_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;
  const expected = `sha256=${crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex')}`;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signatureHeader.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}