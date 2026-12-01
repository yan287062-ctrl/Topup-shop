'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import CelestialBackground from '../../components/CelestialBackground';
import { supabase } from '../../lib/supabase';

declare global {
  interface Window {
    google?: any;
  }
}

const GOOGLE_CLIENT_ID =
  '286346596671-482biac3k4e2fj5hk58n1n56som6gpkq.apps.googleusercontent.com';

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  // Google Sign-In Popup (VPN မလိုဘဲ တိုက်ရိုက်ဝင်ရန်)
  useEffect(() => {
    const initGoogleSignIn = () => {
      if (!window.google || !googleBtnRef.current) return;

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response: any) => {
          if (!response?.credential) return;
          setIsGoogleLoading(true);
          setErrorMsg('');
          try {
            const { error } = await supabase.auth.signInWithIdToken({
              provider: 'google',
              token: response.credential,
            });
            if (error) throw error;
            window.location.href = '/';
          } catch (err: any) {
            setErrorMsg(err.message || 'Google Sign-In failed.');
            setIsGoogleLoading(false);
          }
        },
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 310,
      });
    };

    if (window.google) {
      initGoogleSignIn();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogleSignIn;
    document.body.appendChild(script);
  }, []);

  // Email & Password Sign-In / Sign-Up
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: email,
          password: password,
        });
        if (error) throw error;

        window.location.href = '/';
      } else {
        const { error } = await supabase.auth.signUp({
          email: email,
          password: password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        });
        if (error) throw error;

        alert('Account created successfully! Please sign in.');
        setIsLogin(true);
        setPassword('');
      }
    } catch (error: any) {
      setErrorMsg(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const glassInput =
    'w-full bg-[#191252]/65 border border-[#C3A9E0]/30 rounded-xl px-4 py-3.5 text-white placeholder-[#C3A9E0]/50 text-sm font-semibold focus:outline-none focus:border-[#4C9AB2] focus:bg-[#191252]/85 focus:ring-2 focus:ring-[#4C9AB2]/35 transition-all';

  return (
    <main className="min-h-screen bg-[#191252] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-[#C3A9E0]/40">
      <CelestialBackground />

      <div className="w-full max-w-[410px] bg-gradient-to-br from-[#C3A9E0]/30 via-[#413C8F]/60 to-[#4C9AB2]/35 backdrop-blur-xl rounded-[2rem] border border-[#C3A9E0]/45 p-6 sm:p-8 shadow-[0_25px_60px_rgba(14,10,48,0.85),inset_0_1px_2px_rgba(255,255,255,0.45)] relative z-10 overflow-hidden">
        {/* Logo */}
        <div className="flex justify-center mb-5 relative z-10">
          <Link href="/">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[#C3A9E0]/50 bg-[#281E76]/75 shadow-[0_14px_30px_rgba(14,10,48,0.6)] transition-transform hover:scale-105">
              <img
                src="/new-logo.jpg"
                alt="Paing Gyi Shop"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = 'https://ui-avatars.com/api/?name=PG&background=413C8F&color=F5F0DC';
                }}
              />
            </div>
          </Link>
        </div>

        {/* Headings */}
        <div className="mb-5 relative z-10 text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-[#281E76]/75 border border-[#C3A9E0]/35 text-[#8ee3fc] text-[10px] font-black tracking-widest uppercase mb-2">
            ✦ {isLogin ? 'Welcome Back' : 'Create Account'}
          </span>
          <h2 className="text-2xl font-black text-white mb-1.5 leading-tight">
            <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent italic">
              Paing Gyi Game Shop
            </span>
          </h2>
          <p className="text-[#C3A9E0]/80 text-xs">
            One-click sign in with Google for instant top-ups &amp; wallet access.
          </p>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="mb-4 p-3.5 bg-rose-500/20 border border-rose-400/40 rounded-xl text-rose-200 text-xs text-center font-semibold relative z-10">
            {errorMsg}
          </div>
        )}

        {/* Official Google Sign-In Button */}
        <div className="relative z-10 mb-5 flex flex-col items-center justify-center">
          {isGoogleLoading ? (
            <div className="w-full py-3 rounded-full bg-[#F5F0DC] text-[#191252] text-xs font-black text-center">
              Signing in with Google...
            </div>
          ) : (
            <div ref={googleBtnRef} className="flex justify-center min-h-[44px]" />
          )}
        </div>

        {/* Divider */}
        <div className="relative flex py-2 items-center mb-5 z-10">
          <div className="flex-grow border-t border-[#C3A9E0]/25"></div>
          <span className="flex-shrink mx-3 text-[10px] font-bold uppercase tracking-widest text-[#C3A9E0]/65">
            Or with Email
          </span>
          <div className="flex-grow border-t border-[#C3A9E0]/25"></div>
        </div>

        {/* Email / Password Form */}
        <form onSubmit={handleAuth} className="space-y-3.5 relative z-10">
          {!isLogin && (
            <div>
              <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-1.5">Full Name</label>
              <input
                type="text"
                required={!isLogin}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your Name"
                className={glassInput}
              />
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className={glassInput}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={glassInput}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || isGoogleLoading}
            className="w-full bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white font-black text-xs uppercase tracking-wider py-3.5 rounded-xl border border-[#C3A9E0]/55 shadow-[0_12px_30px_rgba(76,154,178,0.4)] transition-all mt-2 disabled:opacity-50 active:scale-[0.99]"
          >
            {isLoading ? 'Processing...' : isLogin ? 'Sign In with Email' : 'Create Account'}
          </button>
        </form>

        {/* Toggle & Terms */}
        <div className="mt-5 text-center relative z-10">
          <p className="text-xs text-[#C3A9E0]/80 mb-3">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setErrorMsg('');
              }}
              className="text-[#8ee3fc] font-black hover:text-white hover:underline transition-all"
            >
              {isLogin ? 'Create one' : 'Sign in'}
            </button>
          </p>

          <p className="text-[10px] text-[#C3A9E0]/60 leading-relaxed max-w-[280px] mx-auto">
            By continuing, you agree to our{' '}
            <Link href="#" className="text-[#8ee3fc] hover:underline">
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link href="#" className="text-[#8ee3fc] hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </main>
  );
}