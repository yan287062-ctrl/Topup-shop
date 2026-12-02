import { NextRequest, NextResponse } from 'next/server';
import { getJcplayBalance, getJcplayProductList, getJcplayProducts } from '../../../../lib/jcplay';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const product = searchParams.get('product') || 'mobilelegends';

  try {
    const [balanceRes, productsRes, listRes, ipRes] = await Promise.all([
      getJcplayBalance(),
      getJcplayProducts(),
      getJcplayProductList(product),
      fetch('https://api.ipify.org?format=json').then((r) => r.json()).catch(() => ({ ip: 'unknown' })),
    ]);

    return NextResponse.json({
      ok: true,
      serverIp: ipRes.ip,
      hasUid: Boolean(process.env.JCPLAY_UID),
      hasApiKey: Boolean(process.env.JCPLAY_API_KEY),
      balanceRes,
      productsRes,
      listRes,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}