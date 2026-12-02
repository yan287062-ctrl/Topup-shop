import crypto from 'crypto';

const BASE_URL = (process.env.JCPLAY_BASE_URL || 'https://jcplays.com/smilecoin/api').trim().replace(/\/+$/, '');
const UID = (process.env.JCPLAY_UID || '').trim();
const EMAIL = (process.env.JCPLAY_EMAIL || '').trim();
const API_KEY = (process.env.JCPLAY_API_KEY || '').trim();

function md5(str: string): string {
  return crypto.createHash('md5').update(str).digest('hex');
}

// 1. sign ကိုဖယ် -> 2. key=value ကို A-Z စီ -> 3. နောက်ဆုံးမှာ & + API_KEY ကပ် -> 4. md5(md5(...))
export function buildSignedParams(extraParams: Record<string, string | number> = {}) {
  const time = Math.floor(Date.now() / 1000);

  const rawParams: Record<string, string> = {
    uid: String(UID),
    email: String(EMAIL),
    api: String(API_KEY),
    time: String(time),
  };

  for (const [k, v] of Object.entries(extraParams)) {
    if (v !== undefined && v !== null && v !== '') {
      rawParams[k] = String(v);
    }
  }

  const sortedKeys = Object.keys(rawParams).sort();
  const sortedQuery = sortedKeys.map((k) => `${k}=${rawParams[k]}`).join('&');
  const stringToSign = `${sortedQuery}&${API_KEY}`;
  const sign = md5(md5(stringToSign));

  const body = new URLSearchParams();
  for (const k of sortedKeys) {
    body.append(k, rawParams[k]);
  }
  body.append('sign', sign);

  return body;
}

export async function callJcplay(
  endpoint: string,
  extraParams: Record<string, string | number> = {}
) {
  const body = buildSignedParams(extraParams);
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  return { httpStatus: res.status, data };
}

// လက်ကျန် Balance စစ်ရန် (/querypoints)
export async function getJcplayBalance() {
  return callJcplay('/querypoints');
}

// Product အားလုံးစာရင်းယူရန် (/product)
export async function getJcplayProducts() {
  return callJcplay('/product');
}

// Product တစ်ခုချင်းစီ၏ Live ဈေးနှုန်းများယူရန် (/productlist)
export async function getJcplayProductList(product: string) {
  return callJcplay('/productlist', { product });
}

// Game Account စစ်ရန် (/getrole)
export async function verifyJcplayRole(params: {
  product: string;
  productid: string;
  userid: string;
  zoneid?: string;
}) {
  return callJcplay('/getrole', params);
}

// Auto Order တင်ရန် (/createorder) + 202 ဖြစ်ပါက /queryorder ဖြင့် PIN ရသည်အထိ စစ်ယူရန်
export async function createAndConfirmJcplayOrder(params: {
  order_request_id: string;
  product: string;
  productid: string;
  userid: string;
  zoneid?: string;
  qty?: number;
  player_email?: string;
}) {
  const createRes = await callJcplay('/createorder', {
    order_request_id: params.order_request_id,
    product: params.product,
    productid: params.productid,
    userid: params.userid || 'customer',
    ...(params.zoneid ? { zoneid: params.zoneid } : {}),
    ...(params.qty ? { qty: params.qty } : {}),
    ...(params.player_email ? { player_email: params.player_email } : {}),
  });

  // 200: ချက်ချင်း အောင်မြင်သည် (SmileCode PIN များ codes ထဲတွင် တန်းပါလာမည်)
  if (createRes.httpStatus === 200 && createRes.data?.status === 1) {
    return {
      success: true,
      pending: false,
      order_id: createRes.data.order_id,
      price: createRes.data.price,
      codes: createRes.data.codes || [],
      info: createRes.data.info,
      raw: createRes.data,
    };
  }

  // 202: Supplier Confirm စောင့်နေဆဲ -> /queryorder ဖြင့် အများဆုံး 5 ကြိမ် ပြန်စစ်မည်
  if (createRes.httpStatus === 202) {
    for (let attempt = 0; attempt < 5; attempt++) {
      await new Promise((r) => setTimeout(r, 2500));
      const queryRes = await callJcplay('/queryorder', {
        order_request_id: params.order_request_id,
      });

      if (queryRes.httpStatus === 200 && queryRes.data?.status === 1) {
        return {
          success: true,
          pending: false,
          order_id: queryRes.data.order_id,
          price: queryRes.data.price,
          codes: queryRes.data.codes || [],
          info: queryRes.data.info,
          raw: queryRes.data,
        };
      }

      if (queryRes.httpStatus === 502) {
        return {
          success: false,
          pending: false,
          message: queryRes.data?.message || 'Supplier rejected or failed the order',
          raw: queryRes.data,
        };
      }
    }

    return {
      success: false,
      pending: true,
      message: 'Supplier confirmation still pending (202)',
      raw: createRes.data,
    };
  }

  return {
    success: false,
    pending: false,
    message: createRes.data?.message || `JCPlay Error (${createRes.httpStatus})`,
    raw: createRes.data,
  };
}