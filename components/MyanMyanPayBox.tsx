'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import QRCode from 'qrcode';

interface ActivePayment {
  orderId: string;
  amount: number;
  currency: string;
  qr: string;
  status: string;
  expiresAt: string;
}

interface Props {
  accessToken: string | null;
  onSuccess?: (amount: number) => void;
}

const STORAGE_KEY = 'pg_active_mmpay_tx';
const QUICK_AMOUNTS = [5000, 10000, 20000, 50000];

export default function MyanMyanPayBox({ accessToken, onSuccess }: Props) {
  const [amountInput, setAmountInput] = useState('10000');
  const [activePayment, setActivePayment] = useState<ActivePayment | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successAmount, setSuccessAmount] = useState<number | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const successNotifiedRef = useRef<string | null>(null);

  const saveCache = (payment: ActivePayment | null) => {
    try {
      if (payment && payment.status === 'PENDING') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payment));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {}
  };

  // Render pure, unaltered black-on-white EMVCo MMQR image (Compliance Design 04)
  useEffect(() => {
    if (!activePayment?.qr) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(activePayment.qr, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 320,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setErrorMsg('QR render error'));
  }, [activePayment?.qr]);

  // Restore cached pending payment on page reload (Compliance UX 02 & 04)
  useEffect(() => {
    if (!accessToken) return;
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed: ActivePayment = JSON.parse(cached);
        if (parsed?.orderId && new Date(parsed.expiresAt).getTime() > Date.now()) {
          setActivePayment(parsed);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch {}

    fetch('/api/myanmyanpay/status', {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok && data?.payment?.status === 'PENDING') {
          setActivePayment(data.payment);
          saveCache(data.payment);
        }
      })
      .catch(() => {});
  }, [accessToken]);

  const checkStatus = useCallback(async () => {
    if (!accessToken || !activePayment || activePayment.status !== 'PENDING') return;
    try {
      const res = await fetch(
        `/api/myanmyanpay/status?orderId=${encodeURIComponent(activePayment.orderId)}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        }
      );
      const data = await res.json();
      const status = data?.payment?.status;
      if (status === 'SUCCESS') {
        const paidAmt = Number(data.payment.amount || activePayment.amount);
        setActivePayment(null);
        saveCache(null);
        setSuccessAmount(paidAmt);
        if (successNotifiedRef.current !== activePayment.orderId) {
          successNotifiedRef.current = activePayment.orderId;
          onSuccess?.(paidAmt);
        }
      } else if (status === 'EXPIRED' || status === 'CANCELLED' || status === 'FAILED') {
        setActivePayment(null);
        saveCache(null);
        setErrorMsg(`Payment ${status.toLowerCase()}. Please generate a new QR.`);
      }
    } catch {}
  }, [accessToken, activePayment, onSuccess]);

  // Smooth background polling + instant check when returning from banking app (Compliance UX 01)
  useEffect(() => {
    if (!activePayment || activePayment.status !== 'PENDING') return;
    const poll = setInterval(checkStatus, 3000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkStatus();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activePayment, checkStatus]);

  // 15-minute Countdown Timer (Compliance Design 05)
  useEffect(() => {
    if (!activePayment?.expiresAt) {
      setSecondsLeft(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(activePayment.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        setActivePayment(null);
        saveCache(null);
        setErrorMsg('QR code expired (15 mins). Please create a new payment.');
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [activePayment?.expiresAt]);

  const handleCreatePayment = async () => {
    if (!accessToken) {
      setErrorMsg('Please log in first.');
      return;
    }
    if (activePayment) return; // Prevent duplicate request until cancelled (Compliance UX 03)
    const amt = Math.floor(Number(amountInput));
    if (!amt || amt < 500) {
      setErrorMsg('Minimum top-up amount is 500 MMK.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessAmount(null);
    try {
      const res = await fetch('/api/myanmyanpay/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ amount: amt }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data?.payment) {
        setErrorMsg(data?.error || 'Could not generate MMQR.');
        return;
      }
      setActivePayment(data.payment);
      saveCache(data.payment);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelPayment = async () => {
    if (!accessToken || !activePayment) return;
    setCancelling(true);
    setErrorMsg('');
    try {
      await fetch('/api/myanmyanpay/cancel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ orderId: activePayment.orderId }),
      });
      setActivePayment(null);
      saveCache(null);
    } catch {
      setErrorMsg('Cancel failed, please retry.');
    } finally {
      setCancelling(false);
    }
  };

  // Working Download QR button (Compliance Design 06)
  const handleDownloadQR = () => {
    if (!qrDataUrl || !activePayment) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `MMQR-${activePayment.orderId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">Instant MMQR Auto Top-up</h3>
          <p className="text-xs text-slate-500">KBZPay, WavePay, AYA Pay, CB Pay &amp; all MMQR apps</p>
        </div>
        {!logoFailed ? (
          <img
            src="/mmqr-logo.png"
            alt="MMQR Logo"
            className="h-9 w-auto object-contain shrink-0"
            onError={() => setLogoFailed(true)}
          />
        ) : (
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-extrabold tracking-wide">
            MMQR
          </span>
        )}
      </div>

      {successAmount !== null && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-1">
          <p className="text-sm font-extrabold text-emerald-700">Payment Successful!</p>
          <p className="text-xs text-emerald-700">
            +{successAmount.toLocaleString()} MMK has been automatically added to your wallet.
          </p>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {!activePayment ? (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Amount (MMK)</label>
            <input
              type="number"
              min={500}
              step={100}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="Enter amount in MMK"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {QUICK_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setAmountInput(String(amt))}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                  Number(amountInput) === amt
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {amt.toLocaleString()} MMK
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={loading || !accessToken}
            onClick={handleCreatePayment}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-bold transition-all"
          >
            {loading ? 'Generating MMQR...' : 'Generate MMQR Code'}
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center space-y-3 pt-1">
          {/* Amount strictly in MMK (Compliance Design 02) & 15 min timer (Compliance Design 05) */}
          <div className="w-full flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Total Amount</p>
              <p className="text-lg font-extrabold text-slate-900">
                {Number(activePayment.amount).toLocaleString()} MMK
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-semibold text-slate-500">Expires in</p>
              <p className="text-base font-mono font-extrabold text-amber-600">
                {mm}:{ss}
              </p>
            </div>
          </div>

          {/* Unaltered MMQR Code Image + Mandatory Powered By Text (Compliance Design 03 & 04) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col items-center shadow-sm">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="MMQR Payment Code"
                className="w-60 h-60 object-contain"
              />
            ) : (
              <div className="w-60 h-60 flex items-center justify-center text-xs text-slate-400">
                Loading QR...
              </div>
            )}
            <p className="mt-2.5 text-[11px] font-extrabold tracking-wider text-slate-700 uppercase">
              PAYMENT POWERED BY MYANMYANPAY
            </p>
            <p className="mt-0.5 text-[10px] font-mono text-slate-400">
              Order: {activePayment.orderId}
            </p>
          </div>

          <p className="text-xs text-center text-slate-500">
            Scan with any MMQR banking app. Do not close this page — your wallet updates automatically.
          </p>

          {/* Working Download QR + Cancel before creating new (Compliance Design 06 & UX 03) */}
          <div className="w-full grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadQR}
              disabled={!qrDataUrl}
              className="py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
            >
              Download QR
            </button>
            <button
              type="button"
              onClick={handleCancelPayment}
              disabled={cancelling}
              className="py-2.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-bold transition-all"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Payment'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}