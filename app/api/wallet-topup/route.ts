import { NextResponse } from 'next/server';
import { checkStoreGuards, getAuthenticatedUser, getServiceSupabase } from '../../../lib/server-supabase';

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ ok: false, error: 'Please log in first.' }, { status: 401 });
    }

    const guard = await checkStoreGuards(user.email);
    if (guard.blocked) {
      return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status });
    }

    const body = await request.json();
    const amount = Math.floor(Number(body?.amount || 0));
    const slipUrl = String(body?.slip_url || '').trim();

    if (!Number.isFinite(amount) || amount < 500 || amount > 5000000) {
      return NextResponse.json({ ok: false, error: 'Invalid top-up amount (500 - 5,000,000 Ks).' }, { status: 400 });
    }
    if (!slipUrl.startsWith('http')) {
      return NextResponse.json({ ok: false, error: 'Valid payment slip URL is required.' }, { status: 400 });
    }

    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('wallet_history')
      .insert([{ email: user.email, amount, slip_url: slipUrl, status: 'pending' }])
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ ok: true, topup: data });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Top-up submit failed' }, { status: 500 });
  }
}
