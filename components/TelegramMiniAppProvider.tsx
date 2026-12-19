'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
        initDataUnsafe?: {
          user?: {
            id: number;
            username?: string;
            first_name?: string;
          };
        };
        ready: () => void;
        expand: () => void;
        setHeaderColor?: (color: string) => void;
        setBackgroundColor?: (color: string) => void;
        BackButton?: {
          show: () => void;
          hide: () => void;
          onClick: (cb: () => void) => void;
          offClick: (cb: () => void) => void;
        };
      };
    };
  }
}

const TMA_RELOAD_GUARD_KEY = 'pg_tma_session_reloaded';

export default function TelegramMiniAppProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const authStartedRef = useRef(false);
  const [banner, setBanner] = useState<string>('');

  // 1) Sync Telegram native BackButton with Next.js route
  useEffect(() => {
    const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;
    if (!tg?.initData || !tg.BackButton) return;

    const handleBack = () => {
      if (window.history.length > 1) {
        router.back();
      } else {
        router.push('/');
      }
    };

    if (pathname && pathname !== '/') {
      tg.BackButton.show();
      tg.BackButton.onClick(handleBack);
    } else {
      tg.BackButton.hide();
    }

    return () => {
      try {
        tg.BackButton?.offClick(handleBack);
      } catch {}
    };
  }, [pathname, router]);

  // 2) Detect Telegram Mini App, expand viewport, and run Auto-Login
  useEffect(() => {
    let cancelled = false;
    let attempts = 0;

    const runAutoLogin = async () => {
      const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;
      if (!tg || !tg.initData) {
        if (attempts < 12 && !cancelled) {
          attempts += 1;
          setTimeout(runAutoLogin, 250);
        }
        return;
      }

      try {
        tg.ready();
        tg.expand();
        tg.setHeaderColor?.('#191252');
        tg.setBackgroundColor?.('#191252');
        document.documentElement.classList.add('is-telegram-webapp');
      } catch {}

      if (authStartedRef.current) return;
      authStartedRef.current = true;

      try {
        const tgUserId = tg.initDataUnsafe?.user?.id;
        const expectedEmail = tgUserId ? `tg_${tgUserId}@tma.painggyishop.cyou` : '';

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user?.email && (!expectedEmail || session.user.email.toLowerCase() === expectedEmail)) {
          return;
        }

        const res = await fetch('/api/telegram/webapp-auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData: tg.initData }),
        });

        const data = await res.json();
        if (!res.ok || !data?.ok || !data?.hashedToken) {
          console.error('Telegram Mini App auto-login error:', data?.error);
          return;
        }

        let verifyRes = await supabase.auth.verifyOtp({
          token_hash: data.hashedToken,
          type: 'magiclink',
        });

        if (verifyRes.error) {
          verifyRes = await supabase.auth.verifyOtp({
            token_hash: data.hashedToken,
            type: 'email',
          });
        }

        if (verifyRes.error) {
          console.error('Supabase OTP verify error:', verifyRes.error.message);
          return;
        }

        const label = data.telegramUser?.username
          ? `@${data.telegramUser.username}`
          : data.telegramUser?.fullName || 'Telegram';
        setBanner(`⚡ ${label} ဖြင့် Auto-Login ဝင်ပြီးပါပြီ`);

        // Refresh once so all pages immediately pick up the new Supabase session & wallet balance
        try {
          if (!sessionStorage.getItem(TMA_RELOAD_GUARD_KEY)) {
            sessionStorage.setItem(TMA_RELOAD_GUARD_KEY, '1');
            window.location.reload();
            return;
          }
        } catch {}

        setTimeout(() => setBanner(''), 3000);
      } catch (err) {
        console.error('Telegram Mini App init failed:', err);
      }
    };

    runAutoLogin();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      {banner && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[90] px-4 py-2 rounded-full bg-emerald-500/90 text-white text-xs font-bold shadow-lg backdrop-blur-md whitespace-nowrap">
          {banner}
        </div>
      )}
      {children}
    </>
  );
}