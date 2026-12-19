import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { checkStoreGuards, getServiceSupabase } from '../../../../lib/server-supabase';

export const runtime = 'nodejs';

interface TelegramWebAppUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

function verifyTelegramInitData(initData: string, botToken: string): {
  valid: boolean;
  user?: TelegramWebAppUser;
  error?: string;
} {
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return { valid: false, error: 'Missing Telegram hash' };

    const authDate = Number(params.get('auth_date') || 0);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!authDate || Math.abs(nowSec - authDate) > 86400) {
      return { valid: false, error: 'Telegram session expired. Please reopen the Mini App.' };
    }

    params.delete('hash');
    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');

    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(botToken)
      .digest();

    const computedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    const a = Buffer.from(computedHash, 'hex');
    const b = Buffer.from(hash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false, error: 'Invalid Telegram signature' };
    }

    const userRaw = params.get('user');
    if (!userRaw) return { valid: false, error: 'Missing Telegram user payload' };

    const user = JSON.parse(userRaw) as TelegramWebAppUser;
    if (!user?.id) return { valid: false, error: 'Invalid Telegram user ID' };

    return { valid: true, user };
  } catch (err: any) {
    return { valid: false, error: err?.message || 'Unable to verify initData' };
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const initData = String(body?.initData || '').trim();
    if (!initData) {
      return NextResponse.json({ ok: false, error: 'Missing initData' }, { status: 400 });
    }

    const botToken =
      process.env.TELEGRAM_WEBAPP_BOT_TOKEN?.trim() ||
      process.env.TELEGRAM_BOT_TOKEN?.trim();

    if (!botToken) {
      return NextResponse.json(
        { ok: false, error: 'Missing TELEGRAM_WEBAPP_BOT_TOKEN on server' },
        { status: 500 }
      );
    }

    const verified = verifyTelegramInitData(initData, botToken);
    if (!verified.valid || !verified.user) {
      return NextResponse.json(
        { ok: false, error: verified.error || 'Unauthorized Telegram WebApp' },
        { status: 401 }
      );
    }

    const tgUser = verified.user;
    const email = `tg_${tgUser.id}@tma.painggyishop.cyou`;
    const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim() || `TG User ${tgUser.id}`;

    const guard = await checkStoreGuards(email, String(tgUser.id));
    if (guard.blocked) {
      return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status });
    }

    const supabase = getServiceSupabase();

    // 1) Try generating magiclink for existing user first; create user if not registered yet
    let { data: linkData, error: linkErr } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email,
    });

    if (linkErr || !linkData?.properties?.hashed_token) {
      const { error: createErr } = await supabase.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: {
          provider: 'telegram_mini_app',
          telegram_id: tgUser.id,
          telegram_username: tgUser.username || '',
          full_name: fullName,
          avatar_url: tgUser.photo_url || '',
        },
      });

      if (createErr && !String(createErr.message || '').toLowerCase().includes('already')) {
        return NextResponse.json({ ok: false, error: createErr.message }, { status: 500 });
      }

      const retry = await supabase.auth.admin.generateLink({
        type: 'magiclink',
        email,
      });
      linkData = retry.data;
      linkErr = retry.error;
    }

    const hashedToken = linkData?.properties?.hashed_token;
    if (linkErr || !hashedToken) {
      return NextResponse.json(
        { ok: false, error: linkErr?.message || 'Failed to create Telegram login session' },
        { status: 500 }
      );
    }

    // 2) Ensure users_wallet row exists (never overwrite existing balance)
    const { data: existingWallet } = await supabase
      .from('users_wallet')
      .select('email')
      .ilike('email', email)
      .maybeSingle();

    if (!existingWallet) {
      await supabase.from('users_wallet').insert([{ email, balance: 0 }]);
    }

    return NextResponse.json({
      ok: true,
      email,
      hashedToken,
      telegramUser: {
        id: tgUser.id,
        username: tgUser.username || '',
        fullName,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Telegram WebApp auth failed' },
      { status: 500 }
    );
  }
}