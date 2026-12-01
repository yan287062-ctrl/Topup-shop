import { NextRequest, NextResponse } from 'next/server';

const SUPABASE_URL = 'https://lejfhsuwajmzikmudmcs.supabase.co';

async function proxySupabase(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> | { path: string[] } }
) {
  const resolvedParams = await Promise.resolve(context.params);
  const pathStr = resolvedParams.path.join('/');
  const search = req.nextUrl.search || '';
  const targetUrl = `${SUPABASE_URL}/${pathStr}${search}`;
  const origin = req.nextUrl.origin;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (!['host', 'connection', 'content-length', 'accept-encoding'].includes(lower)) {
      headers.set(key, value);
    }
  });

  const hasBody = !['GET', 'HEAD'].includes(req.method);
  const body = hasBody ? await req.arrayBuffer() : undefined;

  const response = await fetch(targetUrl, {
    method: req.method,
    headers,
    body,
    redirect: 'manual',
  });

  const resHeaders = new Headers();
  response.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(lower)) {
      resHeaders.append(key, value);
    }
  });

  const location = response.headers.get('location');
  if (location) {
    const originalCallback = `${SUPABASE_URL}/auth/v1/callback`;
    const proxyCallback = `${origin}/api/supabase/auth/v1/callback`;

    const rewritten = location
      .replaceAll(encodeURIComponent(originalCallback), encodeURIComponent(proxyCallback))
      .replaceAll(originalCallback, proxyCallback)
      .replaceAll(SUPABASE_URL, `${origin}/api/supabase`);

    resHeaders.set('location', rewritten);
  }

  const resBody = await response.arrayBuffer();
  return new NextResponse(resBody, {
    status: response.status,
    statusText: response.statusText,
    headers: resHeaders,
  });
}

export const GET = proxySupabase;
export const POST = proxySupabase;
export const PUT = proxySupabase;
export const PATCH = proxySupabase;
export const DELETE = proxySupabase;
export const OPTIONS = proxySupabase;