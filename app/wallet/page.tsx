'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import CelestialBackground from '../../components/CelestialBackground';
import MyanMyanPayBox from '../../components/MyanMyanPayBox';
import { supabase } from '../../lib/supabase';

export default function WalletPage() {
  const [userEmail, setUserEmail] = useState<string>('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [topupMode, setTopupMode] = useState<'mmqr' | 'manual'>('mmqr');

  const [amount, setAmount] = useState<number | string>(50000);
  const [selectedMethod, setSelectedMethod] = useState('Wave Pay');
  const [step, setStep] = useState<'form' | 'detail'>('form');
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploaded, setIsUploaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [invoiceCopied, setInvoiceCopied] = useState(false);

  const [invoiceCode, setInvoiceCode] = useState('');
  const [timeLeft, setTimeLeft] = useState(600);

  const fetchBalance = useCallback(async (email: string) => {
    if (!email) return;
    const { data } = await supabase
      .from('users_wallet')
      .select('balance')
      .ilike('email', email)
      .maybeSingle();
    if (data && data.balance !== undefined && data.balance !== null) {
      setWalletBalance(Number(data.balance) || 0);
    }
  }, []);

  const generateInvoiceCode = () => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const randomHex = Math.random().toString(16).substring(2, 10).toUpperCase();
    setInvoiceCode(`DP${year}${month}${day}${randomHex}`);
  };

  useEffect(() => {
    generateInvoiceCode();

    const loadSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) {
        setUserEmail(session.user.email);
        setAccessToken(session.access_token || null);
        fetchBalance(session.user.email);
      }
    };
    loadSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.email) {
        setUserEmail(session.user.email);
        setAccessToken(session.access_token || null);
        fetchBalance(session.user.email);
      } else {
        setUserEmail('');
        setAccessToken(null);
        setWalletBalance(0);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [fetchBalance]);

  useEffect(() => {
    if (step === 'detail' && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [step, timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `00 : ${mins.toString().padStart(2, '0')} : ${secs.toString().padStart(2, '0')}`;
  };

  const presetAmounts = [50000, 100000, 200000, 500000, 1000000];

  const paymentMethods = [
    { id: 'kpay', name: 'KBZ Pay', acc: '09755008854', holder: 'U Ye Paing Oo', img: '/kpay.png' },
    { id: 'wave', name: 'Wave Pay', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/wave.png' },
    { id: 'ayapay', name: 'AYA Pay', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/ayapay.png' },
    { id: 'uabpay', name: 'UAB Pay', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/uabpay.png' },
  ];

  const currentMethodObj = paymentMethods.find((m) => m.name === selectedMethod) || paymentMethods[1];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSlipFile(e.target.files[0]);
    }
  };

  const handleCopy = (text: string, type: 'acc' | 'invoice') => {
    navigator.clipboard.writeText(text);
    if (type === 'acc') {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setInvoiceCopied(true);
      setTimeout(() => setInvoiceCopied(false), 2000);
    }
  };

  const submitTopup = async () => {
    if (!slipFile) {
      alert('ကျေးဇူးပြု၍ ငွေလွှဲပြေစာ (Screenshot) တင်ပေးပါ။');
      return;
    }

    if (!accessToken) {
      alert('ကျေးဇူးပြု၍ အကောင့်အရင် Login ဝင်ပါ။');
      return;
    }

    const numericAmount = Number(amount) || 0;
    if (numericAmount < 3000) {
      alert('အနည်းဆုံး 3,000 MMK ဖြည့်သွင်းရပါမည်။');
      return;
    }

    setIsUploading(true);

    try {
      const fileExt = slipFile.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('receipts').upload(fileName, slipFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('receipts').getPublicUrl(fileName);

      const res = await fetch('/api/wallet-topup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          amount: numericAmount,
          slip_url: publicUrl,
          type: selectedMethod,
          invoice_code: invoiceCode,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Top-up submit failed');
      }

      setIsUploaded(true);
      alert('ငွေဖြည့်တောင်းဆိုမှု အောင်မြင်ပါသည်။ ဤဘောက်ချာကုဒ် (' + invoiceCode + ') ဖြင့် သင့်မှတ်တမ်းကို ပြန်ရှာနိုင်ပါသည်။');
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const glassCard =
    'bg-[#413C8F]/40 backdrop-blur-2xl border border-[#C3A9E0]/30 rounded-3xl shadow-[0_20px_45px_rgba(14,10,48,0.65),inset_0_1px_1px_rgba(195,169,224,0.4)]';
  const glassSubCard =
    'bg-[#281E76]/50 backdrop-blur-xl border border-[#C3A9E0]/25 rounded-2xl shadow-[0_12px_28px_rgba(14,10,48,0.45),inset_0_1px_1px_rgba(195,169,224,0.25)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#C3A9E0]/30 via-[#413C8F]/50 to-[#4C9AB2]/35 backdrop-blur-2xl border border-[#C3A9E0]/45 rounded-3xl shadow-[0_22px_50px_rgba(40,30,118,0.55),inset_0_1px_2px_rgba(255,255,255,0.45)]';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white border border-[#C3A9E0]/55 shadow-[0_12px_30px_rgba(76,154,178,0.45),inset_0_1px_1px_rgba(255,255,255,0.5)]';

  return (
    <main className="min-h-screen bg-[#191252] text-white pb-28 font-sans relative overflow-x-hidden selection:bg-[#C3A9E0]/40">
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-4 space-y-5">
          {/* TOP BALANCE & PAYMENT MODE SWITCHER */}
          <div className={`p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 ${glassCard}`}>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#C3A9E0]/80">Current Wallet Balance</p>
              <p className="text-2xl md:text-3xl font-black text-[#F5F0DC] mt-1">
                {walletBalance.toLocaleString()} <span className="text-sm font-bold text-[#8ee3fc]">MMK</span>
              </p>
              <p className="text-[11px] text-[#C3A9E0]/75 mt-0.5">{userEmail || 'Please login to top up'}</p>
            </div>

            <div className="flex gap-2 bg-[#191252]/70 p-1.5 rounded-2xl border border-[#C3A9E0]/30">
              <button
                type="button"
                onClick={() => {
                  setTopupMode('mmqr');
                  setStep('form');
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all ${
                  topupMode === 'mmqr'
                    ? primaryGlassBtn
                    : 'text-[#C3A9E0] hover:text-white'
                }`}
              >
                ⚡ MMQR Auto (Instant)
              </button>
              <button
                type="button"
                onClick={() => setTopupMode('manual')}
                className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all ${
                  topupMode === 'manual'
                    ? primaryGlassBtn
                    : 'text-[#C3A9E0] hover:text-white'
                }`}
              >
                🧾 Manual Slip
              </button>
            </div>
          </div>

          {/* ==================== MODE 1: INSTANT MMQR (MYANMYANPAY) ==================== */}
          {topupMode === 'mmqr' ? (
            <div className="max-w-xl mx-auto">
              <div className={`p-4 sm:p-6 ${glassCard}`}>
                {!userEmail ? (
                  <div className="text-center py-8 space-y-3">
                    <p className="text-sm font-bold text-[#F5F0DC]">MMQR ဖြင့် ငွေဖြည့်ရန် အကောင့်အရင် Login ဝင်ပေးပါ။</p>
                    <Link href="/login" className={`inline-block px-6 py-3 rounded-2xl text-xs font-black ${primaryGlassBtn}`}>
                      Go to Login
                    </Link>
                  </div>
                ) : (
                  <MyanMyanPayBox
                    accessToken={accessToken}
                    onSuccess={() => {
                      fetchBalance(userEmail);
                    }}
                  />
                )}
              </div>
            </div>
          ) : step === 'form' ? (
            /* ==================== MODE 2: MANUAL SLIP TRANSFER ==================== */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className={`p-6 md:p-7 ${glassCard}`}>
                  <h1 className="text-xl md:text-2xl font-black bg-gradient-to-r from-[#F5F0DC] via-white to-[#C3A9E0] bg-clip-text text-transparent mb-1">
                    Manual Slip Top Up
                  </h1>
                  <p className="text-[#C3A9E0]/75 text-xs mb-6">Transfer directly and upload your payment slip for admin approval.</p>

                  <div className={`mb-6 p-4 md:p-5 ${glassSubCard}`}>
                    <label className="text-xs font-bold text-white block mb-1">Your Account Email</label>
                    <p className="text-[10px] text-[#C3A9E0]/65 mb-3">ဤအကောင့်ထဲသို့ ငွေဖြည့်သွင်းမည်ဖြစ်ပါသည်။</p>

                    <div className="w-full bg-[#191252]/70 border border-[#C3A9E0]/30 rounded-xl px-4 py-3 text-white text-sm font-bold mb-4 opacity-85 cursor-not-allowed">
                      {userEmail || 'Loading email...'}
                    </div>

                    <label className="text-xs font-bold text-white block mb-1">Invoice Code (ဘောက်ချာကုဒ်)</label>
                    <p className="text-[10px] text-[#8ee3fc] mb-2">ငွေဖြည့်မှတ်တမ်း ပြန်လည်ရှာဖွေရာတွင် အသုံးပြုရန်။</p>
                    <div className="flex items-center gap-2">
                      <div className="w-full bg-[#191252]/70 border border-[#C3A9E0]/30 rounded-xl px-4 py-3 text-[#F5F0DC] font-mono font-bold text-sm tracking-wider">
                        {invoiceCode}
                      </div>
                      <button
                        onClick={() => handleCopy(invoiceCode, 'invoice')}
                        className={`px-4 py-3 rounded-xl text-xs font-black transition-all whitespace-nowrap border ${
                          invoiceCopied
                            ? 'bg-emerald-500/35 border-emerald-300/50 text-emerald-200'
                            : primaryGlassBtn
                        }`}
                      >
                        {invoiceCopied ? 'Copied ✓' : 'Copy Code'}
                      </button>
                    </div>
                  </div>

                  <div className="mb-6">
                    <label className="text-xs font-bold text-white block mb-1">Top Up Amount (MMK)</label>
                    <p className="text-[10px] text-[#F5F0DC] font-semibold mb-2.5">Minimum 3,000 MMK.</p>

                    <div className="relative mb-3.5">
                      <span className="absolute right-4 top-3.5 text-[#8ee3fc] text-xs font-black">MMK</span>
                      <input
                        type="number"
                        min="3000"
                        value={amount}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAmount(val === '' ? '' : Number(val));
                        }}
                        className="w-full bg-[#191252]/65 border border-[#C3A9E0]/30 rounded-2xl pl-4 pr-16 py-3 text-white text-lg font-black focus:outline-none focus:border-[#4C9AB2] focus:bg-[#191252]/85 focus:ring-2 focus:ring-[#4C9AB2]/35 transition-all"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {presetAmounts.map((amt) => (
                        <button
                          key={amt}
                          onClick={() => setAmount(amt)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                            amount === amt
                              ? 'bg-gradient-to-r from-[#4C9AB2]/80 via-[#413C8F]/85 to-[#C3A9E0]/70 text-white border border-[#C3A9E0]/60 shadow-[0_8px_20px_rgba(76,154,178,0.4)] -translate-y-0.5'
                              : 'bg-[#281E76]/60 border border-[#C3A9E0]/25 text-[#C3A9E0] hover:text-white hover:border-[#C3A9E0]/55 hover:bg-[#413C8F]/60'
                          }`}
                        >
                          {amt.toLocaleString()} MMK
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-white block mb-1">Payment Method</label>
                    <p className="text-[10px] text-[#C3A9E0]/65 mb-3">Choose one method below.</p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {paymentMethods.map((m) => {
                        const isSelected = selectedMethod === m.name;
                        return (
                          <button
                            key={m.id}
                            onClick={() => setSelectedMethod(m.name)}
                            className={`p-3.5 rounded-2xl text-center transition-all duration-200 ${
                              isSelected
                                ? 'bg-gradient-to-br from-[#4C9AB2]/65 via-[#413C8F]/80 to-[#C3A9E0]/55 backdrop-blur-2xl border-2 border-[#C3A9E0] shadow-[0_12px_28px_rgba(76,154,178,0.45)] -translate-y-0.5'
                                : 'bg-[#281E76]/55 backdrop-blur-xl border border-[#C3A9E0]/25 hover:border-[#C3A9E0]/55 hover:bg-[#413C8F]/60'
                            }`}
                          >
                            <div className="w-10 h-10 mx-auto mb-2 rounded-xl bg-white/95 border border-white flex items-center justify-center p-1 overflow-hidden shadow-md">
                              <img
                                src={m.img}
                                alt={m.name}
                                className="w-full h-full object-contain"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.parentElement!.innerHTML = `<span class="text-[#281E76] font-black text-xs">${m.name[0]}</span>`;
                                }}
                              />
                            </div>
                            <span className="text-xs text-white font-bold block">{m.name}</span>
                            <span className="text-[9px] text-emerald-300 font-semibold">Free</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-1 space-y-6">
                <div className={`sticky top-24 p-5 md:p-6 ${glassIridescentCard}`}>
                  <h3 className="text-[#C3A9E0] text-xs font-black uppercase tracking-widest mb-4 border-b border-[#C3A9E0]/25 pb-3">
                    Summary
                  </h3>

                  <div className="space-y-3.5 mb-6 text-xs">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-[#C3A9E0]/75">Account Email</span>
                      <span className="text-white font-bold truncate max-w-[160px]">{userEmail || 'Not logged in'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#C3A9E0]/75">Invoice Code</span>
                      <span className="text-[#F5F0DC] font-mono font-bold">{invoiceCode}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#C3A9E0]/75">Balance to add</span>
                      <span className="text-white font-bold">{Number(amount).toLocaleString()} MMK</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#C3A9E0]/75">Method</span>
                      <span className="text-white font-bold">{selectedMethod}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center border-t border-[#C3A9E0]/25 pt-4 mb-6">
                    <span className="text-white font-bold text-sm">Total to pay</span>
                    <span className="text-[#F5F0DC] font-black text-lg drop-shadow-[0_0_12px_rgba(245,240,220,0.35)]">
                      {Number(amount).toLocaleString()} MMK
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setStep('detail');
                      setTimeLeft(600);
                    }}
                    disabled={Number(amount) < 3000 || !userEmail}
                    className={`w-full py-3.5 rounded-2xl font-black text-xs md:text-sm uppercase tracking-wider transition-all ${
                      Number(amount) >= 3000 && userEmail
                        ? `${primaryGlassBtn} hover:-translate-y-0.5`
                        : 'bg-[#191252]/55 border border-[#C3A9E0]/20 text-[#C3A9E0]/45 cursor-not-allowed'
                    }`}
                  >
                    {!userEmail ? 'Please Login First' : 'Confirm Top Up'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className={`p-6 md:p-7 relative overflow-hidden ${glassCard}`}>
                <div className="bg-gradient-to-r from-[#4C9AB2]/30 via-[#413C8F]/50 to-[#C3A9E0]/30 border border-[#C3A9E0]/40 text-[#F5F0DC] text-center py-3 rounded-2xl text-xs font-black tracking-wide mb-6">
                  {timeLeft > 0 ? `⏳ Complete within ${formatTime(timeLeft)}` : "⏱ Time's up! Please restart."}
                </div>

                <div className={`mb-6 p-5 ${glassSubCard}`}>
                  <h4 className="text-[#C3A9E0] text-[10px] font-black uppercase tracking-widest mb-3.5">Payment Information</h4>
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center border-b border-[#C3A9E0]/20 pb-2.5">
                      <span className="text-[#C3A9E0]/75">Invoice Code</span>
                      <span className="text-[#F5F0DC] font-mono font-bold tracking-wider">{invoiceCode}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#C3A9E0]/75">Method</span>
                      <span className="text-white font-bold">{selectedMethod}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#C3A9E0]/75">Send to Account</span>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-mono font-black text-sm">{currentMethodObj.acc}</span>
                        <button
                          onClick={() => handleCopy(currentMethodObj.acc, 'acc')}
                          className="p-1.5 rounded-lg bg-[#191252]/75 hover:bg-[#413C8F] border border-[#C3A9E0]/30 text-white transition-all"
                          title="Copy Account Number"
                        >
                          {copied ? (
                            <svg className="w-3.5 h-3.5 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
                          ) : (
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#C3A9E0]/75">Account holder</span>
                      <span className="text-white font-bold">{currentMethodObj.holder}</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-[#C3A9E0]/25 pt-3.5 mt-3">
                      <span className="text-white font-bold">Total to pay</span>
                      <span className="text-[#F5F0DC] font-black text-base md:text-lg">{Number(amount).toLocaleString()} MMK</span>
                    </div>
                  </div>
                </div>

                <div className={`mb-6 p-5 ${glassSubCard}`}>
                  <h4 className="text-[#C3A9E0] text-[10px] font-black uppercase tracking-widest mb-1">Payment Proof</h4>
                  <p className="text-[#C3A9E0]/75 text-[10px] mb-4">Once transferred, upload your payment screenshot below for admin verification.</p>

                  <div className="flex flex-col sm:flex-row gap-3 items-center bg-[#191252]/55 border border-dashed border-[#C3A9E0]/40 rounded-2xl p-3">
                    <label className="w-full sm:w-auto bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] hover:opacity-90 text-[#191252] text-xs font-black px-4 py-2.5 rounded-xl cursor-pointer text-center transition-all">
                      Choose File
                      <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                    </label>
                    <span className="text-[#C3A9E0] text-xs truncate max-w-xs">
                      {slipFile ? slipFile.name : 'No file chosen'}
                    </span>
                  </div>

                  <button
                    onClick={submitTopup}
                    disabled={isUploaded || isUploading || !slipFile || timeLeft <= 0}
                    className={`w-full mt-4 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all ${
                      isUploaded
                        ? 'bg-emerald-500/30 border border-emerald-300/45 text-emerald-200 cursor-not-allowed'
                        : !slipFile || isUploading || timeLeft <= 0
                          ? 'bg-[#191252]/65 border border-[#C3A9E0]/20 text-[#C3A9E0]/45 cursor-not-allowed'
                          : primaryGlassBtn
                    }`}
                  >
                    {isUploading ? 'Uploading...' : isUploaded ? 'Proof Uploaded Successfully ✓' : 'Upload Proof & Request'}
                  </button>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setStep('form');
                      setIsUploaded(false);
                      setSlipFile(null);
                      generateInvoiceCode();
                      setAmount('');
                      setTimeLeft(600);
                    }}
                    className="flex-1 bg-[#281E76]/75 hover:bg-[#413C8F] text-white py-3.5 rounded-2xl text-xs font-bold border border-[#C3A9E0]/30 text-center transition-all"
                  >
                    Top Up Again
                  </button>
                  <Link
                    href="/"
                    className={`flex-1 py-3.5 rounded-2xl text-xs font-black text-center transition-all ${primaryGlassBtn}`}
                  >
                    Back to Home
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}