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
  title = 'Scan with any MMQR banking app',
  subtitle = 'Open your bank or wallet app, scan this QR, and pay the exact amount. Your order is processed automatically.',
  cancelling = false,
  onCancel,
  onExpired,
}: Props) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [logoFailed, setLogoFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  // Unaltered black-on-white EMVCo MMQR Code (Compliance Design 04)
  useEffect(() => {
    if (!payment?.qr) return;
    QRCode.toDataURL(payment.qr, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 360,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [payment?.qr]);

  // 15-minute Countdown Timer (Compliance Design 05)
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
  const totalPay = Number(payment.totalAmount || payment.amount);

  return (
    <>
      <div className="rounded-3xl border border-[#C3A9E0]/35 bg-[#1B154A]/95 backdrop-blur-2xl p-5 md:p-6 text-white shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-[#C3A9E0]/20 pb-3">
          <span className="text-[11px] font-black uppercase tracking-widest text-[#C3A9E0]/80">MMQR</span>
          <span className="text-[11px] font-mono text-[#8ee3fc]">{payment.orderId}</span>
        </div>

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          {/* Left: MMQR Logo + Pure Unaltered QR */}
          <div className="flex flex-col items-center shrink-0">
            <div className="mb-2.5 h-8 flex items-center justify-center">
              {!logoFailed ? (
                <img
                  src="/mmqr-logo.png"
                  alt="MMQR"
                  className="h-7 w-auto object-contain"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <span className="px-2.5 py-0.5 rounded-md bg-white text-[#191252] text-xs font-black tracking-wide">
                  MMQR
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => qrDataUrl && setZoomed(true)}
              title="Tap to open full screen"
              className="rounded-2xl bg-white p-2.5 shadow-lg hover:scale-[1.02] transition-transform cursor-zoom-in"
            >
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="MMQR Payment Code" className="w-44 h-44 object-contain" />
              ) : (
                <div className="w-44 h-44 flex items-center justify-center text-xs text-slate-400">
                  Generating QR...
                </div>
              )}
            </button>
          </div>

          {/* Right: Instructions + Timer + Download & Cancel */}
          <div className="flex-1 text-center sm:text-left space-y-3">
            <div>
              <h3 className="text-sm md:text-base font-black text-white">{title}</h3>
              <p className="text-xs text-[#C3A9E0]/80 mt-1 leading-relaxed">{subtitle}</p>
            </div>

            <p className="text-xs font-bold text-[#F5F0DC]">
              QR expires in <span className="font-mono text-amber-300 text-sm">{mm}:{ss}</span>
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <button
                type="button"
                onClick={handleDownloadQR}
                disabled={!qrDataUrl}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#C3A9E0]/45 bg-[#281E76]/80 hover:bg-[#413C8F] disabled:opacity-50 text-white text-xs font-bold transition-all"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
                </svg>
                Download QR
              </button>

              <button
                type="button"
                onClick={onCancel}
                disabled={cancelling}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/30 disabled:opacity-50 text-rose-200 text-xs font-bold transition-all"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Payment'}
              </button>
            </div>

            <p className="text-[11px] text-[#C3A9E0]/65 leading-relaxed">
              In the app you can also tap the QR to open it full screen, then save it or take a screenshot.
            </p>
          </div>
        </div>

        {/* Bottom Total & Mandatory Powered By Footer */}
        <div className="border-t border-[#C3A9E0]/20 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#C3A9E0]/85">Total to pay</span>
            <div className="text-right">
              <span className="text-lg md:text-xl font-black text-[#F5F0DC]">
                {totalPay.toLocaleString()} MMK
              </span>
              {payment.fee > 0 && (
                <p className="text-[10px] text-[#C3A9E0]/65">
                  ({Number(payment.amount).toLocaleString()} MMK + {Number(payment.fee).toLocaleString()} MMK Fee)
                </p>
              )}
            </div>
          </div>

          <p className="text-center text-[11px] font-bold tracking-wider text-[#C3A9E0]/75 uppercase pt-1">
            PAYMENT POWERED BY MYANMYANPAY
          </p>
        </div>
      </div>

      {/* Fullscreen Zoom QR Overlay */}
      {zoomed && qrDataUrl && (
        <div
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-sm w-full flex flex-col items-center text-slate-900 space-y-3 shadow-2xl"
          >
            {!logoFailed && <img src="/mmqr-logo.png" alt="MMQR" className="h-8 w-auto object-contain" />}
            <img src={qrDataUrl} alt="Full Screen MMQR" className="w-72 h-72 object-contain" />
            <p className="text-base font-black">{totalPay.toLocaleString()} MMK</p>
            <p className="text-[11px] font-extrabold tracking-wider text-slate-600 uppercase">
              PAYMENT POWERED BY MYANMYANPAY
            </p>
            <button
              type="button"
              onClick={() => setZoomed(false)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}