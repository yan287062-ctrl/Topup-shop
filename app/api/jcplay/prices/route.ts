import { NextRequest, NextResponse } from 'next/server';
import {
  getJcplayBalanceCached,
  getJcplayProductListCached,
  getJcplayProductsCached,
  getJcProxyInfo,
  type JcRes,
} from '../../../../lib/jcplay';
import { isValidInternalAdmin } from '../../../../lib/server-supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED_ORIGINS = new Set([
  'https://painggyishop.cyou',
  'https://www.painggyishop.cyou',
  'https://admin.painggyishop.cyou',
]);

function getCorsHeaders(req: NextRequest) {
  const origin = req.headers.get('origin') || '';
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://painggyishop.cyou';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-internal-secret',
  };
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders(req) });
}

export async function GET(req: NextRequest) {
  const corsHeaders = getCorsHeaders(req);
  const { searchParams } = new URL(req.url);
  const product = (searchParams.get('product') || 'smileonecode').trim();
  const onlyList = searchParams.get('only') === 'list';

  const forceRefresh = searchParams.get('refresh') === '1' && isValidInternalAdmin(req);
  const proxyInfo = getJcProxyInfo();

  try {
    let balanceRes: JcRes | null = null;
    let productsRes: JcRes | null = null;
    let listRes: JcRes;

    if (onlyList) {
      listRes = await getJcplayProductListCached(product, forceRefresh);
    } else {
      [balanceRes, productsRes, listRes] = await Promise.all([
        getJcplayBalanceCached(forceRefresh),
        getJcplayProductsCached(forceRefresh),
        getJcplayProductListCached(product, forceRefresh),
      ]);
    }

    const allOk = onlyList
      ? listRes.status === 200
      : balanceRes?.status === 200 &&
        productsRes?.status === 200 &&
        listRes.status === 200;

    const cacheHeaders: Record<string, string> =
      allOk && !forceRefresh
        ? {
            'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
            'Vercel-CDN-Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
          }
        : {
            'Cache-Control': 'no-store',
          };

    return NextResponse.json(
      {
        ok: true,
        serverIp: proxyInfo.hasProxy ? 'proxied-via-fixie' : 'direct-vercel',
        hasProxy: proxyInfo.hasProxy,
        proxyEnvUsed: proxyInfo.proxyEnvUsed,
        hasUid: Boolean(process.env.JCPLAY_UID || process.env.JC_UID),
        hasApiKey: Boolean(process.env.JCPLAY_API_KEY || process.env.JC_API_KEY),
        cached: {
          balance: balanceRes?.fromCache ?? null,
          products: productsRes?.fromCache ?? null,
          list: listRes.fromCache ?? false,
        },
        balanceRes,
        pointsRes: balanceRes,
        productsRes,
        listRes,
      },
      { headers: { ...corsHeaders, ...cacheHeaders } }
    );
  } catch (err: any) {
    return NextResponse.json(
      {
        ok: false,
        hasProxy: proxyInfo.hasProxy,
        proxyEnvUsed: proxyInfo.proxyEnvUsed,
        error: err.message,
      },
      { status: 500, headers: { ...corsHeaders, 'Cache-Control': 'no-store' } }
    );
  }
}