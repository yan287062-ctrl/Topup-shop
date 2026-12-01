'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';

export default function WalletPage() {
  const [userEmail, setUserEmail] = useState<string>(''); 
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

  useEffect(() => {
    generateInvoiceCode();
    const fetchUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) {
        setUserEmail(session.user.email);
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    if (step === 'detail' && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [step, timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `00 : ${mins.toString().padStart(2, '0')} : ${secs.toString().padStart(2, '0')}`;
  };

  const generateInvoiceCode = () => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const randomHex = Math.random().toString(16).substring(2, 10).toUpperCase();
    setInvoiceCode(`DP${year}${month}${day}${randomHex}`);
  };

  const presetAmounts = [50000, 100000, 200000, 500000, 1000000];
  
  const paymentMethods = [
    { id: 'kpay', name: 'KBZ Pay', acc: '09755008854', holder: 'U Ye Paing Oo', img: '/kpay.png' },
    { id: 'wave', name: 'Wave Pay', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/wave.png' },
    { id: 'ayapay', name: 'AYA Pay', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/ayapay.png' },
    { id: 'uabpay', name: 'UAB Pay', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/uabpay.png' }
  ];

  const currentMethodObj = paymentMethods.find(m => m.name === selectedMethod) || paymentMethods[1];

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
      alert("ကျေးဇူးပြု၍ ငွေလွှဲပြေစာ (Screenshot) တင်ပေးပါ။");
      return;
    }
    
    const numericAmount = Number(amount) || 0;
    if (numericAmount < 3000) {
      alert("အနည်းဆုံး ၃,၀၀၀ ကျပ် ဖြည့်သွင်းရပါမည်။");
      return;
    }

    setIsUploading(true);
    
    try {
      const fileExt = slipFile.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const { data: uploadData, error: uploadError } = await supabase.storage.from('receipts').upload(fileName, slipFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('receipts').getPublicUrl(fileName);

      const { error: insertError } = await supabase.from('wallet_history').insert([{
        email: userEmail,
        amount: numericAmount, 
        type: selectedMethod,
        status: 'pending',
        slip_url: publicUrl,
        invoice_code: invoiceCode
      }]);

      if (insertError) throw insertError;
      
      setIsUploaded(true);
      alert("ငွေဖြည့်တောင်းဆိုမှု အောင်မြင်ပါသည်။ ဤဘောက်ချာကုဒ် (" + invoiceCode + ") ဖြင့် သင့်မှတ်တမ်းကို ပြန်ရှာနိုင်ပါသည်။");

      // 🌟 Telegram Bot သို့ တိုက်ရိုက်ပို့မည့် အပိုင်း 🌟
      const botToken = '8916421457:AAHfALcMnORdMSoGc0gpEXEKzNqqLmPWvN0'; 
      const chatId = '1934339791'; 

      const telegramMessage = 
`💰 Wallet Top-up အသစ်ဝင်ပါသည်!

📧 အီးမေးလ်: ${userEmail}
💵 ပမာဏ: ${numericAmount.toLocaleString()} Ks
💳 ငွေပေးချေမှု: ${selectedMethod}
🧾 ပြေစာနံပါတ်: ${invoiceCode}

🖼️ ငွေလွှဲပြေစာ (Screenshot):
${publicUrl}

⚡ Admin Panel တွင် ဝင်ရောက်စစ်ဆေးပါ။`;

      fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: telegramMessage,
        }),
      }).then(res => {
        if(!res.ok) console.log("Telegram Failed to send");
      }).catch(err => console.log("Telegram Error:", err)); 

    } catch (error: any) {
      alert("Error: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  // ==========================================
  // ✨ 3D Glassmorphism Reusable Style Tokens ✨
  // ==========================================
  const glassCard =
    'bg-white/[0.06] backdrop-blur-2xl border border-white/20 rounded-3xl shadow-[0_20px_45px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.35)]';
  const glassSubCard =
    'bg-white/[0.04] backdrop-blur-xl border border-white/15 rounded-2xl shadow-[0_12px_28px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.22)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-indigo-500/30 via-purple-500/20 to-amber-500/20 backdrop-blur-2xl border border-white/35 rounded-3xl shadow-[0_22px_50px_rgba(99,102,241,0.35),inset_0_1px_2px_rgba(255,255,255,0.5)]';
  const primaryGlassBtn =
    'bg-gradient-to-r from-indigo-500/90 via-purple-500/90 to-pink-500/85 hover:from-indigo-500 hover:to-pink-500 text-white border border-white/40 shadow-[0_12px_30px_rgba(99,102,241,0.45),inset_0_1px_1px_rgba(255,255,255,0.55)]';

  return (
    <main className="min-h-screen bg-[#06060c] text-white pb-28 font-sans relative overflow-x-hidden selection:bg-indigo-500/40">
      
      {/* 🌟 3D Ambient Light Orbs (Behind Glass Layers) 🌟 */}
      <div className="fixed -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-indigo-600/30 blur-[140px] z-0 pointer-events-none"></div>
      <div className="fixed top-[20%] right-[-8%] w-[420px] h-[420px] rounded-full bg-purple-600/25 blur-[140px] z-0 pointer-events-none"></div>
      <div className="fixed bottom-[-10%] left-[25%] w-[440px] h-[440px] rounded-full bg-amber-500/15 blur-[140px] z-0 pointer-events-none"></div>

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-4">
          
          {step === 'form' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* ==================== LEFT: TOP UP FORM ==================== */}
              <div className="lg:col-span-2 space-y-6">
                <div className={`p-6 md:p-7 ${glassCard}`}>
                  <h1 className="text-xl md:text-2xl font-black bg-gradient-to-r from-white via-white to-indigo-200 bg-clip-text text-transparent mb-1">
                    Top Up Balance
                  </h1>
                  <p className="text-white/55 text-xs mb-6">Top up your account balance using available payment methods.</p>

                  {/* Account & Invoice Glass Sub-Card */}
                  <div className={`mb-6 p-4 md:p-5 ${glassSubCard}`}>
                    <label className="text-xs font-bold text-white/85 block mb-1">Your Account Email</label>
                    <p className="text-[10px] text-white/50 mb-3">ဤအကောင့်ထဲသို့ ငွေဖြည့်သွင်းမည်ဖြစ်ပါသည်။</p>
                    
                    <div className="w-full bg-white/[0.06] border border-white/20 rounded-xl px-4 py-3 text-white text-sm font-bold mb-4 opacity-85 cursor-not-allowed shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
                      {userEmail || 'Loading email...'}
                    </div>

                    <label className="text-xs font-bold text-white/85 block mb-1">Invoice Code (ဘောက်ချာကုဒ်)</label>
                    <p className="text-[10px] text-indigo-300 mb-2">ငွေဖြည့်မှတ်တမ်း ပြန်လည်ရှာဖွေရာတွင် အသုံးပြုရန်။</p>
                    <div className="flex items-center gap-2">
                      <div className="w-full bg-white/[0.06] border border-white/20 rounded-xl px-4 py-3 text-amber-300 font-mono font-bold text-sm tracking-wider shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
                        {invoiceCode}
                      </div>
                      <button 
                        onClick={() => handleCopy(invoiceCode, 'invoice')}
                        className={`px-4 py-3 rounded-xl text-xs font-black transition-all whitespace-nowrap border ${
                          invoiceCopied
                            ? 'bg-emerald-500/35 border-emerald-300/50 text-emerald-200 shadow-[0_0_15px_rgba(52,211,153,0.35)]'
                            : `${primaryGlassBtn}`
                        }`}
                      >
                        {invoiceCopied ? 'Copied ✓' : 'Copy Code'}
                      </button>
                    </div>
                  </div>

                  {/* Top Up Amount */}
                  <div className="mb-6">
                    <label className="text-xs font-bold text-white/85 block mb-1">Top Up Amount</label>
                    <p className="text-[10px] text-amber-300 font-semibold mb-2.5">Minimum K3,000.</p>
                    
                    <div className="relative mb-3.5">
                      <span className="absolute left-4 top-3.5 text-indigo-300 font-black">K</span>
                      <input 
                        type="number" 
                        min="3000"
                        value={amount}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAmount(val === '' ? '' : Number(val));
                        }}
                        className="w-full bg-white/[0.07] border border-white/20 rounded-2xl pl-10 pr-4 py-3 text-white text-lg font-black focus:outline-none focus:border-indigo-400 focus:bg-white/[0.11] focus:ring-2 focus:ring-indigo-400/30 transition-all shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {presetAmounts.map((amt) => (
                        <button
                          key={amt}
                          onClick={() => setAmount(amt)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                            amount === amt 
                              ? 'bg-gradient-to-r from-indigo-500/75 via-purple-500/65 to-pink-500/65 text-white border border-white/40 shadow-[0_8px_20px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)] -translate-y-0.5' 
                              : 'bg-white/[0.05] border border-white/15 text-white/70 hover:text-white hover:border-white/35 hover:bg-white/[0.09]'
                          }`}
                        >
                          {amt.toLocaleString()}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Payment Method */}
                  <div>
                    <label className="text-xs font-bold text-white/85 block mb-1">Payment Method</label>
                    <p className="text-[10px] text-white/50 mb-3">Choose one method below.</p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {paymentMethods.map((m) => {
                        const isSelected = selectedMethod === m.name;
                        return (
                          <button
                            key={m.id}
                            onClick={() => setSelectedMethod(m.name)}
                            className={`p-3.5 rounded-2xl text-center transition-all duration-200 ${
                              isSelected
                                ? 'bg-gradient-to-br from-indigo-500/45 via-purple-500/35 to-pink-500/30 backdrop-blur-2xl border-2 border-indigo-300/75 shadow-[0_12px_28px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.55)] -translate-y-0.5'
                                : 'bg-white/[0.05] backdrop-blur-xl border border-white/15 hover:border-white/35 hover:bg-white/[0.09] shadow-[0_10px_25px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.2)]'
                            }`}
                          >
                            <div className="w-10 h-10 mx-auto mb-2 rounded-xl bg-white/95 border border-white flex items-center justify-center p-1 overflow-hidden shadow-md">
                              <img
                                src={m.img}
                                alt={m.name}
                                className="w-full h-full object-contain" 
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.parentElement!.innerHTML = `<span class="text-indigo-700 font-black text-xs">${m.name[0]}</span>`;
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

              {/* ==================== RIGHT: 3D GLASS SUMMARY ==================== */}
              <div className="lg:col-span-1 space-y-6">
                <div className={`sticky top-24 p-5 md:p-6 ${glassIridescentCard}`}>
                  <h3 className="text-indigo-200 text-xs font-black uppercase tracking-widest mb-4 border-b border-white/15 pb-3">
                    Summary
                  </h3>
                  
                  <div className="space-y-3.5 mb-6 text-xs">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-white/60">Account Email</span>
                      <span className="text-white font-bold truncate max-w-[160px]">{userEmail || 'Not logged in'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-white/60">Invoice Code</span>
                      <span className="text-amber-300 font-mono font-bold">{invoiceCode}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-white/60">Balance to add</span>
                      <span className="text-white font-bold">K {Number(amount).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-white/60">Method</span>
                      <span className="text-white font-bold">{selectedMethod}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center border-t border-white/15 pt-4 mb-6">
                    <span className="text-white font-bold text-sm">Total to pay</span>
                    <span className="text-amber-300 font-black text-lg drop-shadow-[0_0_12px_rgba(251,191,36,0.35)]">
                      K {Number(amount).toLocaleString()}
                    </span>
                  </div>

                  <button 
                    onClick={() => {
                      setStep('detail');
                      setTimeLeft(600);
                    }}
                    disabled={Number(amount) < 3000 || !userEmail}
                    className={`w-full py-3.5 rounded-2xl font-black text-xs md:text-sm uppercase tracking-wider transition-all ${
                      (Number(amount) >= 3000 && userEmail)
                        ? `${primaryGlassBtn} hover:-translate-y-0.5` 
                        : 'bg-white/[0.07] border border-white/15 text-white/35 cursor-not-allowed'
                    }`}
                  >
                    {!userEmail ? 'Please Login First' : 'Confirm Top Up'}
                  </button>
                </div>
              </div>

            </div>
          ) : (
            /* ==================== STEP 2: PAYMENT DETAIL & UPLOAD PROOF ==================== */
            <div className="max-w-2xl mx-auto space-y-6">
              
              <div className={`p-6 md:p-7 relative overflow-hidden ${glassCard}`}>
                {/* Countdown Timer Banner */}
                <div className="bg-gradient-to-r from-indigo-500/25 via-purple-500/20 to-amber-500/20 border border-white/30 text-amber-200 text-center py-3 rounded-2xl text-xs font-black tracking-wide mb-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]">
                  {timeLeft > 0 ? `⏳ Complete within ${formatTime(timeLeft)}` : "⏱ Time's up! Please restart."}
                </div>

                {/* Payment Information Sub-Card */}
                <div className={`mb-6 p-5 ${glassSubCard}`}>
                  <h4 className="text-indigo-200 text-[10px] font-black uppercase tracking-widest mb-3.5">Payment Information</h4>
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center border-b border-white/10 pb-2.5">
                      <span className="text-white/55">Invoice Code</span>
                      <span className="text-amber-300 font-mono font-bold tracking-wider">{invoiceCode}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-white/55">Method</span>
                      <span className="text-white font-bold">{selectedMethod}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-white/55">Send to Account</span>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-mono font-black text-sm">{currentMethodObj.acc}</span>
                        
                        <button 
                          onClick={() => handleCopy(currentMethodObj.acc, 'acc')}
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white/80 hover:text-white transition-all"
                          title="Copy Account Number"
                        >
                          {copied ? (
                            <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
                          ) : (
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-white/55">Account holder</span>
                      <span className="text-white font-bold">{currentMethodObj.holder}</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-white/15 pt-3.5 mt-3">
                      <span className="text-white font-bold">Total to pay</span>
                      <span className="text-amber-300 font-black text-base md:text-lg">K {Number(amount).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Proof Sub-Card */}
                <div className={`mb-6 p-5 ${glassSubCard}`}>
                  <h4 className="text-indigo-200 text-[10px] font-black uppercase tracking-widest mb-1">Payment Proof</h4>
                  <p className="text-white/55 text-[10px] mb-4">Once transferred, upload your payment screenshot below for admin verification.</p>
                  
                  <div className="flex flex-col sm:flex-row gap-3 items-center bg-white/[0.04] border border-dashed border-white/25 rounded-2xl p-3">
                    <label className="w-full sm:w-auto bg-white/10 hover:bg-white/20 border border-white/30 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] transition-all">
                      Choose File
                      <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                    </label>
                    <span className="text-white/65 text-xs truncate max-w-xs">
                      {slipFile ? slipFile.name : 'No file chosen'}
                    </span>
                  </div>

                  <button 
                    onClick={submitTopup}
                    disabled={isUploaded || isUploading || !slipFile || timeLeft <= 0} 
                    className={`w-full mt-4 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all ${
                      isUploaded 
                        ? 'bg-emerald-500/30 border border-emerald-300/45 text-emerald-200 cursor-not-allowed' 
                        : (!slipFile || isUploading || timeLeft <= 0)
                          ? 'bg-white/[0.07] border border-white/15 text-white/35 cursor-not-allowed'
                          : primaryGlassBtn
                    }`}
                  >
                    {isUploading ? 'Uploading...' : (isUploaded ? 'Proof Uploaded Successfully ✓' : 'Upload Proof & Request')}
                  </button>
                </div>

                {/* Bottom Action Buttons */}
                <div className="flex gap-3">
                  <button 
                    onClick={() => { 
                      setStep('form'); 
                      setIsUploaded(false); 
                      setSlipFile(null); 
                      generateInvoiceCode(); 
                      setAmount(""); 
                      setTimeLeft(600); 
                    }}
                    className="flex-1 bg-white/[0.08] hover:bg-white/[0.15] text-white py-3.5 rounded-2xl text-xs font-bold border border-white/20 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)] transition-all"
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