import { createClient } from '@supabase/supabase-js';

export function getServiceSupabase() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getAuthenticatedUser(request: Request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;

  const supabase = getServiceSupabase();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user?.email) return null;

  return { id: data.user.id, email: data.user.email.toLowerCase() };
}

export function isValidInternalAdmin(request: Request): boolean {
  const expected = process.env.INTERNAL_ADMIN_SECRET;
  const provided = request.headers.get('x-internal-secret') || '';
  return Boolean(expected && expected.length >= 16 && provided === expected);
}

export async function checkStoreGuards(email?: string, playerId?: string, itemId?: string) {
  const supabase = getServiceSupabase();
  const [settingsRes, banRes] = await Promise.all([
    supabase.from('store_settings').select('value').eq('key', 'main').maybeSingle(),
    supabase.from('blacklisted_users').select('identifier, reason'),
  ]);

  const settings = settingsRes.data?.value || {};
  if (settings.maintenance_mode) {
    return {
      blocked: true,
      status: 503,
      error: settings.maintenance_message || 'Store is currently under maintenance.',
    };
  }

  if (itemId && Array.isArray(settings.out_of_stock_ids) && settings.out_of_stock_ids.includes(itemId)) {
    return {
      blocked: true,
      status: 400,
      error: 'This item is currently Out of Stock.',
    };
  }

  const bannedRows = banRes.data || [];
  const checkTargets = [email?.toLowerCase(), playerId?.toLowerCase()].filter(Boolean) as string[];
  const hit = bannedRows.find((b: any) => checkTargets.includes(String(b.identifier || '').toLowerCase()));
  if (hit) {
    return {
      blocked: true,
      status: 403,
      error: 'Account is temporarily restricted. Please contact Admin.',
    };
  }

  return { blocked: false, settings };
}
