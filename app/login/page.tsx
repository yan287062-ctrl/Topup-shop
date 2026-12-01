'use client';

import { useState } from 'react';
import Link from 'next/link';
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

  // ✨ Exact Palette Pastel 3D Glassmorphism Tokens ✨
  const glassInput =
    'w-full bg-[#FEFDF9]/85 border border-[#A4C6E9]/60 rounded-xl px-4 py-3.5 text-[#262A56] placeholder-[#565B89]/60 text-sm font-semibold focus:outline-none focus:border-[#838BCC] focus:bg-[#FEFDF9] focus:ring-2 focus:ring-[#B8AEE3]/45 transition-all shadow-[inset_0_1px_2px_rgba(131,139,204,0.1)]';

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#FADCFE] via-[#FEFDF9] to-[#C7F3F6] text-[#262A56] flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-[#B8AEE3]/50">
      
      {/* 🌟 Pastel Ambient Light Orbs (Exact Palette) 🌟 */}
      <div className="pointer-events-none fixed -top-28 -left-24 w-[440px] h-[440px] rounded-full bg-[#B8AEE3]/55 blur-[130px]" />
      <div className="pointer-events-none fixed top-[25%] -right-24 w-[420px] h-[420px] rounded-full bg-[#A4C6E9]/60 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-28 left-[30%] w-[440px] h-[440px] rounded-full bg-[#C7F3F6]/75 blur-[130px]" />
      
      {/* ==================== PASTEL 3D GLASS LOGIN CARD ==================== */}
      <div className="w-full max-w-[410px] bg-gradient-to-br from-[#FEFDF9]/80 via-[#FADCFE]/45 to-[#C7F3F6]/45 backdrop-blur-2xl rounded-[2rem] border-2 border-[#FEFDF9] p-6 sm:p-8 shadow-[0_24px_55px_rgba(131,139,204,0.3),inset_0_1px_2px_rgba(254,253,249,1)] relative z-10 overflow-hidden">
        
        {/* Logo */}
        <div className="flex justify-center mb-6 relative z-10">
          <Link href="/">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#FEFDF9] bg-[#FEFDF9] shadow-[0_12px_28px_rgba(131,139,204,0.35)] transition-transform hover:scale-105">
              <img
                src="/new-logo.jpg"
                alt="Paing Gyi Shop"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = 'https://ui-avatars.com/api/?name=PG&background=838BCC&color=FEFDF9';
                }}
              />
            </div>
          </Link>
        </div>

        {/* Headings */}
        <div className="mb-6 relative z-10">
          <span className="inline-block px-3.5 py-1 rounded-full bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] text-[#FEFDF9] text-[10px] font-black tracking-widest uppercase mb-2.5 shadow-sm">
            {isLogin ? 'Sign In' : 'Sign Up'}
          </span>
          <h2 className="text-2xl font-black text-[#262A56] mb-2 leading-tight">
            {isLogin ? 'Continue to ' : 'Create Account for '}
            <span className="text-[#838BCC] italic">
              Paing Gyi Game Shop
            </span>
          </h2>
          <p className="text-[#565B89] text-xs font-semibold leading-relaxed">
            Faster top ups, saved history, member discounts active immediately.
          </p>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="mb-4 p-3.5 bg-rose-500/15 backdrop-blur-xl border border-rose-400/40 rounded-xl text-rose-700 text-xs text-center font-bold relative z-10">
            {errorMsg}
          </div>
        )}

        {/* Form Fields */}
        <form onSubmit={handleAuth} className="space-y-4 relative z-10">
          
          {!isLogin && (
            <div>
              <label className="block text-[10px] font-black text-[#494E7A] uppercase tracking-wider mb-2">Full Name</label>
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
            <label className="block text-[10px] font-black text-[#494E7A] uppercase tracking-wider mb-2">Email Address</label>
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
            <label className="block text-[10px] font-black text-[#494E7A] uppercase tracking-wider mb-2">Password</label>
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
            className="w-full bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] hover:opacity-95 text-[#FEFDF9] font-black text-sm uppercase tracking-wider py-3.5 rounded-xl border border-[#FEFDF9]/75 shadow-[0_12px_28px_rgba(131,139,204,0.45),inset_0_1px_1px_rgba(254,253,249,0.75)] transition-all mt-4 disabled:opacity-50 active:scale-[0.99]"
          >
            {isLoading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
          </button>
        </form>

        {/* Toggle & Terms */}
        <div className="mt-6 text-center relative z-10">
          <p className="text-xs text-[#565B89] font-semibold mb-4">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button 
              type="button"
              onClick={() => { setIsLogin(!isLogin); setErrorMsg(''); }} 
              className="text-[#838BCC] font-black hover:text-[#262A56] hover:underline transition-all"
            >
              {isLogin ? 'Create one' : 'Sign in'}
            </button>
          </p>
          
          <p className="text-[10px] text-[#565B89]/80 font-medium leading-relaxed max-w-[280px] mx-auto">
            By {isLogin ? 'signing in' : 'creating an account'}, you agree to our{' '}
            <Link href="#" className="text-[#838BCC] font-bold hover:underline">Terms &amp; Conditions</Link> and{' '}
            <Link href="#" className="text-[#838BCC] font-bold hover:underline">Privacy Policy</Link>.
          </p>
        </div>

      </div>
    </main>
  );
}