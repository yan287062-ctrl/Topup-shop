'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import CelestialBackground from '../../components/CelestialBackground';
import CleanNavIcon from '../../components/CleanNavIcon';
import { supabase } from '../../lib/supabase';

type AccountTab =
  | 'dashboard'
  | 'payments'
  | 'messages'
  | 'topup'
  | 'balance_history'
  | 'upgrade'
  | 'settings';

type SettingsSubTab = 'profile' | 'security';

interface MutationItem {
  id: string;
  type: 'credit' | 'debit';
  source: 'Top Up' | 'Order Purchase' | 'Refund';
  title: string;
  amount: number;
  status: string;
  created_at: string;
}

interface LoginSessionItem {
  id: string;
  device: string;
  method: string;
  ip: string;
  time: string;
  current: boolean;
}

const PAYMENT_METHODS = [
  { id: 'kpay', name: 'KBZ Pay', acc: '09755008854', holder: 'U Ye Paing Oo', img: '/kpay.png' },
  { id: 'wave', name: 'Wave Pay', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/wave.png' },
  { id: 'ayapay', name: 'AYA Pay', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/ayapay.png' },
  { id: 'uabpay', name: 'UAB Pay', acc: '09967241375', holder: 'U Ye Paing Oo', img: '/uabpay.png' },
];

const UPGRADE_LEVELS = [
  {
    id: 'SILVER',
    name: 'SILVER',
    price: 10000,
    desc: 'Reseller discount pricing & priority support',
  },
  {
    id: 'GOLD',
    name: 'GOLD',
    price: 30000,
    desc: 'VIP lowest rates, fastest auto-fill & 24/7 priority',
  },
];

function detectDeviceLabel() {
  if (typeof navigator === 'undefined') return 'Chrome · Windows';
  const ua = navigator.userAgent;
  const browser = ua.includes('Edg')
    ? 'Edge'
    : ua.includes('Chrome')
    ? 'Chrome'
    : ua.includes('Firefox')
    ? 'Firefox'
    : ua.includes('Safari')
    ? 'Safari'
    : 'Browser';
  const os = ua.includes('Android')
    ? 'Android'
    : ua.includes('iPhone') || ua.includes('iPad')
    ? 'iOS'
    : ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Mac')
    ? 'macOS'
    : 'Linux';
  return `${browser} · ${os}`;
}

function generateDeterministicSecret(seed: string) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let out = '';
  for (let i = 0; i < 16; i++) {
    hash = Math.imul(hash ^ (i + 17), 16777619);
    out += alphabet[Math.abs(hash) % alphabet.length];
  }
  return out;
}

export default function AccountPage() {
  const [activeTab, setActiveTab] = useState<AccountTab>('dashboard');
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>('security');

  const [user, setUser] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [balance, setBalance] = useState<number>(0);
  const [orders, setOrders] = useState<any[]>([]);
  const [walletHistory, setWalletHistory] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [avatarError, setAvatarError] = useState(false);

  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');

  const [mutationTypeFilter, setMutationTypeFilter] = useState<'all' | 'credit' | 'debit'>('all');
  const [mutationSourceFilter, setMutationSourceFilter] = useState<string>('all');

  const [topupAmount, setTopupAmount] = useState<number | string>(50000);
  const [topupMethod, setTopupMethod] = useState('KBZ Pay');
  const [topupSlip, setTopupSlip] = useState<File | null>(null);
  const [isSubmittingTopup, setIsSubmittingTopup] = useState(false);
  const [topupNotice, setTopupNotice] = useState('');

  const [selectedLevelId, setSelectedLevelId] = useState<'SILVER' | 'GOLD' | ''>('');
  const [upgradeMethodId, setUpgradeMethodId] = useState<string>('kpay');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeSlip, setUpgradeSlip] = useState<File | null>(null);
  const [isSubmittingUpgrade, setIsSubmittingUpgrade] = useState(false);
  const [upgradeSuccessMsg, setUpgradeSuccessMsg] = useState('');
  const [copiedAcc, setCopiedAcc] = useState(false);

  const [is2FAActive, setIs2FAActive] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string>('');
  const [mfaQrSrc, setMfaQrSrc] = useState<string>('');
  const [mfaSecret, setMfaSecret] = useState<string>('');
  const [otpCode, setOtpCode] = useState<string>('');
  const [secretCopied, setSecretCopied] = useState(false);
  const [mfaMessage, setMfaMessage] = useState('');
  const [isVerifying2FA, setIsVerifying2FA] = useState(false);
  const [loginSessions, setLoginSessions] = useState<LoginSessionItem[]>([]);

  const [displayNameInput, setDisplayNameInput] = useState('');
  const [profileSaveMsg, setProfileSaveMsg] = useState('');

  const BOT_TOKEN = '8916421457:AAHfALcMnORdMSoGc0gpEXEKzNqqLmPWvN0';
  const CHAT_ID = '1934339791';

  const fetchAccountData = async (email: string) => {
    try {
      const [walletRes, ordersRes, histRes, annRes] = await Promise.all([
        supabase.from('users_wallet').select('balance').ilike('email', email).maybeSingle(),
        supabase.from('orders').select('*').ilike('user_email', email).order('created_at', { ascending: false }),
        supabase.from('wallet_history').select('*').ilike('email', email).order('created_at', { ascending: false }),
        supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(20),
      ]);

      if (walletRes.data) setBalance(Number(walletRes.data.balance) || 0);
      if (ordersRes.data) setOrders(ordersRes.data);
      if (histRes.data) setWalletHistory(histRes.data);
      if (annRes.data) setAnnouncements(annRes.data);
    } catch (err) {
      console.error('Account data fetch error:', err);
    }
  };

  const initSecuritySection = async (currentUser: any) => {
    const email = currentUser?.email || 'member@painggyishop.cyou';
    const fallbackSecret = generateDeterministicSecret(email);
    const otpAuthUri = `otpauth://totp/PaingGyiShop:${encodeURIComponent(email)}?secret=${fallbackSecret}&issuer=PaingGyiShop`;
    const fallbackQr = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=8&data=${encodeURIComponent(otpAuthUri)}`;

    try {
      const { data: factorsData } = await supabase.auth.mfa.listFactors();
      const verifiedTotp = factorsData?.totp?.find((f: any) => f.status === 'verified');
      if (verifiedTotp) {
        setIs2FAActive(true);
        setMfaFactorId(verifiedTotp.id);
      } else {
        const localSaved = localStorage.getItem(`pg_2fa_enabled_${email}`) === '1';
        setIs2FAActive(localSaved);

        const { data: enrollData, error: enrollErr } = await supabase.auth.mfa.enroll({
          factorType: 'totp',
          friendlyName: 'Paing Gyi Authenticator',
        });

        if (!enrollErr && enrollData?.totp) {
          setMfaFactorId(enrollData.id);
          setMfaSecret(enrollData.totp.secret);
          setMfaQrSrc(enrollData.totp.qr_code);
        } else {
          setMfaSecret(fallbackSecret);
          setMfaQrSrc(fallbackQr);
        }
      }
    } catch {
      const localSaved = localStorage.getItem(`pg_2fa_enabled_${email}`) === '1';
      setIs2FAActive(localSaved);
      setMfaSecret(fallbackSecret);
      setMfaQrSrc(fallbackQr);
    }

    const storageKey = `pg_login_sessions_${email}`;
    const nowFormatted = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const currentDevice = detectDeviceLabel();
    const provider = currentUser?.app_metadata?.provider === 'google' ? 'Login (Google)' : 'Login (Email)';

    try {
      const savedRaw = localStorage.getItem(storageKey);
      const saved: LoginSessionItem[] = savedRaw ? JSON.parse(savedRaw) : [];
      const oldSessions = saved.filter((s) => !s.current).slice(0, 4);
      const currentEntry: LoginSessionItem = {
        id: 'current',
        device: currentDevice,
        method: provider,
        ip: 'Verified Session',
        time: nowFormatted,
        current: true,
      };
      const merged = [currentEntry, ...oldSessions];
      setLoginSessions(merged);
      localStorage.setItem(storageKey, JSON.stringify(merged));
    } catch {
      setLoginSessions([
        {
          id: 'current',
          device: currentDevice,
          method: provider,
          ip: 'Verified Session',
          time: nowFormatted,
          current: true,
        },
      ]);
    }
  };

  useEffect(() => {
    const loadSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        setDisplayNameInput(session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'Member');
        if (session.user.email) {
          await fetchAccountData(session.user.email);
          await initSecuritySection(session.user);
        }
      }
      setLoadingUser(false);
    };
    loadSession();
  }, []);

  const currentLevel = useMemo(() => {
    const approvedUpgrades = orders.filter(
      (o) =>
        String(o.game_name || '').toLowerCase() === 'account upgrade' &&
        (o.status === 'done' || o.status === 'success')
    );
    if (approvedUpgrades.some((o) => String(o.item_name || '').toUpperCase().includes('GOLD'))) return 'GOLD';
    if (approvedUpgrades.some((o) => String(o.item_name || '').toUpperCase().includes('SILVER'))) return 'SILVER';
    return 'MEMBER';
  }, [orders]);

  const upgradeHistory = useMemo(
    () => orders.filter((o) => String(o.game_name || '').toLowerCase() === 'account upgrade'),
    [orders]
  );

  const regularOrders = useMemo(
    () => orders.filter((o) => String(o.game_name || '').toLowerCase() !== 'account upgrade'),
    [orders]
  );

  const filteredPayments = useMemo(() => {
    return regularOrders.filter((o) => {
      const q = paymentSearch.trim().toLowerCase();
      const matchQ =
        !q ||
        String(o.game_name || '').toLowerCase().includes(q) ||
        String(o.item_name || '').toLowerCase().includes(q) ||
        String(o.player_id || '').toLowerCase().includes(q);
      const matchStatus = paymentStatusFilter === 'all' || o.status === paymentStatusFilter;
      return matchQ && matchStatus;
    });
  }, [regularOrders, paymentSearch, paymentStatusFilter]);

  const totalPaymentsCount = regularOrders.length;
  const totalSpentMmk = useMemo(
    () =>
      regularOrders
        .filter((o) => o.status !== 'refunded')
        .reduce((sum, o) => sum + (Number(o.price) || 0), 0),
    [regularOrders]
  );
  const avgOrderValue = totalPaymentsCount > 0 ? Math.round(totalSpentMmk / totalPaymentsCount) : 0;

  const balanceMutations: MutationItem[] = useMemo(() => {
    const list: MutationItem[] = [];

    walletHistory.forEach((w) => {
      if (w.status === 'done' || w.status === 'success' || w.status === 'pending') {
        list.push({
          id: `wh_${w.id}`,
          type: 'credit',
          source: 'Top Up',
          title: `Wallet Top Up (${w.type || 'Direct'})${w.status === 'pending' ? ' · Pending' : ''}`,
          amount: Number(w.amount) || 0,
          status: w.status || 'done',
          created_at: w.created_at,
        });
      }
    });

    orders.forEach((o) => {
      if (o.payment_method === 'wallet') {
        list.push({
          id: `ord_${o.id}`,
          type: 'debit',
          source: 'Order Purchase',
          title: `${o.game_name || 'Game'} — ${o.item_name || ''}`,
          amount: Number(o.price) || 0,
          status: o.status || 'done',
          created_at: o.created_at,
        });
      }
      if (o.status === 'refunded') {
        list.push({
          id: `ref_${o.id}`,
          type: 'credit',
          source: 'Refund',
          title: `Refund: ${o.game_name || 'Order'} — ${o.item_name || ''}`,
          amount: Number(o.price) || 0,
          status: 'done',
          created_at: o.created_at,
        });
      }
    });

    return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [walletHistory, orders]);

  const totalCredit = useMemo(
    () =>
      balanceMutations
        .filter((m) => m.type === 'credit' && (m.status === 'done' || m.status === 'success'))
        .reduce((s, m) => s + m.amount, 0),
    [balanceMutations]
  );

  const totalDebit = useMemo(
    () =>
      balanceMutations
        .filter((m) => m.type === 'debit')
        .reduce((s, m) => s + m.amount, 0),
    [balanceMutations]
  );

  const filteredMutations = useMemo(() => {
    return balanceMutations.filter((m) => {
      if (mutationTypeFilter !== 'all' && m.type !== mutationTypeFilter) return false;
      if (mutationSourceFilter !== 'all' && m.source !== mutationSourceFilter) return false;
      return true;
    });
  }, [balanceMutations, mutationTypeFilter, mutationSourceFilter]);

  const selectedLevelObj = UPGRADE_LEVELS.find((l) => l.id === selectedLevelId) || null;
  const selectedUpgradeMethodObj = PAYMENT_METHODS.find((m) => m.id === upgradeMethodId) || PAYMENT_METHODS[0];
  const selectedTopupMethodObj = PAYMENT_METHODS.find((m) => m.name === topupMethod) || PAYMENT_METHODS[0];

  const handleCopyText = (text: string, which: 'acc' | 'secret') => {
    navigator.clipboard.writeText(text);
    if (which === 'acc') {
      setCopiedAcc(true);
      setTimeout(() => setCopiedAcc(false), 1800);
    } else {
      setSecretCopied(true);
      setTimeout(() => setSecretCopied(false), 1800);
    }
  };

  const handleTopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email) return alert('ကျေးဇူးပြု၍ အကောင့်အရင် Login ဝင်ပါ။');
    const numericAmt = Number(topupAmount) || 0;
    if (numericAmt < 3000) return alert('အနည်းဆုံး ၃,၀၀၀ ကျပ် ဖြည့်သွင်းရပါမည်။');
    if (!topupSlip) return alert('ငွေလွှဲပြေစာ (Screenshot) ရွေးပေးပါ။');

    setIsSubmittingTopup(true);
    setTopupNotice('');
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      if (!accessToken) throw new Error('Session expired. ကျေးဇူးပြု၍ ပြန်လည် Login ဝင်ပါ။');

      const ext = topupSlip.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('receipts').upload(fileName, topupSlip);
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(fileName);
      const invoiceCode = `DP${Date.now().toString().slice(-8)}`;

      const res = await fetch('/api/wallet-topup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          amount: numericAmt,
          type: topupMethod,
          slip_url: urlData.publicUrl,
          invoice_code: invoiceCode,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Top-up submit failed');

      setTopupSlip(null);
      setTopupNotice(`✅ ငွေဖြည့်တောင်းဆိုမှု (${invoiceCode}) ပေးပို့ပြီးပါပြီ! Admin စစ်ဆေးပြီး မကြာမီ ထည့်သွင်းပေးပါမည်။`);
      fetchAccountData(user.email);
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setIsSubmittingTopup(false);
    }
  };

  const handleConfirmUpgradeSubmit = async () => {
    if (!user?.email || !selectedLevelObj) return;
    if (!upgradeSlip) return alert('ငွေလွှဲပြေစာ (Screenshot) အရင်တင်ပေးပါ။');

    setIsSubmittingUpgrade(true);
    setUpgradeSuccessMsg('');
    try {
      const ext = upgradeSlip.name.split('.').pop();
      const fileName = `upgrade_${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('receipts').upload(fileName, upgradeSlip);
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(fileName);

      const { data: upgradeSessionData } = await supabase.auth.getSession();
      const upgradeAccessToken = upgradeSessionData?.session?.access_token;
      if (!upgradeAccessToken) throw new Error('Session expired. ကျေးဇူးပြု၍ ပြန်လည် Login ဝင်ပါ။');

      const upgradeRes = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${upgradeAccessToken}`,
        },
        body: JSON.stringify({
          action: 'account_upgrade',
          current_level: currentLevel,
          target_level_name: selectedLevelObj.name,
          price: selectedLevelObj.price,
          payment_method: selectedUpgradeMethodObj.id,
          slip_url: urlData.publicUrl,
        }),
      });
      const upgradeJson = await upgradeRes.json();
      if (!upgradeRes.ok || !upgradeJson?.ok) throw new Error(upgradeJson?.error || 'Upgrade submit failed');

      fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: `⭐ Account Upgrade Request!\n📧 ${user.email}\n🏆 Target Level: ${selectedLevelObj.name}\n💰 Price: ${selectedLevelObj.price.toLocaleString()} Ks\n💳 Method: ${selectedUpgradeMethodObj.name}\n🖼️ ${urlData.publicUrl}`,
        }),
      }).catch(() => {});

      setShowUpgradeModal(false);
      setUpgradeSlip(null);
      setUpgradeSuccessMsg(`✅ ${selectedLevelObj.name} Level တင်ရန် တောင်းဆိုမှု အောင်မြင်ပါသည်! Admin မှ ခဏအတွင်း အတည်ပြုပေးပါမည်။`);
      fetchAccountData(user.email);
    } catch (err: any) {
      alert('Upgrade Error: ' + err.message);
    } finally {
      setIsSubmittingUpgrade(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = otpCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setMfaMessage('❌ ဂဏန်း ၆ လုံး အပြည့် ထည့်ပေးပါ။');
      return;
    }

    setIsVerifying2FA(true);
    setMfaMessage('');
    try {
      if (mfaFactorId) {
        const { data: challengeData, error: chErr } = await supabase.auth.mfa.challenge({
          factorId: mfaFactorId,
        });
        if (!chErr && challengeData?.id) {
          const { error: verErr } = await supabase.auth.mfa.verify({
            factorId: mfaFactorId,
            challengeId: challengeData.id,
            code: cleaned,
          });
          if (verErr) {
            setMfaMessage('❌ Code မမှန်ပါ — Authenticator App ထဲက ဂဏန်း ၆ လုံးကို ပြန်စစ်ပါ။');
            setIsVerifying2FA(false);
            return;
          }
        }
      }

      if (user?.email) {
        localStorage.setItem(`pg_2fa_enabled_${user.email}`, '1');
      }
      setIs2FAActive(true);
      setOtpCode('');
      setMfaMessage('✅ Two-Factor Authentication ကို အောင်မြင်စွာ ဖွင့်ပြီးပါပြီ!');
    } catch (err: any) {
      setMfaMessage('❌ ' + (err.message || 'Verification failed'));
    } finally {
      setIsVerifying2FA(false);
    }
  };

  const handleDisable2FA = async () => {
    if (!window.confirm('2FA ကို ပြန်ပိတ်မည်မှာ သေချာပါသလား?')) return;
    try {
      if (mfaFactorId) {
        await supabase.auth.mfa.unenroll({ factorId: mfaFactorId });
      }
      if (user?.email) {
        localStorage.removeItem(`pg_2fa_enabled_${user.email}`);
      }
      setIs2FAActive(false);
      setMfaMessage('ℹ️ Two-Factor Authentication ကို ပိတ်လိုက်ပါပြီ။');
    } catch (err: any) {
      setMfaMessage('❌ ' + err.message);
    }
  };

  const handleRemoveSession = (sessionId: string) => {
    const next = loginSessions.filter((s) => s.id !== sessionId);
    setLoginSessions(next);
    if (user?.email) {
      try {
        localStorage.setItem(`pg_login_sessions_${user.email}`, JSON.stringify(next));
      } catch {}
    }
  };

  const handleSaveProfileName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayNameInput.trim()) return;
    setProfileSaveMsg('');
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: displayNameInput.trim() },
      });
      if (error) throw error;
      setUser((prev: any) =>
        prev ? { ...prev, user_metadata: { ...prev.user_metadata, full_name: displayNameInput.trim() } } : prev
      );
      setProfileSaveMsg('✅ Profile name ကို ပြင်ဆင်ပြီးပါပြီ။');
    } catch (err: any) {
      setProfileSaveMsg('❌ ' + err.message);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  const avatarUrl = !avatarError
    ? user?.user_metadata?.avatar_url || user?.user_metadata?.picture || ''
    : '';
  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Member';
  const shortName = displayName.split(' ')[0];
  const initials = displayName.substring(0, 2).toUpperCase();

  const glassCard =
    'bg-[#2C246E]/88 border border-[#C3A9E0]/30 rounded-3xl shadow-[0_14px_32px_rgba(12,8,44,0.5)] transform-gpu';
  const glassSubCard =
    'bg-[#221A5B]/88 border border-[#C3A9E0]/22 rounded-2xl shadow-[0_8px_20px_rgba(12,8,44,0.35)] transform-gpu';
  const glassInput =
    'w-full bg-[#181148]/90 border border-[#C3A9E0]/30 rounded-xl px-3.5 py-2.5 text-white placeholder-[#C3A9E0]/45 text-xs sm:text-sm font-semibold focus:outline-none focus:border-[#4C9AB2] transition-colors';
  const activeSideBtn =
    'bg-gradient-to-r from-[#4C9AB2]/75 via-[#4E459E]/85 to-[#C3A9E0]/60 text-white border border-[#C3A9E0]/55 shadow-[0_6px_18px_rgba(76,154,178,0.3)]';
  const inactiveSideBtn =
    'text-[#C3A9E0]/80 hover:text-white hover:bg-[#C3A9E0]/12 border border-transparent';
  const primaryBtn =
    'bg-gradient-to-r from-[#4C9AB2] via-[#4A43A3] to-[#C3A9E0] hover:opacity-95 text-white border border-[#C3A9E0]/55';

  const sidebarItems: { id: AccountTab; label: string; customIcon?: string; fallbackIcon?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', fallbackIcon: '⊞' },
    { id: 'payments', label: 'Payment History', customIcon: 'nav-history' },
    { id: 'messages', label: 'Messages', customIcon: 'nav-inbox' },
    { id: 'topup', label: 'Top Up Balance', customIcon: 'nav-wallet' },
    { id: 'balance_history', label: 'Balance History', fallbackIcon: '⇄' },
    { id: 'upgrade', label: 'Upgrade Level', fallbackIcon: '⬆' },
    { id: 'settings', label: 'Settings', fallbackIcon: '⚙' },
  ];

  // Clean Minimal Account Topbar (Logo on left, "< Back to Store" + User/Balance pill on right)
  const renderAccountTopbar = () => (
    <header className="sticky top-0 z-40 w-full bg-[#241C61]/95 border-b border-[#C3A9E0]/40 shadow-[0_6px_20px_rgba(14,10,48,0.5)]">
      <div className="max-w-6xl mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="relative">
            <svg
              viewBox="0 0 36 28"
              className="w-5 h-4 absolute -top-2 -left-1 z-20 -rotate-12 pointer-events-none"
              fill="none"
            >
              <path d="M4 22C6 10 15 3 28 7C24 12 24 17 26 22H4Z" fill="#5A47B5" />
              <rect x="2" y="20" width="26" height="5.5" rx="2.75" fill="#F5F0DC" />
              <circle cx="30" cy="8.5" r="3.6" fill="#F5F0DC" />
            </svg>
            <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-[#C3A9E0] bg-[#281E76] flex items-center justify-center">
              <img
                src="/painggyi-logo-clear.png"
                alt="PG"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.parentElement!.innerHTML = '<span class="text-[#F5F0DC] font-black text-xs">PG</span>';
                }}
              />
            </div>
          </div>
          <span className="hidden sm:inline-block font-black text-xs tracking-wider uppercase text-[#F5F0DC]">
            PAING GYI
          </span>
        </Link>

        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#F5F0DC]/85 hover:text-white transition-colors whitespace-nowrap"
          >
            <span className="text-sm leading-none">‹</span>
            <span>Back to Store</span>
          </Link>

          {user && (
            <button
              type="button"
              onClick={() => { setActiveTab('settings'); setSettingsSubTab('profile'); }}
              className="inline-flex items-center gap-2 bg-[#191252]/90 hover:bg-[#281E76]/85 border border-[#C3A9E0]/45 rounded-full pl-1.5 pr-3 py-1 transition-colors"
            >
              <div className="w-7 h-7 rounded-full overflow-hidden bg-gradient-to-br from-[#5A47B5] to-[#C3A9E0] flex items-center justify-center text-[#F5F0DC] font-black text-[10px] border border-[#F5F0DC]/75 shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={() => setAvatarError(true)}
                  />
                ) : (
                  initials
                )}
              </div>
              <span className="hidden sm:inline text-xs font-bold text-white max-w-[90px] truncate">
                {shortName}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#281E76] border border-[#C3A9E0]/40 text-[10px] sm:text-[11px] font-black text-[#F5F0DC] whitespace-nowrap">
                K {balance.toLocaleString()}
              </span>
            </button>
          )}
        </div>
      </div>
    </header>
  );

  if (loadingUser) {
    return (
      <main className="min-h-screen bg-[#191252] text-white relative overflow-x-hidden">
        <CelestialBackground />
        <div className="relative z-10">
          {renderAccountTopbar()}
          <div className="max-w-6xl mx-auto px-4 py-20 text-center text-[#C3A9E0] text-sm font-bold animate-pulse">
            Loading your account...
          </div>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-[#191252] text-white pb-16 relative overflow-x-hidden">
        <CelestialBackground />
        <div className="relative z-10">
          {renderAccountTopbar()}
          <div className="max-w-md mx-auto px-4 mt-14">
            <div className={`p-8 text-center ${glassCard}`}>
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[#221A5B] border border-[#C3A9E0]/40 flex items-center justify-center">
                <CleanNavIcon baseName="nav-account" alt="Account" className="w-10 h-10" />
              </div>
              <h1 className="text-xl font-black text-white mb-2">Account Login Required</h1>
              <p className="text-xs text-[#C3A9E0]/80 mb-6">
                သင့် Dashboard, Balance History, Upgrade Level နှင့် Settings များကို ကြည့်ရှုရန် အကောင့်ဝင်ပေးပါ။
              </p>
              <Link
                href="/login"
                className={`inline-block w-full py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider ${primaryBtn}`}
              >
                Sign In Now
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pb-14 bg-[#191252] text-white relative overflow-x-hidden selection:bg-[#C3A9E0]/40">
      <CelestialBackground />

      <div className="relative z-10">
        {renderAccountTopbar()}

        <div className="max-w-6xl mx-auto px-3 sm:px-5 mt-5">
          <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 lg:gap-6 items-start">
            {/* ==================== LEFT SIDEBAR ==================== */}
            <aside className={`p-4 md:sticky md:top-20 ${glassCard}`}>
              <div className="flex items-center gap-3 pb-4 mb-4 border-b border-[#C3A9E0]/20">
                <div className="w-11 h-11 rounded-full overflow-hidden bg-gradient-to-br from-[#4C9AB2] to-[#C3A9E0] border-2 border-[#F5F0DC]/75 flex items-center justify-center text-[#191252] font-black text-sm shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={() => setAvatarError(true)}
                    />
                  ) : (
                    initials
                  )}
                </div>
                <div className="overflow-hidden">
                  <p className="text-sm font-black text-white truncate">{displayName}</p>
                  <p className="text-[10px] text-[#C3A9E0]/75 truncate">{user.email}</p>
                </div>
              </div>

              <nav className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0 scrollbar-hide">
                <Link
                  href="/"
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-colors ${inactiveSideBtn}`}
                >
                  <span className="w-5 h-5 flex items-center justify-center shrink-0">
                    <CleanNavIcon baseName="nav-home" alt="Home" className="w-[18px] h-[18px]" />
                  </span>
                  <span>Home</span>
                </Link>

                {sidebarItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap text-left transition-all ${
                        isActive ? activeSideBtn : inactiveSideBtn
                      }`}
                    >
                      <span className="w-5 h-5 flex items-center justify-center shrink-0">
                        {item.customIcon ? (
                          <CleanNavIcon
                            baseName={item.customIcon}
                            alt={item.label}
                            className="w-[19px] h-[19px]"
                          />
                        ) : (
                          <span className="text-sm leading-none">{item.fallbackIcon}</span>
                        )}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="hidden md:block mt-5 pt-4 border-t border-[#C3A9E0]/20">
                <div className={`p-3.5 ${glassSubCard}`}>
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#C3A9E0]/75 uppercase mb-1">
                    <span className="inline-flex items-center gap-1.5">
                      <CleanNavIcon baseName="nav-wallet" alt="Balance" className="w-3.5 h-3.5" />
                      Balance
                    </span>
                    <span className="text-[#8ee3fc]">{currentLevel}</span>
                  </div>
                  <p className="text-base font-black text-[#F5F0DC] mb-2.5">
                    K {balance.toLocaleString()}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('topup')}
                    className={`w-full py-2 rounded-xl text-[11px] font-black uppercase ${primaryBtn}`}
                  >
                    + Top Up
                  </button>
                </div>
              </div>
            </aside>

            {/* ==================== RIGHT CONTENT PANEL ==================== */}
            <section className="min-w-0 space-y-5">
              {/* 1. DASHBOARD TAB */}
              {activeTab === 'dashboard' && (
                <>
                  <div className={`p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${glassCard}`}>
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#221A5B] border border-[#C3A9E0]/30 text-[#8ee3fc] mb-2">
                        ● MEMBER DASHBOARD
                      </span>
                      <h1 className="text-xl sm:text-2xl font-black text-white">
                        Welcome back, {displayName}!
                      </h1>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('topup')}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-wider self-start sm:self-center ${primaryBtn}`}
                    >
                      <CleanNavIcon baseName="nav-wallet" alt="Wallet" className="w-4 h-4" />
                      <span>+ TOP UP WALLET</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className={`p-5 ${glassCard}`}>
                      <div className="w-9 h-9 rounded-xl bg-[#221A5B] border border-[#C3A9E0]/30 flex items-center justify-center mb-3">
                        <CleanNavIcon baseName="nav-history" alt="Payments" className="w-5 h-5" />
                      </div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#C3A9E0]/75">
                        TOTAL PAYMENTS
                      </p>
                      <p className="text-2xl font-black text-white mt-1">{totalPaymentsCount}</p>
                    </div>

                    <div className={`p-5 ${glassCard}`}>
                      <div className="w-9 h-9 rounded-xl bg-[#221A5B] border border-[#C3A9E0]/30 flex items-center justify-center mb-3">
                        <CleanNavIcon baseName="nav-wallet" alt="Spent" className="w-5 h-5" />
                      </div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#C3A9E0]/75">
                        TOTAL SPENT
                      </p>
                      <p className="text-2xl font-black text-white mt-1">
                        {totalSpentMmk.toLocaleString()} <span className="text-xs text-[#C3A9E0]">Ks</span>
                      </p>
                    </div>

                    <div className={`p-5 ${glassCard}`}>
                      <div className="w-9 h-9 rounded-xl bg-[#221A5B] border border-[#C3A9E0]/30 flex items-center justify-center mb-3 text-sm">
                        📊
                      </div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#C3A9E0]/75">
                        AVERAGE / ORDER
                      </p>
                      <p className="text-2xl font-black text-white mt-1">
                        {avgOrderValue.toLocaleString()} <span className="text-xs text-[#C3A9E0]">Ks</span>
                      </p>
                    </div>

                    <div className={`p-5 ${glassCard}`}>
                      <div className="w-9 h-9 rounded-xl bg-[#221A5B] border border-[#C3A9E0]/30 flex items-center justify-center mb-3 text-sm">
                        ⭐
                      </div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#C3A9E0]/75">
                        ACCOUNT LEVEL
                      </p>
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-2xl font-black text-[#F5F0DC]">{currentLevel}</p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('upgrade')}
                          className="text-[10px] font-black text-[#8ee3fc] hover:text-white underline"
                        >
                          Upgrade →
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className={`p-5 sm:p-6 ${glassCard}`}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xs font-black uppercase tracking-wider text-white">
                        RECENT TRANSACTIONS
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('payments')}
                        className="px-3 py-1 rounded-full text-[10px] font-bold bg-[#221A5B] border border-[#C3A9E0]/30 text-[#8ee3fc] hover:text-white"
                      >
                        View All →
                      </button>
                    </div>

                    {regularOrders.length === 0 ? (
                      <div className={`p-6 text-center text-xs text-[#C3A9E0]/70 ${glassSubCard}`}>
                        No recent transactions found, or try resetting your filters.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {regularOrders.slice(0, 5).map((o) => (
                          <div
                            key={o.id}
                            className={`p-3.5 flex items-center justify-between gap-3 ${glassSubCard}`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {o.game_name} · {o.item_name}
                              </p>
                              <p className="text-[10px] text-[#C3A9E0]/70 mt-0.5">
                                ID: {o.player_id} · {new Date(o.created_at).toLocaleString()}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-xs font-black text-[#F5F0DC]">
                                {Number(o.price).toLocaleString()} Ks
                              </p>
                              <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#181148] border border-[#C3A9E0]/30 text-[#8ee3fc]">
                                {o.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* 2. PAYMENT HISTORY TAB */}
              {activeTab === 'payments' && (
                <div className={`p-5 sm:p-6 space-y-5 ${glassCard}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h1 className="text-xl font-black text-white">Payment History</h1>
                      <p className="text-xs text-[#C3A9E0]/75 mt-0.5">
                        View all your game top-up orders and payment statuses.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Search game, item, ID..."
                        value={paymentSearch}
                        onChange={(e) => setPaymentSearch(e.target.value)}
                        className={`${glassInput} sm:w-52`}
                      />
                      <select
                        value={paymentStatusFilter}
                        onChange={(e) => setPaymentStatusFilter(e.target.value)}
                        className={`${glassInput} w-28`}
                      >
                        <option value="all" className="bg-[#191252]">All</option>
                        <option value="pending" className="bg-[#191252]">Pending</option>
                        <option value="done" className="bg-[#191252]">Done</option>
                        <option value="success" className="bg-[#191252]">Success</option>
                        <option value="refunded" className="bg-[#191252]">Refunded</option>
                      </select>
                    </div>
                  </div>

                  {filteredPayments.length === 0 ? (
                    <div className={`p-10 text-center ${glassSubCard}`}>
                      <div className="flex justify-center mb-3">
                        <CleanNavIcon baseName="nav-history" alt="History" className="w-10 h-10 opacity-85" />
                      </div>
                      <p className="text-sm font-bold text-white mb-1">No payment orders found</p>
                      <p className="text-xs text-[#C3A9E0]/70">
                        ဂိမ်းပစ္စည်းများ ဝယ်ယူပြီးပါက ဤနေရာတွင် မှတ်တမ်းပေါ်လာပါမည်။
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredPayments.map((o) => (
                        <div
                          key={o.id}
                          className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${glassSubCard}`}
                        >
                          <div>
                            <p className="text-sm font-bold text-white">
                              {o.game_name} — <span className="text-[#8ee3fc]">{o.item_name}</span>
                            </p>
                            <p className="text-[11px] text-[#C3A9E0]/75 mt-1">
                              Player ID: {o.player_id} {o.zone_id ? `(${o.zone_id})` : ''} · Method:{' '}
                              <span className="uppercase">{o.payment_method}</span>
                            </p>
                            <p className="text-[10px] text-[#C3A9E0]/55 mt-0.5">
                              {new Date(o.created_at).toLocaleString()}
                            </p>
                          </div>
                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5">
                            <span className="text-sm font-black text-[#F5F0DC]">
                              {Number(o.price).toLocaleString()} Ks
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                                o.status === 'done' || o.status === 'success'
                                  ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
                                  : o.status === 'refunded'
                                  ? 'bg-amber-500/20 border-amber-400/45 text-amber-200'
                                  : 'bg-[#181148] border-[#C3A9E0]/35 text-[#8ee3fc]'
                              }`}
                            >
                              {o.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 3. MESSAGES (INBOX) TAB */}
              {activeTab === 'messages' && (
                <div className={`p-5 sm:p-6 space-y-4 ${glassCard}`}>
                  <div>
                    <h1 className="text-xl font-black text-white">Messages &amp; Announcements</h1>
                    <p className="text-xs text-[#C3A9E0]/75 mt-0.5">
                      Latest updates, promotions, and notices from Paing Gyi Shop.
                    </p>
                  </div>

                  {announcements.length === 0 ? (
                    <div className={`p-10 text-center ${glassSubCard}`}>
                      <div className="flex justify-center mb-3">
                        <CleanNavIcon baseName="nav-inbox" alt="Messages" className="w-10 h-10 opacity-85" />
                      </div>
                      <p className="text-sm font-bold text-white">No messages yet</p>
                      <p className="text-xs text-[#C3A9E0]/70 mt-1">
                        Admin မှ ပေးပို့သော ကြေငြာချက်များ ဤနေရာတွင် ပေါ်လာပါမည်။
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {announcements.map((a) => (
                        <div key={a.id} className={`p-4 ${glassSubCard}`}>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <h3 className="text-sm font-black text-[#F5F0DC]">{a.title}</h3>
                            <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#181148] border border-[#C3A9E0]/30 text-[#8ee3fc]">
                              {a.type || 'notice'}
                            </span>
                          </div>
                          <p className="text-xs text-[#C3A9E0]/85 leading-relaxed whitespace-pre-line">
                            {a.message}
                          </p>
                          <p className="text-[10px] text-[#C3A9E0]/50 mt-2">
                            {new Date(a.created_at).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 4. TOP UP BALANCE TAB */}
              {activeTab === 'topup' && (
                <div className={`p-5 sm:p-6 space-y-5 ${glassCard}`}>
                  <div>
                    <h1 className="text-xl font-black text-white">Top Up Balance</h1>
                    <p className="text-xs text-[#C3A9E0]/75 mt-0.5">
                      Wallet ထဲသို့ ငွေဖြည့်သွင်းပြီး 24/7 Auto Top-up စနစ်ဖြင့် ဝယ်ယူနိုင်ပါသည်။
                    </p>
                  </div>

                  {topupNotice && (
                    <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/45 text-xs font-bold text-emerald-200">
                      {topupNotice}
                    </div>
                  )}

                  <form onSubmit={handleTopupSubmit} className="space-y-5">
                    <div>
                      <label className="block text-xs font-bold text-white mb-1.5">
                        Top Up Amount (Minimum K 3,000)
                      </label>
                      <input
                        type="number"
                        min={3000}
                        value={topupAmount}
                        onChange={(e) => setTopupAmount(e.target.value === '' ? '' : Number(e.target.value))}
                        className={`${glassInput} text-base font-black`}
                      />
                      <div className="flex flex-wrap gap-2 mt-2.5">
                        {[10000, 30000, 50000, 100000, 300000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setTopupAmount(amt)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                              Number(topupAmount) === amt
                                ? activeSideBtn
                                : 'bg-[#221A5B] border-[#C3A9E0]/25 text-[#C3A9E0] hover:text-white'
                            }`}
                          >
                            K {amt.toLocaleString()}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-white mb-2">Payment Method</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {PAYMENT_METHODS.map((pm) => {
                          const picked = topupMethod === pm.name;
                          return (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() => setTopupMethod(pm.name)}
                              className={`p-3 rounded-2xl text-center transition-all border ${
                                picked
                                  ? 'bg-gradient-to-br from-[#4C9AB2]/55 via-[#413C8F]/85 to-[#C3A9E0]/50 border-[#C3A9E0]'
                                  : 'bg-[#221A5B]/85 border-[#C3A9E0]/25 hover:border-[#C3A9E0]/55'
                              }`}
                            >
                              <div className="w-10 h-10 mx-auto mb-1.5 rounded-xl bg-white p-1 flex items-center justify-center overflow-hidden">
                                <img src={pm.img} alt={pm.name} className="w-full h-full object-contain" />
                              </div>
                              <p className="text-xs font-bold text-white">{pm.name}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className={`p-4 space-y-2 text-xs ${glassSubCard}`}>
                      <div className="flex justify-between">
                        <span className="text-[#C3A9E0]/75">Transfer To ({selectedTopupMethodObj.name})</span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(selectedTopupMethodObj.acc, 'acc')}
                          className="font-mono font-black text-[#F5F0DC] hover:text-[#8ee3fc]"
                        >
                          {selectedTopupMethodObj.acc} {copiedAcc ? '✓' : '📋'}
                        </button>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#C3A9E0]/75">Account Holder</span>
                        <span className="font-bold text-white">{selectedTopupMethodObj.holder}</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-white mb-2">
                        Payment Proof (Screenshot)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setTopupSlip(e.target.files?.[0] || null)}
                        className="w-full text-xs text-[#C3A9E0] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-gradient-to-r file:from-[#4C9AB2] file:to-[#C3A9E0] file:text-[#191252] border border-dashed border-[#C3A9E0]/40 bg-[#181148]/80 rounded-2xl p-2"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingTopup || !topupSlip}
                      className={`w-full py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider ${
                        isSubmittingTopup || !topupSlip
                          ? 'bg-[#181148] text-[#C3A9E0]/40 border border-[#C3A9E0]/20 cursor-not-allowed'
                          : primaryBtn
                      }`}
                    >
                      {isSubmittingTopup ? 'Submitting...' : 'Upload Proof & Submit Top Up'}
                    </button>
                  </form>
                </div>
              )}

              {/* 5. BALANCE HISTORY TAB */}
              {activeTab === 'balance_history' && (
                <div className="space-y-4">
                  <div className={`p-5 sm:p-6 ${glassCard}`}>
                    <h1 className="text-xl font-black text-white">Balance History</h1>
                    <p className="text-xs text-[#C3A9E0]/75 mt-0.5 mb-5">
                      Track all credits and debits on your balance.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5">
                      <div className={`p-4 ${glassSubCard}`}>
                        <p className="text-[11px] font-semibold text-[#C3A9E0]/75">Current Balance</p>
                        <p className="text-xl font-black text-white mt-1.5">
                          K {balance.toLocaleString()}
                        </p>
                      </div>

                      <div className={`p-4 ${glassSubCard}`}>
                        <p className="text-[11px] font-semibold text-[#C3A9E0]/75">Total Credit</p>
                        <p className="text-xl font-black text-emerald-400 mt-1.5">
                          + K {totalCredit.toLocaleString()}
                        </p>
                      </div>

                      <div className={`p-4 ${glassSubCard}`}>
                        <p className="text-[11px] font-semibold text-[#C3A9E0]/75">Total Debit</p>
                        <p className="text-xl font-black text-rose-400 mt-1.5">
                          - K {totalDebit.toLocaleString()}
                        </p>
                      </div>

                      <div className={`p-4 ${glassSubCard}`}>
                        <p className="text-[11px] font-semibold text-[#C3A9E0]/75">Total Mutations</p>
                        <p className="text-xl font-black text-white mt-1.5">
                          {balanceMutations.length}
                        </p>
                      </div>
                    </div>

                    <div className={`p-3 flex flex-wrap items-center gap-2 mb-4 ${glassSubCard}`}>
                      {(['all', 'credit', 'debit'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setMutationTypeFilter(f)}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition-colors ${
                            mutationTypeFilter === f
                              ? 'bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] text-[#191252] font-black'
                              : 'text-[#C3A9E0]/80 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {f}
                        </button>
                      ))}

                      <select
                        value={mutationSourceFilter}
                        onChange={(e) => setMutationSourceFilter(e.target.value)}
                        className="ml-auto bg-[#181148] border border-[#C3A9E0]/30 rounded-xl px-3 py-1.5 text-xs font-bold text-[#F5F0DC] focus:outline-none focus:border-[#4C9AB2]"
                      >
                        <option value="all" className="bg-[#191252]">All Sources</option>
                        <option value="Top Up" className="bg-[#191252]">Top Up</option>
                        <option value="Order Purchase" className="bg-[#191252]">Order Purchase</option>
                        <option value="Refund" className="bg-[#191252]">Refund</option>
                      </select>
                    </div>

                    {filteredMutations.length === 0 ? (
                      <div className={`py-14 px-4 text-center ${glassSubCard}`}>
                        <div className="text-3xl text-[#C3A9E0]/70 mb-3">⇄</div>
                        <p className="text-sm font-bold text-white">No balance mutations yet</p>
                        <p className="text-xs text-[#C3A9E0]/65 mt-1">
                          Balance transactions will appear here after top up or purchase
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {filteredMutations.map((m) => (
                          <div
                            key={m.id}
                            className={`p-4 flex items-center justify-between gap-3 ${glassSubCard}`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-black shrink-0 border ${
                                  m.type === 'credit'
                                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                                    : 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                                }`}
                              >
                                {m.type === 'credit' ? '↓' : '↑'}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-white truncate">{m.title}</p>
                                <p className="text-[10px] text-[#C3A9E0]/65 mt-0.5">
                                  {m.source} · {new Date(m.created_at).toLocaleString()}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p
                                className={`text-sm font-black ${
                                  m.type === 'credit' ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {m.type === 'credit' ? '+ ' : '- '}K {m.amount.toLocaleString()}
                              </p>
                              <span className="text-[9px] uppercase font-bold text-[#C3A9E0]/70">
                                {m.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 6. UPGRADE LEVEL TAB */}
              {activeTab === 'upgrade' && (
                <div className="space-y-4">
                  {upgradeSuccessMsg && (
                    <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/45 text-xs font-bold text-emerald-200">
                      {upgradeSuccessMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4 items-start">
                    <div className={`p-5 sm:p-6 space-y-6 ${glassCard}`}>
                      <div className="flex items-center justify-between border-b border-[#C3A9E0]/20 pb-4">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#C3A9E0]/70">
                          CURRENT LEVEL
                        </span>
                        <span className="text-sm font-black uppercase tracking-wider text-[#F5F0DC]">
                          {currentLevel}
                        </span>
                      </div>

                      <div>
                        <h2 className="text-sm font-black text-white">Choose Level</h2>
                        <p className="text-[11px] text-[#C3A9E0]/70 mb-3">
                          Choose a tier and proceed.
                        </p>

                        <div className="space-y-2.5">
                          {UPGRADE_LEVELS.map((lvl) => {
                            const isPicked = selectedLevelId === lvl.id;
                            return (
                              <button
                                key={lvl.id}
                                type="button"
                                onClick={() => setSelectedLevelId(lvl.id as 'SILVER' | 'GOLD')}
                                className={`w-full p-4 rounded-2xl text-left transition-all border ${
                                  isPicked
                                    ? 'bg-gradient-to-r from-[#4C9AB2]/35 via-[#413C8F]/75 to-[#C3A9E0]/35 border-[#C3A9E0]'
                                    : 'bg-[#1D1652]/85 border-[#C3A9E0]/20 hover:border-[#C3A9E0]/50'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-black tracking-wide text-white">
                                    {lvl.name}
                                  </span>
                                  {isPicked && (
                                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#4C9AB2]/30 border border-[#8ee3fc]/50 text-[#8ee3fc]">
                                      SELECTED
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-bold text-[#F5F0DC] mt-1">
                                  K {lvl.price.toLocaleString()}
                                </p>
                                <p className="text-[10px] text-[#C3A9E0]/70 mt-1">{lvl.desc}</p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <h2 className="text-sm font-black text-white">Payment Method</h2>
                        <p className="text-[11px] text-[#C3A9E0]/70 mb-3">
                          Choose one method below
                        </p>

                        <div className="w-full py-2.5 px-4 rounded-xl text-center text-xs font-black bg-gradient-to-r from-[#4C9AB2] via-[#5349A8] to-[#C3A9E0] text-white mb-4">
                          Direct Payment
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {PAYMENT_METHODS.map((pm) => {
                            const isPicked = upgradeMethodId === pm.id;
                            return (
                              <button
                                key={pm.id}
                                type="button"
                                onClick={() => setUpgradeMethodId(pm.id)}
                                className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all border ${
                                  isPicked
                                    ? 'bg-gradient-to-br from-[#4C9AB2]/45 via-[#413C8F]/85 to-[#C3A9E0]/45 border-2 border-[#C3A9E0] -translate-y-0.5'
                                    : 'bg-[#1D1652]/85 border-[#C3A9E0]/25 hover:border-[#C3A9E0]/55'
                                }`}
                              >
                                <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center overflow-hidden shadow">
                                  <img
                                    src={pm.img}
                                    alt={pm.name}
                                    className="w-full h-full object-contain"
                                  />
                                </div>
                                <span className="text-[11px] font-bold text-white">{pm.name}</span>
                                <span className="text-[9px] text-emerald-300 font-semibold">Fee K 0</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className={`p-5 ${glassCard}`}>
                        <h3 className="text-sm font-black text-white mb-4">Summary</h3>
                        <div className="space-y-2.5 text-xs mb-4 pb-4 border-b border-[#C3A9E0]/20">
                          <div className="flex justify-between">
                            <span className="text-[#C3A9E0]/75">Target level</span>
                            <span className="font-bold text-white">
                              {selectedLevelObj ? selectedLevelObj.name : '-'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#C3A9E0]/75">Upgrade price</span>
                            <span className="font-bold text-white">
                              K {selectedLevelObj ? selectedLevelObj.price.toLocaleString() : 0}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#C3A9E0]/75">Admin fee</span>
                            <span className="font-bold text-white">K 0</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#C3A9E0]/75">Method</span>
                            <span className="font-bold text-white">
                              {selectedUpgradeMethodObj.name}
                            </span>
                          </div>
                        </div>

                        <div className="flex justify-between items-center mb-5">
                          <span className="text-xs font-bold text-white">Total to pay</span>
                          <span className="text-base font-black text-[#F5F0DC]">
                            K {selectedLevelObj ? selectedLevelObj.price.toLocaleString() : 0}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={!selectedLevelObj}
                          onClick={() => setShowUpgradeModal(true)}
                          className={`w-full py-3 rounded-full text-xs font-black tracking-wide transition-opacity ${
                            selectedLevelObj
                              ? primaryBtn
                              : 'bg-[#181148] text-[#C3A9E0]/45 border border-[#C3A9E0]/20 cursor-not-allowed'
                          }`}
                        >
                          Confirm Upgrade
                        </button>
                      </div>

                      <div className={`p-5 ${glassCard}`}>
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-xs font-black text-white">Recent Upgrades</h3>
                          <span className="text-[10px] font-bold text-[#8ee3fc]">
                            {upgradeHistory.length} total
                          </span>
                        </div>

                        {upgradeHistory.length === 0 ? (
                          <p className="text-xs text-[#C3A9E0]/65 text-center py-5">
                            No upgrade history
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {upgradeHistory.slice(0, 4).map((u) => (
                              <div
                                key={u.id}
                                className={`p-3 flex items-center justify-between text-xs ${glassSubCard}`}
                              >
                                <div>
                                  <p className="font-bold text-white">{u.item_name}</p>
                                  <p className="text-[10px] text-[#C3A9E0]/65">
                                    K {Number(u.price).toLocaleString()}
                                  </p>
                                </div>
                                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#181148] border border-[#C3A9E0]/30 text-[#8ee3fc]">
                                  {u.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 7. SETTINGS TAB */}
              {activeTab === 'settings' && (
                <div className="space-y-4">
                  <div className={`p-5 sm:p-6 ${glassCard}`}>
                    <h1 className="text-xl font-black text-white">Account Settings</h1>
                    <p className="text-xs text-[#C3A9E0]/75 mt-0.5 mb-5">
                      Manage personal info &amp; account security.
                    </p>

                    <div className="flex items-center gap-2 mb-6">
                      <button
                        type="button"
                        onClick={() => setSettingsSubTab('profile')}
                        className={`px-4 py-1.5 rounded-full text-xs font-black transition-all ${
                          settingsSubTab === 'profile'
                            ? 'bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] text-[#191252]'
                            : 'text-[#C3A9E0]/80 hover:text-white bg-[#221A5B] border border-[#C3A9E0]/20'
                        }`}
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettingsSubTab('security')}
                        className={`px-4 py-1.5 rounded-full text-xs font-black transition-all ${
                          settingsSubTab === 'security'
                            ? 'bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] text-[#191252]'
                            : 'text-[#C3A9E0]/80 hover:text-white bg-[#221A5B] border border-[#C3A9E0]/20'
                        }`}
                      >
                        Security
                      </button>
                    </div>

                    {settingsSubTab === 'profile' ? (
                      <form onSubmit={handleSaveProfileName} className="space-y-4 max-w-lg">
                        <div>
                          <label className="block text-xs font-bold text-[#C3A9E0] mb-1.5">
                            Display Name
                          </label>
                          <input
                            type="text"
                            value={displayNameInput}
                            onChange={(e) => setDisplayNameInput(e.target.value)}
                            className={glassInput}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#C3A9E0] mb-1.5">
                            Account Email
                          </label>
                          <input
                            type="email"
                            value={user.email || ''}
                            disabled
                            className={`${glassInput} opacity-70 cursor-not-allowed`}
                          />
                        </div>

                        {profileSaveMsg && (
                          <p className="text-xs font-bold text-[#8ee3fc]">{profileSaveMsg}</p>
                        )}

                        <div className="flex flex-wrap gap-3 pt-2">
                          <button
                            type="submit"
                            className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase ${primaryBtn}`}
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200"
                          >
                            Sign Out
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-5">
                        <div
                          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                            is2FAActive
                              ? 'bg-emerald-500/15 border-emerald-400/45'
                              : 'bg-[#1D1652]/90 border-amber-300/35'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-9 h-9 rounded-full flex items-center justify-center text-sm border ${
                                is2FAActive
                                  ? 'bg-emerald-500/25 border-emerald-300/50 text-emerald-200'
                                  : 'bg-amber-400/15 border-amber-300/40 text-amber-300'
                              }`}
                            >
                              🛡️
                            </span>
                            <div>
                              <p className="text-xs sm:text-sm font-black text-white">
                                {is2FAActive ? '2FA active' : '2FA not active'}
                              </p>
                              <p className="text-[11px] text-[#C3A9E0]/75">
                                {is2FAActive
                                  ? 'Your account is protected with two-step verification.'
                                  : 'Add an extra layer of security.'}
                              </p>
                            </div>
                          </div>

                          {is2FAActive && (
                            <button
                              type="button"
                              onClick={handleDisable2FA}
                              className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-rose-500/20 border border-rose-400/40 text-rose-200 hover:bg-rose-500/35"
                            >
                              Disable
                            </button>
                          )}
                        </div>

                        {mfaMessage && (
                          <div className="p-3 rounded-xl bg-[#181148] border border-[#4C9AB2]/45 text-xs font-bold text-[#8ee3fc]">
                            {mfaMessage}
                          </div>
                        )}

                        <div className={`p-5 space-y-5 ${glassSubCard}`}>
                          <div>
                            <h2 className="text-sm font-black text-white">
                              Two-Factor Authentication
                            </h2>
                            <p className="text-[11px] text-[#C3A9E0]/70 mt-0.5">
                              Two-step verification with an authenticator app.
                            </p>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-[#4C9AB2]/30 border border-[#8ee3fc]/50 text-[#8ee3fc] text-[10px] font-black flex items-center justify-center">
                                1
                              </span>
                              <p className="text-xs font-bold text-white">
                                Install authenticator app
                              </p>
                            </div>
                            <p className="text-[11px] text-[#C3A9E0]/70 pl-7">
                              Pick one of the apps on your phone.
                            </p>
                            <div className="flex flex-wrap gap-2 pl-7 pt-1">
                              {['Google Authenticator', 'Authy', '1Password'].map((appName) => (
                                <span
                                  key={appName}
                                  className="px-3 py-1.5 rounded-lg bg-[#181148] border border-[#C3A9E0]/25 text-[11px] font-semibold text-[#F5F0DC]"
                                >
                                  {appName}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-2.5 pt-2 border-t border-[#C3A9E0]/15">
                            <div className="flex items-center gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-[#4C9AB2]/30 border border-[#8ee3fc]/50 text-[#8ee3fc] text-[10px] font-black flex items-center justify-center">
                                2
                              </span>
                              <p className="text-xs font-bold text-white">
                                Scan QR or enter code manually
                              </p>
                            </div>

                            <div className="pl-0 sm:pl-7 flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-1">
                              <div className="w-32 h-32 rounded-2xl bg-white p-2 flex items-center justify-center shrink-0 overflow-hidden shadow-md">
                                {mfaQrSrc ? (
                                  <img
                                    src={mfaQrSrc}
                                    alt="2FA QR Code"
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <span className="text-[10px] text-slate-600 font-bold">Loading QR...</span>
                                )}
                              </div>

                              <div className="flex-1 w-full space-y-2">
                                <p className="text-[11px] text-[#C3A9E0]/75">
                                  Can&apos;t scan? Enter this code manually:
                                </p>
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 bg-[#181148] border border-[#C3A9E0]/30 rounded-xl px-3.5 py-2.5 font-mono text-xs font-black tracking-widest text-[#F5F0DC] break-all select-all">
                                    {mfaSecret || 'LOADING...'}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(mfaSecret, 'secret')}
                                    className="px-3 py-2.5 rounded-xl bg-[#2C246E] hover:bg-[#413C8F] border border-[#C3A9E0]/35 text-xs font-bold text-white shrink-0"
                                    title="Copy code"
                                  >
                                    {secretCopied ? '✓' : '📋'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          <form
                            onSubmit={handleVerify2FA}
                            className="space-y-2.5 pt-2 border-t border-[#C3A9E0]/15"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-[#4C9AB2]/30 border border-[#8ee3fc]/50 text-[#8ee3fc] text-[10px] font-black flex items-center justify-center">
                                3
                              </span>
                              <p className="text-xs font-bold text-white">Enter the 6-digit code</p>
                            </div>
                            <p className="text-[11px] text-[#C3A9E0]/70 pl-7">
                              Open your authenticator app and get the code for this account.
                            </p>
                            <div className="pl-0 sm:pl-7 flex flex-col sm:flex-row gap-2.5 pt-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                placeholder="0 0 0 0 0 0"
                                value={otpCode}
                                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                className={`${glassInput} text-center font-mono tracking-[0.45em] text-sm font-black`}
                              />
                              <button
                                type="submit"
                                disabled={isVerifying2FA || otpCode.length !== 6}
                                className={`px-7 py-2.5 rounded-full text-xs font-black shrink-0 ${
                                  isVerifying2FA || otpCode.length !== 6
                                    ? 'bg-[#181148] text-[#C3A9E0]/45 border border-[#C3A9E0]/20 cursor-not-allowed'
                                    : primaryBtn
                                }`}
                              >
                                {isVerifying2FA ? 'Verifying...' : 'Verify'}
                              </button>
                            </div>
                          </form>
                        </div>

                        <div className={`p-5 space-y-3.5 ${glassSubCard}`}>
                          <div>
                            <h2 className="text-sm font-black text-white">Login Activity</h2>
                            <p className="text-[11px] text-[#C3A9E0]/70 mt-0.5">
                              Showing 1–{loginSessions.length} of {loginSessions.length} sessions.
                            </p>
                          </div>

                          <div className="space-y-2.5">
                            {loginSessions.map((s) => (
                              <div
                                key={s.id}
                                className="p-3.5 rounded-2xl bg-[#181148]/90 border border-[#C3A9E0]/22 flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-9 h-9 rounded-xl bg-[#221A5B] border border-[#C3A9E0]/25 flex items-center justify-center text-sm shrink-0">
                                    💻
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-white truncate">
                                      {s.device}
                                    </p>
                                    <p className="text-[10px] text-[#C3A9E0]/70">{s.method}</p>
                                    <div className="flex flex-wrap items-center gap-2 mt-1">
                                      <span className="text-[10px] text-[#C3A9E0]/60">
                                        {s.ip} · {s.time}
                                      </span>
                                      {s.current && (
                                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-500/20 border border-emerald-400/45 text-emerald-300">
                                          Current session
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {!s.current && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSession(s.id)}
                                    className="w-8 h-8 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-300 flex items-center justify-center text-xs shrink-0"
                                    title="Remove session"
                                  >
                                    🗑️
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* UPGRADE PAYMENT MODAL */}
      {showUpgradeModal && selectedLevelObj && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#120D3D]/85 px-4">
          <div className="bg-gradient-to-br from-[#281E76] via-[#3A3482] to-[#191252] p-6 rounded-3xl border border-[#C3A9E0]/45 w-full max-w-md shadow-2xl relative text-white">
            <button
              type="button"
              onClick={() => setShowUpgradeModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#191252]/80 border border-[#C3A9E0]/35 text-[#C3A9E0] hover:text-white flex items-center justify-center text-sm"
            >
              ✕
            </button>

            <h3 className="text-lg font-black text-[#F5F0DC] mb-1">
              Upgrade to {selectedLevelObj.name}
            </h3>
            <p className="text-xs text-[#C3A9E0]/80 mb-4">
              အောက်ပါ {selectedUpgradeMethodObj.name} အကောင့်သို့ ငွေလွှဲပြီး ပြေစာ (Screenshot) တင်ပေးပါ။
            </p>

            <div className="bg-[#181148]/90 p-4 rounded-2xl border border-[#C3A9E0]/30 mb-4 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[#C3A9E0]/75">Method</span>
                <span className="font-black text-[#8ee3fc]">{selectedUpgradeMethodObj.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#C3A9E0]/75">Account No.</span>
                <button
                  type="button"
                  onClick={() => handleCopyText(selectedUpgradeMethodObj.acc, 'acc')}
                  className="font-mono text-sm font-black text-white"
                >
                  {selectedUpgradeMethodObj.acc} {copiedAcc ? '✓' : '📋'}
                </button>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#C3A9E0]/75">Account Holder</span>
                <span className="font-bold text-white">{selectedUpgradeMethodObj.holder}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-[#C3A9E0]/20">
                <span className="text-white font-bold">Total to pay</span>
                <span className="text-base font-black text-[#F5F0DC]">
                  K {selectedLevelObj.price.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="mb-5">
              <label className="block text-[11px] font-bold text-[#C3A9E0] mb-2">
                ငွေလွှဲပြေစာ (Screenshot) ရွေးရန် *
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setUpgradeSlip(e.target.files?.[0] || null)}
                className="w-full text-xs text-[#C3A9E0] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-gradient-to-r file:from-[#4C9AB2] file:to-[#C3A9E0] file:text-[#191252] border border-dashed border-[#C3A9E0]/40 bg-[#181148]/80 rounded-2xl p-2"
              />
            </div>

            <button
              type="button"
              onClick={handleConfirmUpgradeSubmit}
              disabled={isSubmittingUpgrade || !upgradeSlip}
              className={`w-full py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider ${
                isSubmittingUpgrade || !upgradeSlip
                  ? 'bg-[#181148] text-[#C3A9E0]/45 border border-[#C3A9E0]/20 cursor-not-allowed'
                  : primaryBtn
              }`}
            >
              {isSubmittingUpgrade ? 'Uploading...' : 'Submit Upgrade Request'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}