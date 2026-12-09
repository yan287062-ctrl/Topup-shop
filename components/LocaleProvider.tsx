'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type LangCode = 'en' | 'my' | 'id';
export type CurrencyCode = 'MMK' | 'IDR';

// ငွေလဲနှုန်း (1 MMK ≈ 4.2 IDR — လိုအပ်ရင် ဒီဂဏန်းကို ပြင်နိုင်ပါသည်)
export const MMK_TO_IDR_RATE = 4.2;

const TRANSLATIONS = {
  en: {
    // Navbar & Common
    navHome: 'Home',
    navAllGames: 'All Games',
    navRegionCheck: 'Region Check',
    navTrackOrder: 'Track Order',
    navSignIn: 'Sign In',
    adminOnline: 'Admin online',
    tickerText:
      'Merry Christmas & Happy Holidays!  •  Direct purchase available with payment receipt — no pre-deposit needed.  •  Top up your Wallet for 24/7 Automated Instant Top-up within seconds.',
    myAccount: 'My Account',
    currentBalance: 'Current Balance',
    topUpWallet: 'Top Up Wallet',
    logout: 'Logout',
    loginPrompt: 'Please log in to check your wallet balance and manage your account.',
    goToLogin: 'Go to Login Page',

    // BottomNav
    bottomHome: 'Home',
    bottomHistory: 'History',
    bottomWallet: 'Wallet',
    bottomInbox: 'Inbox',
    bottomAccount: 'Account',

    // Categories & Grid
    catAll: 'All',
    catFavorit: 'Favorites',
    catTopup: 'Topup Games',
    catVoucher: 'Gift Card & Voucher',
    catVpn: 'VPN',
    sectionFavorites: 'Favorite Games',
    sectionAvailable: 'Available Games & Services',
    searchPlaceholder: 'Search game or service...',
    searchAllGamesPlaceholder: 'Search game, e.g. Mobile Legends',
    emptyFav: 'No favorite games yet. Tap the ★ star on any card to add it.',
    emptySearch: 'No matching games or services found.',
    showAllGames: 'Show All Games',
    fromLabel: 'from',
    detailsLabel: 'Details',
    loadMore: 'Load More',
    moreSuffix: 'more',

    // All Games Page
    allGamesTitle1: 'All games,',
    allGamesTitle2: 'one place.',
    allGamesSub: 'Find your favorite title — top up directly from the browser without waiting.',
    balanceLabel: 'Balance',
    depositBtn: '+ Deposit',

    // Home — How it Works
    howTitle1: 'Fully Automated.',
    howTitle2: 'Instant Delivery.',
    howSub: 'Powered by our advanced auto-bot system. No waiting time, top up directly and get your items in seconds.',
    step1Title: 'Select Your Game',
    step1Desc: 'Choose Mobile Legends, PUBG, or any other supported game. Select the package you need.',
    step2Title: 'Enter Game ID',
    step2Desc: 'Carefully input your User ID & Zone ID. Our system will automatically verify your account before processing.',
    step3Title: 'Auto Processing',
    step3Desc: 'Once you confirm payment from your wallet, our bot completes the order in less than 5 seconds.',

    // Home — Stats
    trustTitle1: 'Trust the',
    trustTitle2: 'System.',
    trustSub: 'We provide a secure, fast, and automated gaming top-up experience. Thousands of gamers trust Paing Gyi Shop daily.',
    topUpNow: 'Top up now',
    statUsers: 'Active Users',
    statProducts: 'Supported Products',
    statOrders: 'Successful Orders',
    statDelivery: 'Avg. Delivery Time',

    // Home — FAQ
    faqTitle1: 'Things users',
    faqTitle2: 'ask often.',
    faq1Q: 'Can I buy directly without topping up my Wallet first?',
    faq1A: 'Yes! You can pay directly via KBZPay, WavePay, AYA Pay, or UAB Pay by uploading your transfer receipt. Our admin verifies and delivers within minutes.',
    faq2Q: 'When can I top up my Wallet balance?',
    faq2A: 'You can top up your Wallet 24/7 anytime through our website. Once your Wallet has balance, our Auto Bot delivers your orders instantly.',
    faq3Q: 'How can I contact the shop owner for support?',
    faq3A: 'If you have any questions or issues, you can reach us anytime via Telegram Support, Live Chat widget, or our Facebook Page.',

    // Footer
    footerDesc: 'Fast, reliable, and automated gaming top-ups. Buy premium subscriptions and get instant delivery 24/7 with our Auto-bot.',
    footerNav: 'Navigation',
    footerHelp: 'Help',
    footerPay: 'Payment Methods',
    footerEncrypted: 'Encrypted secure transactions',
    footerRights: '© 2026 Paing Gyi Game Store. All rights reserved.',
  },

  my: {
    // Navbar & Common
    navHome: 'ပင်မစာမျက်နှာ',
    navAllGames: 'ဂိမ်းအားလုံး',
    navRegionCheck: 'Region စစ်ရန်',
    navTrackOrder: 'အော်ဒါစစ်ရန်',
    navSignIn: 'အကောင့်ဝင်ရန်',
    adminOnline: 'Admin အွန်လိုင်းရှိသည်',
    tickerText:
      'Merry Christmas & Happy Holidays!  •  ငွေကြိုဖြည့်စရာမလိုဘဲ ငွေလွှဲပြေစာပြ၍ တိုက်ရိုက်ဝယ်ယူနိုင်ပါသည်။  •  Wallet ထဲ ငွေဖြည့်ထားပါက ၂၄ နာရီလုံး Auto Topup စနစ်ဖြင့် စက္ကန့်ပိုင်းအတွင်း ရရှိပါမည်။',
    myAccount: 'ကျွန်ုပ်၏ အကောင့်',
    currentBalance: 'လက်ကျန်ငွေ',
    topUpWallet: 'Wallet ငွေဖြည့်ရန်',
    logout: 'ထွက်ရန်',
    loginPrompt: 'သင့် Wallet လက်ကျန်ငွေနှင့် အကောင့်ကို စစ်ဆေးရန် အကောင့်ဝင်ပေးပါ။',
    goToLogin: 'Login စာမျက်နှာသို့',

    // BottomNav
    bottomHome: 'ပင်မ',
    bottomHistory: 'မှတ်တမ်း',
    bottomWallet: 'ပိုက်ဆံအိတ်',
    bottomInbox: 'စာတို',
    bottomAccount: 'အကောင့်',

    // Categories & Grid
    catAll: 'အားလုံး',
    catFavorit: 'အကြိုက်ဆုံး',
    catTopup: 'ဂိမ်းငွေဖြည့်',
    catVoucher: 'Gift Card နှင့် Voucher',
    catVpn: 'VPN',
    sectionFavorites: 'နှစ်သက်ရာ ဂိမ်းများ',
    sectionAvailable: 'ရရှိနိုင်သော ဂိမ်းနှင့် ဝန်ဆောင်မှုများ',
    searchPlaceholder: 'ဂိမ်း သို့မဟုတ် ဝန်ဆောင်မှု ရှာရန်...',
    searchAllGamesPlaceholder: 'ဂိမ်းနာမည် ရှာရန် (ဥပမာ - Mobile Legends)',
    emptyFav: 'အကြိုက်ဆုံး မှတ်ထားသော ဂိမ်းမရှိသေးပါ (ကတ်ပေါ်ရှိ ★ ကြယ်ကိုနှိပ်ပြီး ထည့်နိုင်ပါသည်)',
    emptySearch: 'ရှာဖွေနေသော ဂိမ်းမတွေ့ပါ',
    showAllGames: 'ဂိမ်းအားလုံး ပြရန်',
    fromLabel: 'မှစ၍',
    detailsLabel: 'အသေးစိတ်',
    loadMore: 'ထပ်ကြည့်ရန်',
    moreSuffix: 'ခု ကျန်သေးသည်',

    // All Games Page
    allGamesTitle1: 'ဂိမ်းအားလုံးကို',
    allGamesTitle2: 'တစ်နေရာတည်းမှာ။',
    allGamesSub: 'သင်နှစ်သက်ရာ ဂိမ်းများကို စောင့်ဆိုင်းစရာမလိုဘဲ Browser မှ တိုက်ရိုက် ဝယ်ယူဖြည့်သွင်းလိုက်ပါ။',
    balanceLabel: 'လက်ကျန်ငွေ',
    depositBtn: '+ ငွေဖြည့်ရန်',

    // Home — How it Works
    howTitle1: 'အလိုအလျောက် စနစ်ဖြင့်',
    howTitle2: 'ချက်ချင်း ရရှိမည်။',
    howSub: 'အဆင့်မြင့် Auto-Bot စနစ်ဖြင့် ချိတ်ဆက်ထားသောကြောင့် စောင့်ဆိုင်းစရာမလိုဘဲ စက္ကန့်ပိုင်းအတွင်း ဝယ်ယူရရှိနိုင်ပါသည်။',
    step1Title: 'ဂိမ်းနှင့် ပစ္စည်း ရွေးချယ်ပါ',
    step1Desc: 'Mobile Legends, PUBG နှင့် အခြားဂိမ်းများထဲမှ သင်လိုချင်သော စိန်/UC ပမာဏကို ရွေးချယ်ပါ။',
    step2Title: 'Game ID ထည့်သွင်းပါ',
    step2Desc: 'သင်၏ User ID နှင့် Zone ID ကို မှန်ကန်စွာ ထည့်ပါ။ စနစ်မှ အကောင့်နာမည်ကို အလိုအလျောက် စစ်ဆေးပေးပါမည်။',
    step3Title: 'အလိုအလျောက် ဖြည့်သွင်းပေးမည်',
    step3Desc: 'ငွေပေးချေမှု အတည်ပြုပြီးတာနဲ့ ကျွန်ုပ်တို့၏ Auto Bot မှ ၅ စက္ကန့်အတွင်း စိန်များ ချက်ချင်း ထည့်ပေးပါမည်။',

    // Home — Stats
    trustTitle1: 'စိတ်ချယုံကြည်ရသော',
    trustTitle2: 'ဝန်ဆောင်မှု။',
    trustSub: 'လုံခြုံမြန်ဆန်ပြီး ၂၄ နာရီ အလိုအလျောက် ဝန်ဆောင်မှုပေးနေသောကြောင့် ဂိမ်းကစားသူများ ယုံကြည်စွာ အသုံးပြုနေကြပါသည်။',
    topUpNow: 'အခုပဲ ဝယ်ယူရန်',
    statUsers: 'အသုံးပြုသူများ',
    statProducts: 'ဝန်ဆောင်မှု အမျိုးအစား',
    statOrders: 'အောင်မြင်ပြီး အော်ဒါ',
    statDelivery: 'ပျမ်းမျှ ကြာချိန်',

    // Home — FAQ
    faqTitle1: 'အမေးများသော',
    faqTitle2: 'မေးခွန်းများ။',
    faq1Q: 'Wallet ငွေမဖြည့်ဘဲ တိုက်ရိုက်ဝယ်လို့ရနိုင်လား?',
    faq1A: 'ရပါတယ်။ KBZPay, WavePay, AYA Pay, UAB Pay တို့ဖြင့် ငွေလွှဲပြေစာ (Screenshot) တင်ပြီး တိုက်ရိုက် ဝယ်ယူနိုင်ပါတယ်။ အက်မင်မှ စစ်ဆေးပြီး မိနစ်ပိုင်းအတွင်း ရောက်ရှိပါမည်။',
    faq2Q: 'Wallet ငွေဖြည့်ချင်ရင် ဘယ်အချိန်အတွင်း ဖြည့်လို့ရလဲ?',
    faq2A: 'Website မှတဆင့် ၂၄ နာရီ အချိန်မရွေး ငွေဖြည့်သွင်းနိုင်ပါတယ်။ Wallet ထဲတွင် ငွေရှိပါက Auto Bot မှ ချက်ချင်း (Auto) လွှဲပေးသွားမည် ဖြစ်ပါသည်။',
    faq3Q: 'အခက်အခဲရှိရင် Owner ကို ဘယ်လိုဆက်သွယ်ရမလဲ?',
    faq3A: 'အခက်အခဲ တစ်စုံတစ်ရာ ရှိပါက Telegram Support၊ Website Chat သို့မဟုတ် Facebook Page မှတဆင့် အချိန်မရွေး ဆက်သွယ် မေးမြန်းနိုင်ပါသည်။',

    // Footer
    footerDesc: 'မြန်ဆန်စိတ်ချရပြီး ၂၄ နာရီ Auto-bot စနစ်ဖြင့် ဝန်ဆောင်မှုပေးနေသော ဂိမ်းငွေဖြည့်ဆိုင် ဖြစ်ပါသည်။',
    footerNav: 'စာမျက်နှာများ',
    footerHelp: 'အကူအညီ',
    footerPay: 'ငွေပေးချေမှု စနစ်များ',
    footerEncrypted: 'လုံခြုံစိတ်ချရသော ငွေပေးချေမှုစနစ်',
    footerRights: '© 2026 Paing Gyi Game Store. မူပိုင်ခွင့်အားလုံး ထိန်းသိမ်းထားသည်။',
  },

  id: {
    // Navbar & Common
    navHome: 'Beranda',
    navAllGames: 'Semua Game',
    navRegionCheck: 'Cek Region',
    navTrackOrder: 'Lacak Pesanan',
    navSignIn: 'Masuk',
    adminOnline: 'Admin online',
    tickerText:
      'Selamat Natal & Tahun Baru!  •  Bisa beli langsung pakai bukti transfer tanpa perlu deposit dulu.  •  Isi saldo Wallet untuk Top-up Otomatis 24 jam dalam hitungan detik.',
    myAccount: 'Akun Saya',
    currentBalance: 'Saldo Saat Ini',
    topUpWallet: 'Isi Saldo',
    logout: 'Keluar',
    loginPrompt: 'Silakan masuk untuk melihat saldo wallet dan mengelola akun Anda.',
    goToLogin: 'Ke Halaman Masuk',

    // BottomNav
    bottomHome: 'Beranda',
    bottomHistory: 'Riwayat',
    bottomWallet: 'Dompet',
    bottomInbox: 'Pesan',
    bottomAccount: 'Akun',

    // Categories & Grid
    catAll: 'Semua',
    catFavorit: 'Favorit',
    catTopup: 'Topup Game',
    catVoucher: 'Gift Card & Voucher',
    catVpn: 'VPN',
    sectionFavorites: 'Game Favorit',
    sectionAvailable: 'Game & Layanan Tersedia',
    searchPlaceholder: 'Cari game atau layanan...',
    searchAllGamesPlaceholder: 'Cari game, mis. Mobile Legends',
    emptyFav: 'Belum ada game favorit. Tekan bintang ★ pada kartu untuk menambahkan.',
    emptySearch: 'Game atau layanan tidak ditemukan.',
    showAllGames: 'Tampilkan Semua Game',
    fromLabel: 'mulai',
    detailsLabel: 'Detail',
    loadMore: 'Muat Lebih Banyak',
    moreSuffix: 'lainnya',

    // All Games Page
    allGamesTitle1: 'Semua game,',
    allGamesTitle2: 'satu tempat.',
    allGamesSub: 'Temukan game favoritmu — top up langsung dari browser tanpa menunggu lama.',
    balanceLabel: 'Saldo',
    depositBtn: '+ Deposit',

    // Home — How it Works
    howTitle1: 'Serba Otomatis.',
    howTitle2: 'Pengiriman Instan.',
    howSub: 'Didukung sistem auto-bot canggih. Tanpa antre, top up langsung dan item masuk dalam hitungan detik.',
    step1Title: 'Pilih Game',
    step1Desc: 'Pilih Mobile Legends, PUBG, atau game lainnya lalu tentukan nominal paket yang diinginkan.',
    step2Title: 'Masukkan ID Game',
    step2Desc: 'Masukkan User ID & Zone ID dengan benar. Sistem akan memverifikasi akun secara otomatis.',
    step3Title: 'Proses Otomatis',
    step3Desc: 'Setelah pembayaran dikonfirmasi dari dompet, bot kami menyelesaikan pesanan dalam kurang dari 5 detik.',

    // Home — Stats
    trustTitle1: 'Percayakan pada',
    trustTitle2: 'Sistem Kami.',
    trustSub: 'Kami menghadirkan layanan top-up game yang aman, cepat, dan otomatis 24/7 untuk ribuan gamer setiap hari.',
    topUpNow: 'Top up sekarang',
    statUsers: 'Pengguna Aktif',
    statProducts: 'Produk Tersedia',
    statOrders: 'Pesanan Sukses',
    statDelivery: 'Rata-rata Proses',

    // Home — FAQ
    faqTitle1: 'Pertanyaan yang',
    faqTitle2: 'sering diajukan.',
    faq1Q: 'Apakah bisa membeli langsung tanpa isi saldo Wallet?',
    faq1A: 'Bisa! Anda dapat langsung membayar via KBZPay, WavePay, AYA Pay, atau UAB Pay dengan mengunggah bukti transfer. Admin akan memproses dalam beberapa menit.',
    faq2Q: 'Kapan saya bisa mengisi saldo Wallet?',
    faq2A: 'Anda dapat mengisi saldo Wallet kapan saja 24/7 melalui website. Jika saldo mencukupi, Auto Bot akan memproses pesanan Anda secara instan.',
    faq3Q: 'Bagaimana cara menghubungi admin jika ada kendala?',
    faq3A: 'Jika ada pertanyaan atau kendala, hubungi kami kapan saja melalui Telegram Support, Live Chat, atau halaman Facebook kami.',

    // Footer
    footerDesc: 'Top-up game cepat, aman, dan otomatis 24/7. Beli diamond dan langganan premium dengan pengiriman instan.',
    footerNav: 'Navigasi',
    footerHelp: 'Bantuan',
    footerPay: 'Metode Pembayaran',
    footerEncrypted: 'Transaksi aman & terenkripsi',
    footerRights: '© 2026 Paing Gyi Game Store. Hak cipta dilindungi.',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

interface LocaleContextValue {
  lang: LangCode;
  currency: CurrencyCode;
  setLang: (lang: LangCode) => void;
  setCurrency: (currency: CurrencyCode) => void;
  t: (key: TranslationKey) => string;
  formatPrice: (mmkAmount: number) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>('en');
  const [currency, setCurrencyState] = useState<CurrencyCode>('MMK');

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem('pg_lang') as LangCode | null;
      const savedCurr = localStorage.getItem('pg_currency') as CurrencyCode | null;
      if (savedLang && (savedLang === 'en' || savedLang === 'my' || savedLang === 'id')) {
        setLangState(savedLang);
      }
      if (savedCurr && (savedCurr === 'MMK' || savedCurr === 'IDR')) {
        setCurrencyState(savedCurr);
      }
    } catch {}
  }, []);

  const setLang = useCallback((nextLang: LangCode) => {
    setLangState(nextLang);
    try {
      localStorage.setItem('pg_lang', nextLang);
    } catch {}
  }, []);

  const setCurrency = useCallback((nextCurr: CurrencyCode) => {
    setCurrencyState(nextCurr);
    try {
      localStorage.setItem('pg_currency', nextCurr);
    } catch {}
  }, []);

  const t = useCallback(
    (key: TranslationKey) => TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key],
    [lang]
  );

  const formatPrice = useCallback(
    (mmkAmount: number) => {
      const safeVal = Number(mmkAmount) || 0;
      if (currency === 'IDR') {
        const idrVal = Math.round(safeVal * MMK_TO_IDR_RATE);
        return `Rp ${idrVal.toLocaleString('id-ID')}`;
      }
      return `K ${safeVal.toLocaleString('en-US')}`;
    },
    [currency]
  );

  return (
    <LocaleContext.Provider value={{ lang, currency, setLang, setCurrency, t, formatPrice }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    return {
      lang: 'en',
      currency: 'MMK',
      setLang: () => {},
      setCurrency: () => {},
      t: (key) => TRANSLATIONS.en[key],
      formatPrice: (mmk) => `K ${(Number(mmk) || 0).toLocaleString('en-US')}`,
    };
  }
  return ctx;
}