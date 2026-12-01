'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // ဖောင်ဒေတာများ
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  // Email & Password ဖြင့် ဝင်မည့်/စာရင်းသွင်းမည့် လုပ်ဆောင်ချက်
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      if (isLogin) {
        // Sign In (Login ဝင်ခြင်း)
        const { error } = await supabase.auth.signInWithPassword({
          email: email,
          password: password,
        });
        if (error) throw error;
        
        // အောင်မြင်ပါက ပင်မစာမျက်နှာသို့ ပြန်သွားမည်
        window.location.href = '/'; 

      } else {
        // Sign Up (အကောင့်အသစ်ဖွင့်ခြင်း)
        const { error } = await supabase.auth.signUp({
          email: email,
          password: password,
          options: {
            data: {
              full_name: fullName,
            }
          }
        });
        if (error) throw error;
        
        // အောင်မြင်ပါက Alert ပြပြီး Login သို့ ပြောင်းပေးမည်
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

  // ✨ 3D Glassmorphism Reusable Style Tokens ✨
  const glassInput =
    'w-full bg-white/[0.07] border border-white/20 rounded-xl px-4 py-3.5 text-white placeholder-white/40 text-sm font-semibold focus:outline-none focus:border-indigo-400 focus:bg-white/[0.11] focus:ring-2 focus:ring-indigo-400/30 transition-all shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]';

  return (
    <main className="min-h-screen bg-[#06060c] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-indigo-500/40">
      
      {/* 🌟 3D Ambient Light Orbs (Behind Glass Layer) 🌟 */}
      <div className="pointer-events-none fixed -top-28 -left-24 w-[440px] h-[440px] rounded-full bg-indigo-600/35 blur-[140px]" />
      <div className="pointer-events-none fixed top-[25%] -right-24 w-[420px] h-[420px] rounded-full bg-purple-600/30 blur-[140px]" />
      <div className="pointer-events-none fixed -bottom-28 left-[30%] w-[420px] h-[420px] rounded-full bg-amber-500/20 blur-[140px]" />
      
      {/* ==================== 3D GLASS LOGIN CARD ==================== */}
      <div className="w-full max-w-[410px] bg-gradient-to-br from-white/[0.08] via-indigo-500/[0.06] to-purple-500/[0.07] backdrop-blur-2xl rounded-[2rem] border border-white/25 p-6 sm:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.8),inset_0_1px_2px_rgba(255,255,255,0.45)] relative z-10 overflow-hidden">
        
        {/* Subtle Internal Specular Highlights */}
        <div className="pointer-events-none absolute -top-14 -right-14 w-36 h-36 rounded-full bg-indigo-400/25 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-14 -left-14 w-36 h-36 rounded-full bg-amber-400/15 blur-2xl" />

        {/* Logo */}
        <div className="flex justify-center mb-6 relative z-10">
          <Link href="/">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border border-white/35 bg-white/10 shadow-[0_14px_30px_rgba(99,102,241,0.4),inset_0_1px_2px_rgba(255,255,255,0.55)] transition-transform hover:scale-105">
              <img
                src="/new-logo.jpg"
                alt="Paing Gyi Shop"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = 'https://ui-avatars.com/api/?name=PG&background=6366f1&color=fff';
                }}
              />
            </div>
          </Link>
        </div>

        {/* Headings */}
        <div className="mb-6 relative z-10">
          <span className="inline-block px-3 py-1 rounded-full bg-white/[0.08] border border-white/20 text-indigo-200 text-[10px] font-black tracking-widest uppercase mb-2.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)]">
            {isLogin ? 'Sign In' : 'Sign Up'}
          </span>
          <h2 className="text-2xl font-black text-white mb-2 leading-tight">
            {isLogin ? 'Continue to ' : 'Create Account for '}
            <span className="bg-gradient-to-r from-indigo-300 via-purple-300 to-amber-200 bg-clip-text text-transparent italic">
              Paing Gyi Game Shop
            </span>
          </h2>
          <p className="text-white/55 text-xs leading-relaxed">
            Faster top ups, saved history, member discounts active immediately.
          </p>
        </div>

        {/* Error Message ပြရန်နေရာ */}
        {errorMsg && (
          <div className="mb-4 p-3.5 bg-rose-500/15 backdrop-blur-xl border border-rose-400/35 rounded-xl text-rose-200 text-xs text-center font-semibold shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] relative z-10">
            {errorMsg}
          </div>
        )}

        {/* Form Fields */}
        <form onSubmit={handleAuth} className="space-y-4 relative z-10">
          
          {!isLogin && (
            <div>
              <label className="block text-[10px] font-bold text-white/65 uppercase tracking-wider mb-2">Full Name</label>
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

          {/* Email Input */}
          <div>
            <label className="block text-[10px] font-bold text-white/65 uppercase tracking-wider mb-2">Email Address</label>
            <input 
              type="email" 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com" 
              className={glassInput}
            />
          </div>

          {/* Password Input */}
          <div>
            <label className="block text-[10px] font-bold text-white/65 uppercase tracking-wider mb-2">Password</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••" 
              className={glassInput}
            />
          </div>

          {/* Main Button */}
          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-indigo-500/90 via-purple-500/90 to-pink-500/85 hover:from-indigo-500 hover:to-pink-500 text-white font-black text-sm uppercase tracking-wider py-3.5 rounded-xl border border-white/40 shadow-[0_12px_30px_rgba(99,102,241,0.45),inset_0_1px_1px_rgba(255,255,255,0.55)] transition-all mt-4 disabled:opacity-50 active:scale-[0.99]"
          >
            {isLoading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
          </button>
        </form>

        {/* Toggle & Terms */}
        <div className="mt-6 text-center relative z-10">
          <p className="text-xs text-white/60 mb-4">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button 
              type="button"
              onClick={() => { setIsLogin(!isLogin); setErrorMsg(''); }} 
              className="text-indigo-300 font-black hover:text-white hover:underline transition-all"
            >
              {isLogin ? 'Create one' : 'Sign in'}
            </button>
          </p>
          
          <p className="text-[10px] text-white/45 leading-relaxed max-w-[280px] mx-auto">
            By {isLogin ? 'signing in' : 'creating an account'}, you agree to our{' '}
            <Link href="#" className="text-indigo-300 hover:underline">Terms &amp; Conditions</Link> and{' '}
            <Link href="#" className="text-indigo-300 hover:underline">Privacy Policy</Link>.
          </p>
        </div>

      </div>
    </main>
  );
}