'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import CelestialBackground from '../../components/CelestialBackground';
import MyanMyanPayQRCard, { ActiveMMQRPayment } from '../../components/MyanMyanPayQRCard';
import { calculateMmqrFee, getMmqrFeeLabel } from '../../lib/mmpay-config';
import { supabase } from '../../lib/supabase';

const WALLET_MMQR_STORAGE_KEY = 'pg_active_mmpay_tx';

function formatYangonDate(dateInput?: string | Date): string {
  try {
    const d = dateInput ? new Date(dateInput) : new Date();
    return d.toLocaleString('en-GB', {
      timeZone: 'Asia/Yangon',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return new Date().toLocaleString();
  }
}

export default function WalletPage() {
  const [userEmail, setUserEmail] = useState<string>('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [recentTopups, setRecentTopups] = useState<any[]>([]);

  const [amount, setAmount] = useState<number | string>(10000);
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [step, setStep] = useState<'form' | 'detail' | 'mmqr'>('form');

  const [activeMmqr, setActiveMmqr] = useState<(ActiveMMQRPayment & { createdAt?: string }) | null>(null);
  const [mmqrSecondsLeft, setMmqrSecondsLeft] = useState<number>(900);
  const [mmqrLoading, setMmqrLoading] = useState(false);
  const [mmqrCancelling, setMmqrCancelling] = useState(false);
  const [mmqrError, setMmqrError] = useState('');
  const [mmqrSuccessAmt, setMmqrSuccessAmt] = useState<number | null>(null);
  const notifiedOrderRef = useRef<string | null>(null);

  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipPreview, setSlipPreview] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [isUploaded, setIsUploaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [invoiceCode, setInvoiceCode] = useState('');
  const [manualCreatedAt, setManualCreatedAt] = useState('');
  const [timeLeft, setTimeLeft] = useState(600);

  const saveMmqrCache = (payment: (ActiveMMQRPayment & { createdAt?: string }) | null) => {
    try {
      if (payment && payment.status === 'PENDING') {
        localStorage.setItem(WALLET_MMQR_STORAGE_KEY, JSON.stringify(payment));
      } else {
        localStorage.removeItem(WALLET_MMQR_STORAGE_KEY);
      }
    } catch {}
  };

  const fetchWalletData = useCallback(async (email: string) => {
    if (!email) return;
    const [{ data: balRow }, { data: histRows }] = await Promise.all([
      supabase.from('users_wallet').select('balance').ilike('email', email).maybeSingle(),
      supabase
        .from('wallet_history')
        .select('id, invoice_code, amount, status, type, created_at')
        .ilike('email', email)
        .order('created_at', { ascending: false })
        .limit(5),
    ]);
    if (balRow && balRow.balance !== undefined && balRow.balance !== null) {
      setWalletBalance(Number(balRow.balance) || 0);
    }
    if (Array.isArray(histRows)) {
      setRecentTopups(histRows);
    }
  }, []);

  const generateInvoiceCode = () => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const randomHex = Math.random().toString(16).substring(2, 10).toUpperCase();
    setInvoiceCode(`DP${year}${month}${day}${randomHex}`);
    setManualCreatedAt(formatYangonDate(date));
  };

  useEffect(() => {
    generateInvoiceCode();
    const loadSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) {
        setUserEmail(session.user.email);
        setAccessToken(session.access_token || null);
        fetchWalletData(session.user.email);
      }
    };
    loadSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.email) {
        setUserEmail(session.user.email);
        setAccessToken(session.access_token || null);
        fetchWalletData(session.user.email);
      } else {
        setUserEmail('');
        setAccessToken(null);
        setWalletBalance(0);
        setRecentTopups([]);
      }
    });
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [fetchWalletData]);

  // Compliance UX 02 & 04: Restore active pending MMQR on page refresh
  useEffect(() => {
    if (!accessToken) return;
    try {
      const cached = localStorage.getItem(WALLET_MMQR_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.orderId && new Date(parsed.expiresAt).getTime() > Date.now()) {
          setActiveMmqr(parsed);
          setSelectedMethod('MMQR');
          setStep('mmqr');
        } else {
          localStorage.removeItem(WALLET_MMQR_STORAGE_KEY);
        }
      }
    } catch {}

    fetch('/api/myanmyanpay/status?txType=wallet', {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok && data?.payment?.status === 'PENDING') {
          const merged = { ...data.payment, createdAt: formatYangonDate() };
          setActiveMmqr(merged);
          saveMmqrCache(merged);
          setSelectedMethod('MMQR');
          setStep('mmqr');
        }
      })
      .catch(() => {});
  }, [accessToken]);

  // MMQR Top Banner Countdown Sync
  useEffect(() => {
    if (step !== 'mmqr' || !activeMmqr?.expiresAt) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(activeMmqr.expiresAt).getTime() - Date.now()) / 1000));
      setMmqrSecondsLeft(diff);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [step, activeMmqr?.expiresAt]);

  // Auto-close MMQR Detail immediately when payment arrives (Compliance UX 01)
  const checkMmqrStatus = useCallback(async () => {
    if (!accessToken || !activeMmqr || activeMmqr.status !== 'PENDING') return;
    try {
      const res = await fetch(
        `/api/myanmyanpay/status?orderId=${encodeURIComponent(activeMmqr.orderId)}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        }
      );
      const data = await res.json();
      const status = data?.payment?.status;
      if (status === 'SUCCESS') {
        const added = Number(data.payment.amount || activeMmqr.amount);
        setActiveMmqr(null);
        saveMmqrCache(null);
        setStep('form');
        setMmqrSuccessAmt(added);
        if (notifiedOrderRef.current !== activeMmqr.orderId) {
          notifiedOrderRef.current = activeMmqr.orderId;
          fetchWalletData(userEmail);
        }
      } else if (status === 'EXPIRED' || status === 'CANCELLED' || status === 'FAILED') {
        setActiveMmqr(null);
        saveMmqrCache(null);
        setStep('form');
        setMmqrError(`MMQR payment ${status.toLowerCase()}. Please generate a new QR.`);
      }
    } catch {}
  }, [accessToken, activeMmqr, userEmail, fetchWalletData]);

  useEffect(() => {
    if (!activeMmqr || activeMmqr.status !== 'PENDING') return;
    const poll = setInterval(checkMmqrStatus, 3000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkMmqrStatus();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activeMmqr, checkMmqrStatus]);

  useEffect(() => {
    if (step === 'detail' && timeLeft > 0) {
      const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [step, timeLeft]);

  useEffect(() => {
    return () => {
      if (slipPreview) URL.revokeObjectURL(slipPreview);
    };
  }, [slipPreview]);

  const formatCountdown = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hrs).padStart(2, '0')} : ${String(mins).padStart(2, '0')} : ${String(secs).padStart(2, '0')}`;
  };

  const presetAmounts = [5000, 10000, 20000, 50000, 100000, 200000];

  const paymentMethods = [
    {
      id: 'mmqr',
      name: 'MMQR',
      fullName: 'MMQR (KPay, Wave, UAB Pay, AYA Pay, MAB Pay အကုန်ရ)',
      feeText: getMmqrFeeLabel(),
      acc: '',
      holder: '',
      img: '/mmqr-logo.png',
    },
    { id: 'ayapay', name: 'AYA Pay', fullName: 'AYA Pay', feeText: 'Free', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/ayapay.png' },
    { id: 'uabpay', name: 'UAB Pay', fullName: 'UAB Pay', feeText: 'Free', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/uabpay.png' },
    { id: 'wave', name: 'Wave Pay', fullName: 'Wave Pay', feeText: 'Free', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/wave.png' },
    { id: 'kpay', name: 'KBZ Pay', fullName: 'KBZ Pay', feeText: 'Free', acc: '09755008854', holder: 'U Ye Paing Oo', img: '/kpay.png' },
  ];

  const currentMethodObj = paymentMethods.find((m) => m.name === selectedMethod) || null;
  const numericAmount = Math.max(0, Math.floor(Number(amount) || 0));
  const isMmqrSelected = selectedMethod === 'MMQR';
  const minAmount = isMmqrSelected ? 500 : 3000;
  const adminFee = isMmqrSelected ? calculateMmqrFee(numericAmount) : 0;
  const totalToPay = numericAmount + adminFee;
  const canConfirm = Boolean(userEmail && currentMethodObj && numericAmount >= minAmount);

  const handleConfirmTopUp = async () => {
    if (!userEmail || !accessToken) {
      alert('ကျေးဇူးပြု၍ အကောင့်အရင် Login ဝင်ပါ။');
      return;
    }
    if (!currentMethodObj) {
      alert('ငွေပေးချေမည့် နည်းလမ်းတစ်ခု ရွေးချယ်ပေးပါ။');
      return;
    }
    if (numericAmount < minAmount) {
      alert(`အနည်းဆုံး ${minAmount.toLocaleString()} MMK ဖြည့်သွင်းရပါမည်။`);
      return;
    }

    setMmqrError('');
    setMmqrSuccessAmt(null);

    if (isMmqrSelected) {
      if (activeMmqr) {
        setStep('mmqr');
        return;
      }
      setMmqrLoading(true);
      try {
        const res = await fetch('/api/myanmyanpay/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ txType: 'wallet', amount: numericAmount }),
        });
        const data = await res.json();
        if (!res.ok || !data?.ok || !data?.payment) {
          setMmqrError(data?.error || 'Could not generate MMQR.');
          return;
        }
        const paymentObj = { ...data.payment, createdAt: formatYangonDate() };
        setActiveMmqr(paymentObj);
        saveMmqrCache(paymentObj);
        setStep('mmqr');
      } catch (err: any) {
        setMmqrError(err?.message || 'Network error');
      } finally {
        setMmqrLoading(false);
      }
    } else {
      generateInvoiceCode();
      setIsUploaded(false);
      setSlipFile(null);
      setSlipPreview('');
      setTimeLeft(600);
      setStep('detail');
    }
  };

  const handleCancelMmqr = async () => {
    if (!accessToken || !activeMmqr) return;
    setMmqrCancelling(true);
    try {
      await fetch('/api/myanmyanpay/cancel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ orderId: activeMmqr.orderId, clientToken: activeMmqr.clientToken }),
      });
      setActiveMmqr(null);
      saveMmqrCache(null);
      setStep('form');
    } catch {
      setMmqrError('Cancel failed, please retry.');
    } finally {
      setMmqrCancelling(false);
    }
  };

  const handleSlipSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSlipFile(file);
    if (slipPreview) URL.revokeObjectURL(slipPreview);
    setSlipPreview(file ? URL.createObjectURL(file) : '');
  };

  const handleCopyAccount = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const submitManualTopup = async () => {
    if (!slipFile) {
      alert('ကျေးဇူးပြု၍ ငွေလွှဲပြေစာ (Screenshot) တင်ပေးပါ။');
      return;
    }
    if (!accessToken) {
      alert('ကျေးဇူးပြု၍ အကောင့်အရင် Login ဝင်ပါ။');
      return;
    }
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
      if (!res.ok || !data?.ok) throw new Error(data?.error || 'Top-up submit failed');

      setIsUploaded(true);
      fetchWalletData(userEmail);
      alert(`ငွေဖြည့်တောင်းဆိုမှု အောင်မြင်ပါသည်။ ဘောက်ချာကုဒ် (${invoiceCode}) ဖြင့် မှတ်တမ်းတွင် ပြန်ကြည့်နိုင်ပါသည်။`);
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const glassCard =
    'bg-[#2C246E]/65 backdrop-blur-2xl border border-[#C3A9E0]/25 rounded-3xl shadow-[0_18px_40px_rgba(14,10,48,0.55)]';
  const glassDetailCard =
    'bg-[#1E1756]/85 backdrop-blur-2xl border border-[#C3A9E0]/25 rounded-3xl shadow-[0_16px_36px_rgba(10,7,38,0.6)]';
  const primaryPillBtn =
    'bg-gradient-to-r from-[#4C9AB2] via-[#5A47B5] to-[#C3A9E0] hover:opacity-95 text-white border border-[#C3A9E0]/55 shadow-[0_10px_28px_rgba(76,154,178,0.4)]';

  return (
    <main className="min-h-screen bg-[#191252] text-white pb-28 font-sans relative overflow-x-hidden selection:bg-[#C3A9E0]/40">
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-4 space-y-5">
          {mmqrSuccessAmt !== null && (
            <div className="rounded-2xl bg-emerald-500/20 border border-emerald-400/45 p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-black text-emerald-200">⚡ MMQR Payment Successful!</p>
                <p className="text-xs text-emerald-100/90 mt-0.5">
                  +{mmqrSuccessAmt.toLocaleString()} MMK ကို သင့် Wallet ထဲသို့ အလိုအလျောက် ထည့်သွင်းပြီးပါပြီ။
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMmqrSuccessAmt(null)}
                className="text-xs font-bold text-emerald-200 hover:text-white px-2"
              >
                ✕
              </button>
            </div>
          )}

          {mmqrError && (
            <div className="rounded-2xl bg-rose-500/20 border border-rose-400/45 px-4 py-3 text-xs font-bold text-rose-200">
              {mmqrError}
            </div>
          )}

          {/* ==================== VIEW 1: WALLET TOP UP FORM (IMAGE 1) ==================== */}
          {step === 'form' && (
            <>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h1 className="text-2xl md:text-3xl font-black bg-gradient-to-r from-[#F5F0DC] via-white to-[#C3A9E0] bg-clip-text text-transparent">
                    Top Up Balance
                  </h1>
                  <p className="text-[#C3A9E0]/75 text-xs mt-1">
                    Top up your account balance using available payment methods.
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {userEmail && (
                    <div className="hidden sm:block px-3.5 py-1.5 rounded-full bg-[#281E76]/80 border border-[#C3A9E0]/30 text-xs">
                      <span className="text-[#C3A9E0]/75 mr-1.5">Balance:</span>
                      <span className="font-black text-[#F5F0DC]">{walletBalance.toLocaleString()} MMK</span>
                    </div>
                  )}
                  <Link href="/history" className="text-xs font-bold text-[#C3A9E0] hover:text-white transition-colors">
                    History
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* LEFT CARD: AMOUNT + PAYMENT METHOD */}
                <div className="lg:col-span-2">
                  <div className={`p-6 md:p-7 space-y-6 ${glassCard}`}>
                    {/* Top Up Amount */}
                    <div>
                      <h2 className="text-base font-black text-white">Top Up Amount</h2>
                      <p className="text-[11px] text-[#C3A9E0]/75 mt-0.5 mb-3">
                        Minimum {minAmount.toLocaleString()} MMK.
                      </p>

                      <div className="relative mb-3.5">
                        <input
                          type="number"
                          min={minAmount}
                          value={amount}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAmount(val === '' ? '' : Number(val));
                          }}
                          placeholder="0"
                          className="w-full bg-[#140E42]/90 border border-[#C3A9E0]/25 rounded-2xl pl-4 pr-16 py-3.5 text-white text-lg font-black focus:outline-none focus:border-[#4C9AB2] focus:ring-2 focus:ring-[#4C9AB2]/30 transition-all"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8ee3fc] text-xs font-black">
                          MMK
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {presetAmounts.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setAmount(amt)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                              numericAmount === amt
                                ? 'bg-gradient-to-r from-[#4C9AB2]/80 to-[#C3A9E0]/75 text-white border border-[#C3A9E0]/60'
                                : 'bg-[#1B1454]/80 border border-[#C3A9E0]/20 text-[#C3A9E0] hover:text-white hover:border-[#C3A9E0]/50'
                            }`}
                          >
                            {amt.toLocaleString()}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Payment Method */}
                    <div>
                      <h2 className="text-base font-black text-white">Payment Method</h2>
                      <p className="text-[11px] text-[#C3A9E0]/75 mt-0.5 mb-3.5">Choose one method below.</p>

                      <div className={`w-full py-2.5 px-4 rounded-full text-center text-xs font-black tracking-wide mb-4 ${primaryPillBtn}`}>
                        Direct Payment
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {paymentMethods.map((m) => {
                          const isSelected = selectedMethod === m.name;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setSelectedMethod(m.name)}
                              className={`p-4 rounded-2xl text-center transition-all duration-150 flex flex-col items-center justify-center gap-1.5 ${
                                isSelected
                                  ? 'bg-gradient-to-br from-[#4C9AB2]/55 via-[#413C8F]/85 to-[#C3A9E0]/45 border-2 border-[#C3A9E0] -translate-y-0.5 shadow-lg'
                                  : 'bg-[#1B1454]/75 border border-[#C3A9E0]/20 hover:border-[#C3A9E0]/50 hover:bg-[#281E76]/75'
                              }`}
                            >
                              <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center overflow-hidden shadow">
                                <img
                                  src={m.img}
                                  alt={m.name}
                                  className="w-full h-full object-contain"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                    e.currentTarget.parentElement!.innerHTML = `<span class="text-[#191252] font-black text-[10px]">${m.name}</span>`;
                                  }}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-white">{m.name}</span>
                              <span
                                className={`text-[10px] font-bold ${
                                  m.id === 'mmqr' ? 'text-[#F5F0DC]' : 'text-[#C3A9E0]/75'
                                }`}
                              >
                                {m.feeText}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: SUMMARY + RECENT TOP UPS */}
                <div className="lg:col-span-1 space-y-5">
                  <div className={`p-6 ${glassCard}`}>
                    <h3 className="text-base font-black text-white mb-4">Summary</h3>

                    <div className="space-y-3 text-xs pb-4 border-b border-[#C3A9E0]/20">
                      <div className="flex justify-between items-center">
                        <span className="text-[#C3A9E0]/75">Balance to add</span>
                        <span className="text-white font-bold">{numericAmount.toLocaleString()} MMK</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[#C3A9E0]/75">Admin fee</span>
                        <span className="text-white font-bold">{adminFee.toLocaleString()} MMK</span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-[#C3A9E0]/75">Method</span>
                        <span className="text-white font-bold text-right truncate">
                          {currentMethodObj ? currentMethodObj.name : '—'}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-4">
                      <span className="text-white font-bold text-sm">Total to pay</span>
                      <span className="text-[#F5F0DC] font-black text-lg">
                        {totalToPay.toLocaleString()} MMK
                      </span>
                    </div>

                    {!userEmail ? (
                      <Link
                        href="/login"
                        className={`block w-full text-center py-3 rounded-full font-black text-xs tracking-wide ${primaryPillBtn}`}
                      >
                        Please Login First
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={handleConfirmTopUp}
                        disabled={!canConfirm || mmqrLoading}
                        className={`w-full py-3 rounded-full font-black text-xs md:text-sm tracking-wide transition-all ${
                          canConfirm && !mmqrLoading
                            ? `${primaryPillBtn} hover:-translate-y-0.5`
                            : 'bg-[#140E42]/75 border border-[#C3A9E0]/20 text-[#C3A9E0]/45 cursor-not-allowed'
                        }`}
                      >
                        {mmqrLoading ? 'Generating MMQR...' : 'Confirm Top Up'}
                      </button>
                    )}
                  </div>

                  {/* RECENT TOP UPS */}
                  <div className={`p-5 ${glassCard}`}>
                    <h3 className="text-base font-black text-white">Recent Top Ups</h3>
                    <Link href="/history" className="inline-block text-[11px] font-bold text-[#8ee3fc] hover:text-white mt-0.5 mb-3">
                      All →
                    </Link>

                    {recentTopups.length === 0 ? (
                      <p className="text-xs text-[#C3A9E0]/60 py-3 text-center">No recent top-ups yet.</p>
                    ) : (
                      <div className="divide-y divide-[#C3A9E0]/15">
                        {recentTopups.map((item) => {
                          const st = String(item.status || 'pending').toLowerCase();
                          const stColor =
                            st === 'done' || st === 'success' || st === 'approved'
                              ? 'text-emerald-400'
                              : st === 'failed' || st === 'rejected'
                                ? 'text-rose-400'
                                : 'text-amber-300';
                          const stLabel =
                            st === 'done' || st === 'approved' ? 'Success' : st.charAt(0).toUpperCase() + st.slice(1);
                          const dateStr = item.created_at
                            ? new Date(item.created_at).toLocaleString('en-GB', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '';
                          return (
                            <div key={item.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-0">
                              <div className="min-w-0">
                                <p className="text-[11px] font-mono font-bold text-white truncate">
                                  {item.invoice_code || `TOPUP-${item.id}`}
                                </p>
                                <p className="text-[10px] text-[#C3A9E0]/65 truncate">{dateStr}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-xs font-black text-white">
                                  {Number(item.amount || 0).toLocaleString()} MMK
                                </p>
                                <p className={`text-[10px] font-bold ${stColor}`}>{stLabel}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ==================== VIEW 2: MMQR TOP UP DETAIL (IMAGES 2 & 3) ==================== */}
          {step === 'mmqr' && activeMmqr && (
            <div className="max-w-2xl mx-auto space-y-4">
              <h1 className="text-center text-2xl md:text-3xl font-black text-white">
                Top Up Detail <span className="italic font-serif font-normal text-[#8ee3fc]">Top Up Balance</span>
              </h1>

              {/* Countdown Banner */}
              <div className="rounded-2xl border border-amber-400/50 bg-amber-500/10 border-l-4 border-l-amber-400 px-5 py-3.5 text-xs md:text-sm font-bold text-[#F5F0DC]">
                Complete within <span className="font-mono font-black text-white ml-1">{formatCountdown(mmqrSecondsLeft)}</span>
              </div>

              {/* Payment Information Card */}
              <div className={`p-5 md:p-6 ${glassDetailCard}`}>
                <h3 className="text-[11px] font-black uppercase tracking-widest text-[#C3A9E0]/75 pb-3 border-b border-[#C3A9E0]/20">
                  PAYMENT INFORMATION
                </h3>
                <div className="flex justify-between items-center gap-3 py-3.5 border-b border-[#C3A9E0]/15 text-xs md:text-sm">
                  <span className="text-[#C3A9E0]/75">Method</span>
                  <span className="text-white font-bold text-right">
                    MMQR (KPay, Wave, UAB Pay, AYA Pay, MAB Pay အကုန်ရ)
                  </span>
                </div>
                <div className="flex justify-between items-center pt-3.5">
                  <span className="text-white font-bold text-sm">Total to pay</span>
                  <span className="text-[#F5F0DC] font-black text-xl">
                    {Number(activeMmqr.totalAmount || activeMmqr.amount).toLocaleString()} MMK
                  </span>
                </div>
              </div>

              {/* MMQR Card (Auto-closes when paid) */}
              <MyanMyanPayQRCard
                payment={activeMmqr}
                title="Scan with any MMQR banking app"
                subtitle="Open your bank or wallet app, scan this QR, and pay the exact amount. Your balance is credited automatically."
                cancelling={mmqrCancelling}
                onCancel={handleCancelMmqr}
                onExpired={() => {
                  setActiveMmqr(null);
                  saveMmqrCache(null);
                  setStep('form');
                  setMmqrError('QR code expired (15 mins). Please create a new top-up.');
                }}
              />

              {/* Order Summary Card (Image 3) */}
              <div className={`p-5 md:p-6 ${glassDetailCard}`}>
                <h3 className="text-[11px] font-black uppercase tracking-widest text-[#C3A9E0]/75 pb-3 border-b border-[#C3A9E0]/20">
                  ORDER SUMMARY
                </h3>
                <div className="space-y-3 pt-3.5 text-xs md:text-sm">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-[#C3A9E0]/75">Invoice</span>
                    <span className="px-3 py-1 rounded-lg bg-[#140E42] border border-[#C3A9E0]/25 font-mono text-xs font-bold text-white">
                      {activeMmqr.orderId}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Item</span>
                    <span className="text-white font-bold">Top Up Balance</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Balance Amount</span>
                    <span className="text-white font-bold">{Number(activeMmqr.amount).toLocaleString()} MMK</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Transaction Time</span>
                    <span className="text-white font-bold">{activeMmqr.createdAt || formatYangonDate()}</span>
                  </div>
                </div>
              </div>

              {/* Payment Summary Card (Image 3) */}
              <div className={`p-5 md:p-6 ${glassDetailCard}`}>
                <h3 className="text-[11px] font-black uppercase tracking-widest text-[#C3A9E0]/75 pb-3 border-b border-[#C3A9E0]/20">
                  PAYMENT SUMMARY
                </h3>
                <div className="space-y-3 py-3.5 border-b border-[#C3A9E0]/15 text-xs md:text-sm">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-[#C3A9E0]/75">Method</span>
                    <span className="text-white font-bold text-right">
                      MMQR (KPay, Wave, UAB Pay, AYA Pay, MAB Pay အကုန်ရ)
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Status</span>
                    <span className="text-amber-300 font-bold">Waiting</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Price</span>
                    <span className="text-white font-bold">{Number(activeMmqr.amount).toLocaleString()} MMK</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Fee</span>
                    <span className="text-white font-bold">{Number(activeMmqr.fee || 0).toLocaleString()} MMK</span>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-3.5">
                  <span className="text-white font-bold text-sm">Total</span>
                  <span className="text-[#F5F0DC] font-black text-xl">
                    {Number(activeMmqr.totalAmount || activeMmqr.amount).toLocaleString()} MMK
                  </span>
                </div>
              </div>

              {/* Bottom 3 Action Buttons */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                <Link
                  href="/history"
                  className="py-3 rounded-full bg-[#1E1756]/90 hover:bg-[#2C246E] border border-[#C3A9E0]/30 text-white text-xs font-bold text-center transition-all"
                >
                  History
                </Link>
                <button
                  type="button"
                  onClick={handleCancelMmqr}
                  disabled={mmqrCancelling}
                  className={`py-3 rounded-full text-xs font-black text-center transition-all ${primaryPillBtn}`}
                >
                  {mmqrCancelling ? 'Cancelling...' : 'Top Up Again'}
                </button>
                <Link
                  href="/inbox"
                  className={`py-3 rounded-full text-xs font-black text-center transition-all ${primaryPillBtn}`}
                >
                  Help CS
                </Link>
              </div>
            </div>
          )}

          {/* ==================== VIEW 3: MANUAL SLIP DETAIL (IMAGES 4 & 5) ==================== */}
          {step === 'detail' && currentMethodObj && (
            <div className="max-w-2xl mx-auto space-y-4">
              <h1 className="text-center text-2xl md:text-3xl font-black text-white">
                Top Up Detail <span className="italic font-serif font-normal text-[#8ee3fc]">Top Up Balance</span>
              </h1>

              {/* Countdown Banner */}
              <div className="rounded-2xl border border-amber-400/50 bg-amber-500/10 border-l-4 border-l-amber-400 px-5 py-3.5 text-xs md:text-sm font-bold text-[#F5F0DC]">
                {timeLeft > 0 ? (
                  <>
                    Complete within <span className="font-mono font-black text-white ml-1">{formatCountdown(timeLeft)}</span>
                  </>
                ) : (
                  "⏱ Time's up! Please tap Top Up Again."
                )}
              </div>

              {/* Payment Information Card (Image 4) */}
              <div className={`p-5 md:p-6 ${glassDetailCard}`}>
                <h3 className="text-[11px] font-black uppercase tracking-widest text-[#C3A9E0]/75 pb-3 border-b border-[#C3A9E0]/20">
                  PAYMENT INFORMATION
                </h3>
                <div className="space-y-3 py-3.5 border-b border-[#C3A9E0]/15 text-xs md:text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Method</span>
                    <span className="text-white font-bold">{currentMethodObj.name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Send to Account</span>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-mono font-black">{currentMethodObj.acc}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyAccount(currentMethodObj.acc)}
                        className="p-1.5 rounded-lg bg-[#281E76] hover:bg-[#413C8F] border border-[#C3A9E0]/30 text-[#C3A9E0] hover:text-white transition-all"
                        title="Copy Account Number"
                      >
                        {copied ? (
                          <svg className="w-3.5 h-3.5 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Account holder</span>
                    <span className="text-white font-bold">{currentMethodObj.holder}</span>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-3.5">
                  <span className="text-white font-bold text-sm">Total to pay</span>
                  <span className="text-[#F5F0DC] font-black text-xl">
                    {numericAmount.toLocaleString()} MMK
                  </span>
                </div>
              </div>

              {/* Payment Proof Card (Image 4 Dashed Camera Dropzone) */}
              <div className={`p-5 md:p-6 space-y-4 ${glassDetailCard}`}>
                <h3 className="text-[11px] font-black uppercase tracking-widest text-[#C3A9E0]/75 pb-3 border-b border-[#C3A9E0]/20">
                  PAYMENT PROOF
                </h3>

                <p className="text-xs text-[#E8E2FF] leading-relaxed">
                  ပေးထားတဲ့ ဖုန်းနံပါတ်ကို Copy ယူ၊ ငွေလွှဲပြီး ပြေစာပုံတင်ပေးပါ။ ပြေစာပုံတစ်ပုံတင်ရုံနဲ့ ရပါတယ်။
                  မရောက်ဘူးထင်ပြီး ထပ်ခါထပ်ခါ တင်ပါက သင့် Order အား စစ်ဆေးချိန်ပိုကြာစေပါမည်။
                </p>

                <label className="block w-full rounded-2xl border-2 border-dashed border-[#C3A9E0]/35 bg-[#140E42]/65 hover:border-[#8ee3fc]/60 transition-all cursor-pointer p-6 text-center">
                  <input type="file" accept="image/*" onChange={handleSlipSelect} className="hidden" />
                  {slipPreview ? (
                    <div className="flex flex-col items-center gap-2.5">
                      <img
                        src={slipPreview}
                        alt="Slip Preview"
                        className="max-h-52 rounded-xl border border-[#C3A9E0]/30 object-contain"
                      />
                      <span className="text-xs font-bold text-[#8ee3fc] truncate max-w-xs">{slipFile?.name}</span>
                      <span className="text-[10px] text-[#C3A9E0]/70">ပုံပြောင်းလိုပါက နှိပ်ပါ</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-4 gap-2">
                      <div className="w-14 h-14 rounded-2xl bg-[#1E1756] border border-[#C3A9E0]/25 flex items-center justify-center text-[#8ee3fc]">
                        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 9a2 2 0 012-2h2.2a2 2 0 001.6-.8l.6-.8A2 2 0 0111 4.6h2a2 2 0 011.6.8l.6.8a2 2 0 001.6.8H19a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                          <circle cx="12" cy="13" r="3.5" strokeWidth="1.8" />
                        </svg>
                      </div>
                      <p className="text-sm font-black text-white mt-1">ငွေလွှဲပြေစာပုံတင်ရန်</p>
                      <p className="text-[11px] text-[#C3A9E0]/65">JPG / PNG / WEBP. Max 20MB.</p>
                    </div>
                  )}
                </label>

                <button
                  type="button"
                  onClick={submitManualTopup}
                  disabled={isUploaded || isUploading || !slipFile || timeLeft <= 0}
                  className={`w-full py-3.5 rounded-full font-black text-xs md:text-sm tracking-wide flex items-center justify-center gap-2 transition-all ${
                    isUploaded
                      ? 'bg-emerald-500/30 border border-emerald-300/45 text-emerald-200 cursor-not-allowed'
                      : !slipFile || isUploading || timeLeft <= 0
                        ? 'bg-[#140E42]/75 border border-[#C3A9E0]/20 text-[#C3A9E0]/45 cursor-not-allowed'
                        : primaryPillBtn
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  {isUploading ? 'Uploading...' : isUploaded ? 'Proof Uploaded Successfully ✓' : 'Upload Proof'}
                </button>
              </div>

              {/* Order Summary Card (Image 5) */}
              <div className={`p-5 md:p-6 ${glassDetailCard}`}>
                <h3 className="text-[11px] font-black uppercase tracking-widest text-[#C3A9E0]/75 pb-3 border-b border-[#C3A9E0]/20">
                  ORDER SUMMARY
                </h3>
                <div className="space-y-3 pt-3.5 text-xs md:text-sm">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-[#C3A9E0]/75">Invoice</span>
                    <span className="px-3 py-1 rounded-lg bg-[#140E42] border border-[#C3A9E0]/25 font-mono text-xs font-bold text-white">
                      {invoiceCode}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Item</span>
                    <span className="text-white font-bold">Top Up Balance</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Balance Amount</span>
                    <span className="text-white font-bold">{numericAmount.toLocaleString()} MMK</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Transaction Time</span>
                    <span className="text-white font-bold">{manualCreatedAt || formatYangonDate()}</span>
                  </div>
                </div>
              </div>

              {/* Payment Summary Card (Image 5) */}
              <div className={`p-5 md:p-6 ${glassDetailCard}`}>
                <h3 className="text-[11px] font-black uppercase tracking-widest text-[#C3A9E0]/75 pb-3 border-b border-[#C3A9E0]/20">
                  PAYMENT SUMMARY
                </h3>
                <div className="space-y-3 py-3.5 border-b border-[#C3A9E0]/15 text-xs md:text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Method</span>
                    <span className="text-white font-bold">{currentMethodObj.name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Status</span>
                    <span className={isUploaded ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                      {isUploaded ? 'Pending Approval' : 'Waiting'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#C3A9E0]/75">Price</span>
                    <span className="text-white font-bold">{numericAmount.toLocaleString()} MMK</span>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-3.5">
                  <span className="text-white font-bold text-sm">Total</span>
                  <span className="text-[#F5F0DC] font-black text-xl">
                    {numericAmount.toLocaleString()} MMK
                  </span>
                </div>
              </div>

              {/* Bottom 3 Action Buttons (Image 5) */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                <Link
                  href="/history"
                  className="py-3 rounded-full bg-[#1E1756]/90 hover:bg-[#2C246E] border border-[#C3A9E0]/30 text-white text-xs font-bold text-center transition-all"
                >
                  History
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setStep('form');
                    setIsUploaded(false);
                    setSlipFile(null);
                    setSlipPreview('');
                    generateInvoiceCode();
                    setTimeLeft(600);
                  }}
                  className={`py-3 rounded-full text-xs font-black text-center transition-all ${primaryPillBtn}`}
                >
                  Top Up Again
                </button>
                <Link
                  href="/inbox"
                  className={`py-3 rounded-full text-xs font-black text-center transition-all ${primaryPillBtn}`}
                >
                  Help CS
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}