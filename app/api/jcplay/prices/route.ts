import { NextRequest, NextResponse } from 'next/server';
import { getJcplayBalance, getJcplayProductList, getJcplayProducts } from '../../../../lib/jcplay';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const product = searchParams.get('product') || 'smilecode';

  try {
    const [balanceRes, listRes, productsRes, ipRes] = await Promise.all([
      getJcplayBalance(),
      getJcplayProductList(product),
      getJcplayProducts(),
      fetch('https://api.ipify.org?format=json').then((r) => r.json()).catch(() => ({ ip: 'unknown' })),
    ]);

    return NextResponse.json({
      ok: true,
      serverIp: ipRes.ip,
      product,
      balance: balanceRes.data?.smile_points || '0',
      available_products: Array.isArray(productsRes.data) ? productsRes.data : [],
      items: listRes.data?.data?.product || [],
      rawStatus: listRes.httpStatus,
      rawError: listRes.httpStatus !== 200 ? listRes.data : null,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}