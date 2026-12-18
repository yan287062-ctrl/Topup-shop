import crypto from "crypto";
import { ProxyAgent, fetch as undiciFetch } from "undici";

const JC_BASE_URL = (
  process.env.JCPLAY_BASE_URL || "https://jcplays.com/smilecoin/api"
).replace(/\/+$/, "");

const JC_UID = (process.env.JCPLAY_UID || process.env.JC_UID || "").trim();
const JC_EMAIL = (process.env.JCPLAY_EMAIL || process.env.JC_EMAIL || "").trim();
const JC_API_KEY = (process.env.JCPLAY_API_KEY || process.env.JC_API_KEY || "").trim();

// JCPLAY_PROXY_URL ဖြစ်ဖြစ် FIXIE_URL ဖြစ်ဖြစ် ၂ ခုလုံး အလိုအလျောက် ဖတ်ပေးမယ်
const JC_PROXY_URL = (
  process.env.JCPLAY_PROXY_URL ||
  process.env.FIXIE_URL ||
  ""
).trim();

const JC_PROXY_ENV_USED = process.env.JCPLAY_PROXY_URL?.trim()
  ? "JCPLAY_PROXY_URL"
  : process.env.FIXIE_URL?.trim()
    ? "FIXIE_URL"
    : "none";

const proxyAgent = JC_PROXY_URL ? new ProxyAgent(JC_PROXY_URL) : undefined;

export function getJcProxyInfo() {
  return {
    hasProxy: Boolean(JC_PROXY_URL),
    proxyEnvUsed: JC_PROXY_ENV_USED,
  };
}

export type JcRes<T = any> = {
  status: number;
  data: T;
  retryAfter: string | null;
  fromCache?: boolean;
};

// Fixie Free 500 req/mo ကို ချွေတာဖို့ In-memory TTL Cache
const jcCache = new Map<string, { expiresAt: number; value: JcRes }>();

async function cachedJcCall<T = any>(
  cacheKey: string,
  ttlMs: number,
  fn: () => Promise<JcRes<T>>,
  forceRefresh = false
): Promise<JcRes<T>> {
  if (!forceRefresh) {
    const hit = jcCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return { ...hit.value, fromCache: true };
    }
  }

  const res = await fn();
  // 200 OK ဖြစ်မှပဲ Cache ထဲ သိမ်းမယ် (Error တွေကို Cache မခံဘူး)
  if (res.status === 200) {
    jcCache.set(cacheKey, { expiresAt: Date.now() + ttlMs, value: res });
  }
  return { ...res, fromCache: false };
}

function md5(text: string): string {
  return crypto.createHash("md5").update(text, "utf8").digest("hex");
}

function makeSign(params: Record<string, string | number>): string {
  const sortedKeys = Object.keys(params)
    .filter((k) => k !== "sign" && params[k] !== undefined && params[k] !== null)
    .sort();

  const queryStr = sortedKeys.map((k) => `${k}=${params[k]}`).join("&");
  const stringToSign = `${queryStr}&${JC_API_KEY}`;
  return md5(md5(stringToSign));
}

export async function jcPost<T = any>(
  endpoint: string,
  extraParams: Record<string, string | number | undefined | null> = {}
): Promise<JcRes<T>> {
  if (!JC_UID || !JC_EMAIL || !JC_API_KEY) {
    throw new Error("Missing JCPLAY_UID, JCPLAY_EMAIL, or JCPLAY_API_KEY");
  }

  const payload: Record<string, string | number> = {
    uid: JC_UID,
    email: JC_EMAIL,
    api: JC_API_KEY,
    time: Math.floor(Date.now() / 1000),
  };

  for (const [k, v] of Object.entries(extraParams)) {
    if (v !== undefined && v !== null && v !== "") {
      payload[k] = v;
    }
  }

  payload.sign = makeSign(payload);

  const formBody = new URLSearchParams();
  for (const [k, v] of Object.entries(payload)) {
    formBody.append(k, String(v));
  }

  const cleanEndpoint = endpoint.replace(/^\/+/, "");
  const url = `${JC_BASE_URL}/${cleanEndpoint}`;

  try {
    const res = await undiciFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "Mozilla/5.0",
      },
      body: formBody.toString(),
      dispatcher: proxyAgent,
      signal: AbortSignal.timeout(15000),
    });

    const rawText = await res.text();

    let data: any;
    try {
      data = JSON.parse(rawText);
    } catch {
      data = { raw: rawText };
    }

    const retryAfter =
      res.headers.get("retry-after") ||
      (data && typeof data === "object" && data.retryAfterSec
        ? String(data.retryAfterSec)
        : null);

    return { status: res.status, data, retryAfter };
  } catch (err: any) {
    const causeMsg = err?.cause?.message || err?.cause?.code || "";
    throw new Error(
      `JCPlay fetch error (${JC_PROXY_URL ? `with-proxy:${JC_PROXY_ENV_USED}` : "no-proxy"}): ${err.message} ${causeMsg}`.trim()
    );
  }
}

export async function getJcBalance() {
  return jcPost("/querypoints");
}

export async function getJcProducts() {
  return jcPost("/product");
}

export async function getJcProductList(product = "smileonecode") {
  return jcPost("/productlist", { product });
}

// Cached versions (Fixie 500 req/mo ချွေတာရန်)
export async function getJcBalanceCached(forceRefresh = false) {
  return cachedJcCall("balance", 15 * 60 * 1000, getJcBalance, forceRefresh); // 15 min
}

export async function getJcProductsCached(forceRefresh = false) {
  return cachedJcCall("products", 6 * 60 * 60 * 1000, getJcProducts, forceRefresh); // 6 hr
}

export async function getJcProductListCached(
  product = "smileonecode",
  forceRefresh = false
) {
  return cachedJcCall(
    `list:${product}`,
    60 * 60 * 1000,
    () => getJcProductList(product),
    forceRefresh
  ); // 1 hr
}

export async function createJcOrder(params: {
  product?: string;
  productid: string | number;
  qty?: number;
  userid?: string;
  zoneid?: string;
  player_email?: string;
  order_request_id: string;
}) {
  return jcPost("/createorder", {
    product: params.product || "smileonecode",
    productid: params.productid,
    qty: params.qty || 1,
    userid: params.userid,
    zoneid: params.zoneid,
    player_email: params.player_email,
    order_request_id: params.order_request_id,
  });
}

export async function queryJcOrder(orderRequestId: string) {
  return jcPost("/queryorder", {
    order_request_id: orderRequestId,
  });
}

export const getJcplayBalance = getJcBalance;
export const getJcplayProducts = getJcProducts;
export const getJcplayProductList = getJcProductList;
export const getJcplayBalanceCached = getJcBalanceCached;
export const getJcplayProductsCached = getJcProductsCached;
export const getJcplayProductListCached = getJcProductListCached;
export const createJcplayOrder = createJcOrder;
export const queryJcplayOrder = queryJcOrder;