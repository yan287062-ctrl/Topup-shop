'use client';

import { useState } from 'react';
import Link from 'next/link';
import CelestialBackground from '../../components/CelestialBackground';
import { supabase } from '../../lib/supabase';

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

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
            }
          }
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

  // ✨ Celestial Dreams 3D Glass Input ✨
  const glassInput =
    'w-full bg-[#191252]/65 border border-[#C3A9E0]/30 rounded-xl px-4 py-3.5 text-white placeholder-[#C3A9E0]/50 text-sm font-semibold focus:outline-none focus:border-[#4C9AB2] focus:bg-[#191252]/85 focus:ring-2 focus:ring-[#4C9AB2]/35 transition-all shadow-[inset_0_1px_1px_rgba(195,169,224,0.2)]';

  return (
    <main className="min-h-screen bg-[#191252] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-[#C3A9E0]/40">
      
      {/* 🌟 Animated Shooting Stars, Twinkling Sky & Crescent Moon 🌟 */}
      <CelestialBackground />
      
      {/* ==================== CELESTIAL 3D GLASS LOGIN CARD ==================== */}
      <div className="w-full max-w-[410px] bg-gradient-to-br from-[#C3A9E0]/30 via-[#413C8F]/55 to-[#4C9AB2]/35 backdrop-blur-2xl rounded-[2rem] border border-[#C3A9E0]/45 p-6 sm:p-8 shadow-[0_25px_60px_rgba(14,10,48,0.85),inset_0_1px_2px_rgba(255,255,255,0.45)] relative z-10 overflow-hidden">
        
        {/* Logo */}
        <div className="flex justify-center mb-6 relative z-10">
          <Link href="/">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[#C3A9E0]/50 bg-[#281E76]/75 shadow-[0_14px_30px_rgba(14,10,48,0.6),inset_0_1px_2px_rgba(255,255,255,0.45)] transition-transform hover:scale-105">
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
        <div className="mb-6 relative z-10">
          <span className="inline-block px-3 py-1 rounded-full bg-[#281E76]/75 border border-[#C3A9E0]/35 text-[#8ee3fc] text-[10px] font-black tracking-widest uppercase mb-2.5">
            ✦ {isLogin ? 'Sign In' : 'Sign Up'}
          </span>
          <h2 className="text-2xl font-black text-white mb-2 leading-tight">
            {isLogin ? 'Continue to ' : 'Create Account for '}
            <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent italic">
              Paing Gyi Game Shop
            </span>
          </h2>
          <p className="text-[#C3A9E0]/80 text-xs leading-relaxed">
            Faster top ups, saved history, member discounts active immediately.
          </p>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="mb-4 p-3.5 bg-rose-500/20 backdrop-blur-xl border border-rose-400/40 rounded-xl text-rose-200 text-xs text-center font-semibold relative z-10">
            {errorMsg}
          </div>
        )}

        {/* Form Fields */}
        <form onSubmit={handleAuth} className="space-y-4 relative z-10">
          
          {!isLogin && (
            <div>
              <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-2">Full Name</label>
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
            <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-2">Email Address</label>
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
            <label className="block text-[10px] font-bold text-[#C3A9E0] uppercase tracking-wider mb-2">Password</label>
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
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white font-black text-sm uppercase tracking-wider py-3.5 rounded-xl border border-[#C3A9E0]/55 shadow-[0_12px_30px_rgba(76,154,178,0.45),inset_0_1px_1px_rgba(255,255,255,0.5)] transition-all mt-4 disabled:opacity-50 active:scale-[0.99]"
          >
            {isLoading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
          </button>
        </form>

        {/* Toggle & Terms */}
        <div className="mt-6 text-center relative z-10">
          <p className="text-xs text-[#C3A9E0]/80 mb-4">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button 
              type="button"
              onClick={() => { setIsLogin(!isLogin); setErrorMsg(''); }} 
              className="text-[#8ee3fc] font-black hover:text-white hover:underline transition-all"
            >
              {isLogin ? 'Create one' : 'Sign in'}
            </button>
          </p>
          
          <p className="text-[10px] text-[#C3A9E0]/60 leading-relaxed max-w-[280px] mx-auto">
            By {isLogin ? 'signing in' : 'creating an account'}, you agree to our{' '}
            <Link href="#" className="text-[#8ee3fc] hover:underline">Terms &amp; Conditions</Link> and{' '}
            <Link href="#" className="text-[#8ee3fc] hover:underline">Privacy Policy</Link>.
          </p>
        </div>

      </div>
    </main>
  );
}