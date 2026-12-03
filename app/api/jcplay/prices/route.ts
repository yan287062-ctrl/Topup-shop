import { NextRequest, NextResponse } from 'next/server';
import {
  getJcplayBalance,
  getJcplayProductList,
  getJcplayProducts,
} from '../../../../lib/jcplay';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const product = searchParams.get('product') || 'smileonecode';

  try {
    const [balanceRes, productsRes, listRes, ipRes] = await Promise.all([
      getJcplayBalance(),
      getJcplayProducts(),
      getJcplayProductList(product),
      fetch('https://api.ipify.org?format=json')
        .then((r) => r.json())
        .catch(() => ({ ip: 'unknown' })),
    ]);

    return NextResponse.json(
      {
        ok: true,
        serverIp: ipRes.ip,
        hasUid: Boolean(process.env.JCPLAY_UID),
        hasApiKey: Boolean(process.env.JCPLAY_API_KEY),
        balanceRes,
        pointsRes: balanceRes,
        productsRes,
        listRes,
      },
      { headers: corsHeaders }
    );
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message },
      { status: 500, headers: corsHeaders }
    );
  }
}