'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useLocale, LangCode, CurrencyCode } from './LocaleProvider';

function FlagEN({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`${className} rounded-full shrink-0 overflow-hidden shadow-sm`}>
      <clipPath id="pg_flag_en">
        <circle cx="16" cy="16" r="16" />
      </clipPath>
      <g clipPath="url(#pg_flag_en)">
        <rect width="32" height="32" fill="#012169" />
        <path d="M0 0L32 32M32 0L0 32" stroke="#FFFFFF" strokeWidth="6" />
        <path d="M0 0L32 32M32 0L0 32" stroke="#C8102E" strokeWidth="3.2" />
        <path d="M16 0V32M0 16H32" stroke="#FFFFFF" strokeWidth="9" />
        <path d="M16 0V32M0 16H32" stroke="#C8102E" strokeWidth="5.2" />
      </g>
    </svg>
  );
}

function FlagMM({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`${className} rounded-full shrink-0 overflow-hidden shadow-sm`}>
      <clipPath id="pg_flag_mm">
        <circle cx="16" cy="16" r="16" />
      </clipPath>
      <g clipPath="url(#pg_flag_mm)">
        <rect y="0" width="32" height="10.7" fill="#FECB00" />
        <rect y="10.7" width="32" height="10.6" fill="#34B233" />
        <rect y="21.3" width="32" height="10.7" fill="#EA2839" />
        <polygon
          points="16,7 18.2,13.6 25,13.6 19.5,17.6 21.6,24.2 16,20.2 10.4,24.2 12.5,17.6 7,13.6 13.8,13.6"
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
}

function FlagID({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`${className} rounded-full shrink-0 overflow-hidden shadow-sm border border-black/10`}>
      <clipPath id="pg_flag_id">
        <circle cx="16" cy="16" r="16" />
      </clipPath>
      <g clipPath="url(#pg_flag_id)">
        <rect y="0" width="32" height="16" fill="#CE1126" />
        <rect y="16" width="32" height="16" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

const LANG_OPTIONS: { code: LangCode; label: string; short: string; Flag: typeof FlagEN }[] = [
  { code: 'en', label: 'English', short: 'EN', Flag: FlagEN },
  { code: 'my', label: 'Myanmar', short: 'MY', Flag: FlagMM },
  { code: 'id', label: 'Indonesia', short: 'ID', Flag: FlagID },
];

const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; Flag: typeof FlagMM }[] = [
  { code: 'MMK', label: 'MMK (Kyat)', Flag: FlagMM },
  { code: 'IDR', label: 'IDR (Rupiah)', Flag: FlagID },
];

export default function LanguageSwitcher() {
  const { lang, currency, setLang, setCurrency } = useLocale();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLangObj = LANG_OPTIONS.find((l) => l.code === lang) || LANG_OPTIONS[0];
  const ActiveFlag = currentLangObj.Flag;

  return (
    <div ref={wrapperRef} className="relative z-50">
      {/* Trigger Pill Button (e.g. [Flag] EN · MMK v) */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-full text-[10px] sm:text-[11px] font-extrabold transition-all whitespace-nowrap border ${
          open
            ? 'bg-white text-[#111827] border-[#B5141B] shadow-md'
            : 'bg-[#1D301E]/95 hover:bg-[#5A1014]/90 text-[#EFE3C8] border-[#C9A04E]/45'
        }`}
        aria-expanded={open}
        aria-label="Select Language and Currency"
      >
        <ActiveFlag className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
        <span>
          {currentLangObj.short} · {currency}
        </span>
        <svg
          className={`w-3 h-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Clean White Dropdown Menu */}
      {open && (
        <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white text-[#1F2937] border border-black/10 shadow-[0_18px_40px_rgba(12,6,18,0.35)] p-2 z-[70]">
          {/* Languages */}
          <div className="space-y-0.5">
            {LANG_OPTIONS.map((opt) => {
              const isSelected = lang === opt.code;
              const ItemFlag = opt.Flag;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    setLang(opt.code);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    isSelected
                      ? 'bg-[#F3E8FF] text-[#111827]'
                      : 'text-[#374151] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <ItemFlag className="w-5 h-5" />
                    <span>{opt.label}</span>
                  </span>
                  {isSelected && (
                    <svg className="w-4 h-4 text-[#B5141B] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>

          {/* Currency Divider */}
          <div className="my-2 border-t border-[#F3F4F6] pt-2">
            <p className="px-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#9CA3AF]">
              CURRENCY
            </p>
            <div className="space-y-0.5">
              {CURRENCY_OPTIONS.map((cur) => {
                const isSelected = currency === cur.code;
                const CurFlag = cur.Flag;
                return (
                  <button
                    key={cur.code}
                    type="button"
                    onClick={() => {
                      setCurrency(cur.code);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                      isSelected
                        ? 'bg-[#F3E8FF] text-[#111827]'
                        : 'text-[#374151] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <CurFlag className="w-5 h-5" />
                      <span>{cur.label}</span>
                    </span>
                    {isSelected && (
                      <svg className="w-4 h-4 text-[#B5141B] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}