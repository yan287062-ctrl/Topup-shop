'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export interface ActiveMMQRPayment {
  orderId: string;
  txType: 'wallet' | 'direct_order';
  amount: number;
  fee: number;
  totalAmount: number;
  currency: string;
  qr: string;
  status: string;
  expiresAt: string;
  clientToken?: string;
}

interface Props {
  payment: ActiveMMQRPayment;
  title?: string;
  subtitle?: string;
  cancelling?: boolean;
  onCancel: () => void;
  onExpired?: () => void;
}

export default function MyanMyanPayQRCard({
  payment,
  title = 'Scan MMQR to Pay',
  subtitle = 'KBZPay, WavePay, AYA Pay, UAB Pay, CB Pay & all MMQR apps',
  cancelling = false,
  onCancel,
  onExpired,
}: Props) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    if (!payment?.qr) return;
    QRCode.toDataURL(payment.qr, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 320,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [payment?.qr]);

  useEffect(() => {
    if (!payment?.expiresAt) return;
    let fired = false;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(payment.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0 && !fired) {
        fired = true;
        onExpired?.();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [payment?.expiresAt, onExpired]);

  const handleDownloadQR = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `MMQR-${payment.orderId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-lg space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-extrabold text-slate-900 truncate">{title}</h3>
          <p className="text-[11px] text-slate-500">{subtitle}</p>
        </div>
        {!logoFailed ? (
          <img
            src="/mmqr-logo.png"
            alt="MMQR Logo"
            className="h-9 w-auto object-contain shrink-0"
            onError={() => setLogoFailed(true)}
          />
        ) : (
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-extrabold tracking-wide shrink-0">
            MMQR
          </span>
        )}
      </div>

      <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold text-slate-500">Total to Pay</p>
          <p className="text-lg font-extrabold text-slate-900">
            {Number(payment.totalAmount || payment.amount).toLocaleString()} MMK
          </p>
          {payment.fee > 0 && (
            <p className="text-[10px] text-slate-500">
              ({Number(payment.amount).toLocaleString()} MMK + {Number(payment.fee).toLocaleString()} MMK Fee)
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold text-slate-500">Expires in</p>
          <p className="text-base font-mono font-extrabold text-amber-600">
            {mm}:{ss}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col items-center">
        {qrDataUrl ? (
          <img src={qrDataUrl} alt="MMQR Payment Code" className="w-60 h-60 object-contain" />
        ) : (
          <div className="w-60 h-60 flex items-center justify-center text-xs text-slate-400">
            Generating QR...
          </div>
        )}
        <p className="mt-2.5 text-[11px] font-extrabold tracking-wider text-slate-700 uppercase">
          PAYMENT POWERED BY MYANMYANPAY
        </p>
        <p className="mt-0.5 text-[10px] font-mono text-slate-400">Order: {payment.orderId}</p>
      </div>

      <p className="text-[11px] text-center text-slate-500">
        Scan with any MMQR app. Please wait here after paying — status updates automatically without refreshing.
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDownloadQR}
          disabled={!qrDataUrl}
          className="py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold transition-all"
        >
          Download QR
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={cancelling}
          className="py-2.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-bold transition-all"
        >
          {cancelling ? 'Cancelling...' : 'Cancel Payment'}
        </button>
      </div>
    </div>
  );
}