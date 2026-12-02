'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';
import BottomNav from '../../../components/BottomNav';
import CelestialBackground from '../../../components/CelestialBackground';
import { useParams } from 'next/navigation';
import { supabase } from '../../../lib/supabase';

export default function TopupPage() {
  const params = useParams();
  const rawId = (params?.id as string) || '';
  const id = rawId.toLowerCase();

  const [userId, setUserId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [serverField, setServerField] = useState('Global');

  const [selectedPkg, setSelectedPkg] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState('');

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [isLoadingPrices, setIsLoadingPrices] = useState(false);
  const [orderCount, setOrderCount] = useState(0);

  // Smile Coin Auto-Code States
  const [issuedCodes, setIssuedCodes] = useState<string[]>([]);
  const [copiedCode, setCopiedCode] = useState(false);

  const [isCheckingId, setIsCheckingId] = useState(false);
  const [idCheckResult, setIdCheckResult] = useState<{ status: 'idle' | 'success' | 'error', name: string, region: string, flag: string }>({ status: 'idle', name: '', region: '', flag: '' });

  const checkTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) {
        setUserEmail(session.user.email);
      }
    };
    fetchUser();
  }, []);

  const adminAccounts: Record<string, { name: string, phone: string }> = {
    kpay: { name: 'Paing Gyi', phone: '09755008854' },
    wave: { name: 'Paing Gyi', phone: '09967241375' },
    ayapay: { name: 'Paing Gyi', phone: '09967241375' },
    uabpay: { name: 'Paing Gyi', phone: '09967241375' }
  };

  // ==========================================
  // 🌟 Packages Data (FazerCards ID များနှင့်) 🌟
  // ==========================================
  const mlbbGlobalPackages = [
    { id: 'mlbb_1', name: '55 Diamonds', price: 3461 }, { id: 'mlbb_2', name: '165 Diamonds', price: 10372 },
    { id: 'mlbb_3', name: '275 Diamonds', price: 16636 }, { id: 'mlbb_4', name: '565 Diamonds', price: 34160 },
    { id: 'mlbb_5', name: 'Weekly Pass', price: 6600 }, { id: 'mlbb_6', name: 'Weekly Pass x 2', price: 13200 },
    { id: 'mlbb_7', name: 'Weekly Pass x 3', price: 19800 }, { id: 'mlbb_8', name: 'Weekly Pass x 4', price: 26400 },
    { id: 'mlbb_9', name: 'Weekly Pass x 5', price: 33000 }, { id: 'mlbb_10', name: 'Twilight Pass', price: 35712 },
    { id: 'mlbb_11', name: 'Weekly Elite Bundle', price: 3461 }, { id: 'mlbb_12', name: 'Monthly Epic Bundle', price: 17434 },
    { id: 'mlbb_13', name: '86 Diamonds', price: 5457 }, { id: 'mlbb_14', name: '172 Diamonds', price: 10824 },
    { id: 'mlbb_15', name: '257 Diamonds', price: 15678 }, { id: 'mlbb_16', name: '343 Diamonds', price: 21134 },
    { id: 'mlbb_17', name: '429 Diamonds', price: 26502 }, { id: 'mlbb_18', name: '514 Diamonds', price: 31355 },
    { id: 'mlbb_19', name: '600 Diamonds', price: 36812 }, { id: 'mlbb_20', name: '705 Diamonds', price: 42588 },
    { id: 'mlbb_21', name: '792 Diamonds', price: 48045 }, { id: 'mlbb_22', name: '878 Diamonds', price: 53412 },
    { id: 'mlbb_23', name: '963 Diamonds', price: 58266 }, { id: 'mlbb_24', name: '1049 Diamonds', price: 63722 },
    { id: 'mlbb_25', name: '1135 Diamonds', price: 69090 }, { id: 'mlbb_26', name: '1220 Diamonds', price: 73943 },
    { id: 'mlbb_27', name: '1412 Diamonds', price: 85176 }, { id: 'mlbb_28', name: '1584 Diamonds', price: 96000 },
    { id: 'mlbb_29', name: '1669 Diamonds', price: 100854 }, { id: 'mlbb_30', name: '1755 Diamonds', price: 106310 },
    { id: 'mlbb_31', name: '1841 Diamonds', price: 111678 }, { id: 'mlbb_32', name: '2195 Diamonds', price: 128918 },
    { id: 'mlbb_33', name: '2538 Diamonds', price: 150052 }, { id: 'mlbb_34', name: '2901 Diamonds', price: 171506 },
    { id: 'mlbb_35', name: '3073 Diamonds', price: 182330 }, { id: 'mlbb_36', name: '3688 Diamonds', price: 215069 },
    { id: 'mlbb_37', name: '3945 Diamonds', price: 230747 }, { id: 'mlbb_38', name: '4031 Diamonds', price: 236204 },
    { id: 'mlbb_39', name: '4566 Diamonds', price: 268482 }, { id: 'mlbb_40', name: '5100 Diamonds', price: 300245 },
    { id: 'mlbb_41', name: '5532 Diamonds', price: 324734 }, { id: 'mlbb_42', name: '6055 Diamonds', price: 354812 },
    { id: 'mlbb_43', name: '6752 Diamonds', price: 398677 }, { id: 'mlbb_44', name: '7030 Diamonds', price: 415366 },
    { id: 'mlbb_45', name: '7727 Diamonds', price: 453651 }, { id: 'mlbb_46', name: '9288 Diamonds', price: 539360 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const mlbbBrazilPackages = [
    { id: '50_5_diamonds_first_top_up_bonus', name: '55 Diamonds', price: 3500 },
    { id: '78_8_diamonds', name: '86 Diamonds', price: 5500 },
    { id: 'weekly_pass', name: 'Weekly Pass', price: 6600 },
    { id: '156_16_diamonds', name: '172 Diamonds', price: 10800 },
    { id: '150_15_diamonds_first_top_up_bonus', name: '165 Diamonds (First Top-Up)', price: 10400 },
    { id: '234_23_diamonds', name: '257 Diamonds', price: 16100 },
    { id: '310_34_diamonds', name: '344 Diamonds', price: 21500 },
    { id: '250_25_diamonds_first_top_up_bonus', name: '275 Diamonds (First Top-Up)', price: 17000 },
    { id: '482_diamonds', name: '482 Diamonds', price: 30000 },
    { id: '465_51_diamonds', name: '516 Diamonds', price: 26300 },
    { id: '500_65_diamonds_first_top_up_bonus', name: '565 Diamonds (First Top-Up)', price: 34100 },
    { id: 'twilight_pass', name: 'Twilight Pass', price: 35700 },
    { id: '625_81_diamonds', name: '706 Diamonds', price: 43000 },
    { id: '1860_335_diamonds', name: '2195 Diamonds', price: 128900 },
    { id: '3099_589_diamonds', name: '3688 Diamonds', price: 215000 },
    { id: '4649_883_diamonds', name: '5532 Diamonds', price: 324700 },
    { id: '7740_1548_diamonds', name: '9288 Diamonds', price: 539300 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const mlbbPHPackages = [
    { id: '10_1_diamonds', name: '11 Diamonds', price: 900 },
    { id: '20_2_diamonds', name: '22 Diamonds', price: 1800 },
    { id: '51_5_diamonds', name: '56 Diamonds', price: 4300 },
    { id: '50_5_diamonds_first_top_up_bonus', name: '55 Diamonds (First Top-Up)', price: 4200 },
    { id: 'weekly_diamond_pass', name: 'Weekly Diamond Pass', price: 8800 },
    { id: '102_10_diamonds', name: '112 Diamonds', price: 8500 },
    { id: '153_15_diamonds', name: '168 Diamonds', price: 13500 },
    { id: '203_20_diamonds', name: '223 Diamonds', price: 17000 },
    { id: '150_15_diamonds_first_top_up_bonus', name: '165 Diamonds (First Top-Up)', price: 12500 },
    { id: '303_33_diamonds', name: '336 Diamonds', price: 25500 },
    { id: '250_25_diamonds_first_top_up_bonus', name: '275 Diamonds (First Top-Up)', price: 21500 },
    { id: 'twilight_pass', name: 'Twilight Pass', price: 43500 },
    { id: '504_66_diamonds', name: '570 Diamonds', price: 42000 },
    { id: '500_65_diamonds_first_top_up_bonus', name: '565 Diamonds (First Top-Up)', price: 43000 },
    { id: '1007_156_diamonds', name: '1163 Diamonds', price: 84000 },
    { id: '2015_383_diamonds', name: '2398 Diamonds', price: 169000 },
    { id: '5035_1007_diamonds', name: '6042 Diamonds', price: 420000 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const mcggPackages = [
    { id: '11_diamonds', name: '11 Diamonds', price: 900 },
    { id: '22_diamonds', name: '22 Diamonds', price: 1700 },
    { id: '56_diamonds', name: '56 Diamonds', price: 4200 },
    { id: 'first_recharge_100_50_50_bonus', name: 'First Recharge 100 (50+50)', price: 4400 },
    { id: '112_diamonds', name: '112 Diamonds', price: 8300 },
    { id: 'weekly_card', name: 'Weekly Card', price: 8800 },
    { id: 'first_recharge_300_150_150_bonus', name: 'First Recharge 300 (150+150)', price: 13000 },
    { id: '223_diamonds', name: '223 Diamonds', price: 16600 },
    { id: 'first_recharge_500_250_250_bonus', name: 'First Recharge 500 (250+250)', price: 21500 },
    { id: '336_diamonds', name: '336 Diamonds', price: 24900 },
    { id: '570_diamonds', name: '570 Diamonds', price: 41400 },
    { id: 'first_recharge_1000_500_500_bonus', name: 'First Recharge 1000 (500+500)', price: 43400 },
    { id: '1163_diamonds', name: '1163 Diamonds', price: 82900 },
    { id: '2398_diamonds', name: '2398 Diamonds', price: 165700 },
    { id: '6042_diamonds', name: '6042 Diamonds', price: 414100 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const pubgPackages = [
    { id: '60_uc', name: '60 UC', price: 4106 },
    { id: '325_uc', name: '325 UC', price: 20529 },
    { id: '660_uc', name: '660 UC', price: 41059 },
    { id: '1800_uc', name: '1800 UC', price: 100000 },
    { id: '3850_uc', name: '3850 UC', price: 200000 },
    { id: '8100_uc', name: '8100 UC', price: 400000 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const ucPackPackages = [
    { id: 'ucp_1', name: 'First Purchase Pack', price: 4100 }, { id: 'ucp_2', name: 'Prime (1 Month)', price: 4100 },
    { id: 'ucp_3', name: 'Weekly Deal Pack 1', price: 4200 }, { id: 'ucp_4', name: 'Upgradable Firearm Materials Pack', price: 12300 },
    { id: 'ucp_5', name: 'Prime (3 Months)', price: 12300 }, { id: 'ucp_6', name: 'Weekly Mythic Emblem Value Pack', price: 12400 },
    { id: 'ucp_7', name: 'Weekly Deal Pack 2', price: 12400 }, { id: 'ucp_8', name: 'Mythic Emblem Pack', price: 20400 },
    { id: 'ucp_9', name: 'Prime (6 Months)', price: 24400 }, { id: 'ucp_10', name: 'Elite Pass LV1-50', price: 24800 },
    { id: 'ucp_11', name: 'Prime Plus (1 Month)', price: 40700 }, { id: 'ucp_12', name: 'Prime (12 Months)', price: 48800 },
    { id: 'ucp_13', name: 'Elite Pass LV1-100', price: 49700 }, { id: 'ucp_14', name: 'Prime Plus (3 Months)', price: 122000 },
    { id: 'ucp_15', name: 'Elite Pass Plus LV1-100', price: 123100 }, { id: 'ucp_16', name: 'Prime Plus (6 Months)', price: 243900 },
    { id: 'ucp_17', name: 'Prime Plus (12 Months)', price: 487800 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const heartopiaPackages = [
    { id: '20_heart_diamond', name: '20 Heart Diamond', price: 2500 },
    { id: '60_heart_diamond', name: '60 Heart Diamond', price: 4800 },
    { id: 'gamg_formal_membership', name: 'GAMG Formal Membership', price: 15000 },
    { id: '320_heart_diamond', name: '320 Heart Diamond', price: 24500 },
    { id: 'festival_pack', name: 'Festival Pack', price: 24500 },
    { id: 'festival_pack_upgrade', name: 'Festival Pack Upgrade', price: 31000 },
    { id: '730_heart_diamond', name: '730 Heart Diamond', price: 55000 },
    { id: 'supreme_festival_pack', name: 'Supreme Festival Pack', price: 55000 },
    { id: '1370_heart_diamond', name: '1370 Heart Diamond', price: 100000 },
    { id: '2130_heart_diamond', name: '2130 Heart Diamond', price: 155000 },
    { id: '3550_heart_diamond', name: '3550 Heart Diamond', price: 250000 },
    { id: '7050_heart_diamond', name: '7050 Heart Diamond', price: 500000 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const eafcIdPackages = [
    { id: '40_fc_points', name: '40 FC Points', price: 1500 },
    { id: '100_fc_points', name: '100 FC Points', price: 3800 },
    { id: '520_fc_points', name: '520 FC Points', price: 18700 },
    { id: '1070_fc_points', name: '1070 FC Points', price: 37600 },
    { id: '2200_fc_points', name: '2200 FC Points', price: 77900 },
    { id: '5750_fc_points', name: '5750 FC Points', price: 189300 },
    { id: '12000_fc_points', name: '12000 FC Points', price: 378900 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const eafcMyPackages = [
    { id: '40_fc_points', name: '40 FC Points', price: 2100 },
    { id: '100_fc_points', name: '100 FC Points', price: 5200 },
    { id: '520_fc_points', name: '520 FC Points', price: 25400 },
    { id: '1070_fc_points', name: '1070 FC Points', price: 47800 },
    { id: '2200_fc_points', name: '2200 FC Points', price: 101100 },
    { id: '5750_fc_points', name: '5750 FC Points', price: 255700 },
    { id: '12000_fc_points', name: '12000 FC Points', price: 511600 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const genshinLoginPackages = [
    { id: '60', name: '60 Genesis Crystals', price: 3600 },
    { id: 'blessing_of_the_welkin_moon', name: 'Blessing of the Welkin Moon', price: 18400 },
    { id: '330', name: '300 + 30 Genesis Crystals', price: 18400 },
    { id: 'gnostic_hymn', name: 'Gnostic Hymn', price: 37000 },
    { id: '1090', name: '980 + 110 Genesis Crystals', price: 54800 },
    { id: 'gnostic_chorus', name: 'Gnostic Chorus', price: 73300 },
    { id: '2240', name: '1980 + 260 Genesis Crystals', price: 110400 },
    { id: '3880', name: '3280 + 600 Genesis Crystals', price: 185000 },
    { id: '8080', name: '6480 + 1600 Genesis Crystals', price: 363500 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const genshinGlobalPackages = [
    { id: '60_genesis_crystals', name: '60 Genesis Crystals', price: 4500 },
    { id: 'blessing_of_the_welkin_moon', name: 'Blessing of the Welkin Moon', price: 22600 },
    { id: '300_30_genesis_crystals', name: '300 + 30 Genesis Crystals', price: 22600 },
    { id: '980_110_genesis_crystals', name: '980 + 110 Genesis Crystals', price: 67800 },
    { id: '1980_260_genesis_crystals', name: '1980 + 260 Genesis Crystals', price: 135600 },
    { id: '3280_600_genesis_crystals', name: '3280 + 600 Genesis Crystals', price: 226000 },
    { id: '6480_1600_genesis_crystals', name: '6480 + 1600 Genesis Crystals', price: 452000 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const capcutPackages = [
    { id: '1_month_eu_standard', name: '1 Month (EU) Standard', price: 38500 },
    { id: '1_month_uk_standard', name: '1 Month (UK) Standard', price: 27500 },
    { id: '1_month_us_standard', name: '1 Month (US) Standard', price: 74200 },
    { id: '1_month_eu_pro', name: '1 Month (EU) Pro', price: 79700 },
    { id: '1_month_uk_pro', name: '1 Month (UK) Pro', price: 79700 },
    { id: '1_month_us_pro', name: '1 Month (US) Pro', price: 55000 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const discordPackages = [
    { id: 'discord_basic_1_month_subscription', name: 'Discord Basic: 1 Month', price: 20000 },
    { id: 'discord_nitro_1_month_subscription', name: 'Discord Nitro: 1 Month', price: 40000 },
    { id: 'discord_nitro_12_months_subscription', name: 'Discord Nitro: 12 Months', price: 400000 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const itunesUSPackages = [
    { id: '2_usd', name: '2 USD', price: 10000 },
    { id: '3_usd', name: '3 USD', price: 15000 },
    { id: '5_usd', name: '5 USD', price: 25000 },
    { id: '10_usd', name: '10 USD', price: 47000 },
    { id: '15_usd', name: '15 USD', price: 70000 },
    { id: '20_usd', name: '20 USD', price: 94000 },
    { id: '50_usd', name: '50 USD', price: 235000 },
    { id: '100_usd', name: '100 USD', price: 470000 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const netflixUSPackages = [
    { id: '15_usd', name: '15 USD', price: 63000 },
    { id: '20_usd', name: '20 USD', price: 84000 },
    { id: '25_usd', name: '25 USD', price: 107500 },
    { id: '30_usd', name: '30 USD', price: 126500 },
    { id: '50_usd', name: '50 USD', price: 211000 },
    { id: '100_usd', name: '100 USD', price: 437500 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const robloxGlobalPackages = [
    { id: '50_robux', name: '50 Robux', price: 4000 },
    { id: '100_robux', name: '100 Robux', price: 6500 },
    { id: '800_robux', name: '800 Robux', price: 40300 },
    { id: '1000_robux', name: '1000 Robux', price: 50000 },
    { id: '2000_robux', name: '2000 Robux', price: 99000 },
    { id: '4500_robux', name: '4500 Robux', price: 213800 },
    { id: '10000_robux', name: '10000 Robux', price: 438800 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const robloxIDPackages = [
    { id: '50000_idr', name: '50000 IDR', price: 11500 },
    { id: '100000_idr', name: '100000 IDR', price: 23000 },
    { id: '300000_idr', name: '300000 IDR', price: 75000 },
    { id: '500000_idr', name: '500000 IDR', price: 124000 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const robloxUSPackages = [
    { id: '50_robux', name: '50 Robux', price: 4000 },
    { id: '100_robux', name: '100 Robux', price: 7600 },
    { id: '555_robux', name: '555 Robux', price: 23000 },
    { id: '1000_robux', name: '1000 Robux', price: 40500 },
    { id: '2500_robux', name: '2500 Robux', price: 105500 },
    { id: '11000_robux', name: '11000 Robux', price: 420500 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const minecraftPackages = [
    { id: '330_minecoins', name: '330 Minecoins', price: 18600 },
    { id: '1720_minecoins', name: '1720 Minecoins', price: 36500 },
    { id: '3500_minecoins', name: '3500 Minecoins', price: 50800 },
    { id: '8800_minecoins', name: '8800 Minecoins', price: 200800 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const telegramPackages = [
    { id: 'tg_1', name: '50 Stars', price: 3552 }, { id: 'tg_2', name: '75 Stars', price: 5306 },
    { id: 'tg_3', name: '100 Stars', price: 7058 }, { id: 'tg_4', name: '150 Stars', price: 10587 },
    { id: 'tg_5', name: '250 Stars', price: 17645 }, { id: 'tg_6', name: '350 Stars', price: 24703 },
    { id: 'tg_7', name: '500 Stars', price: 35291 }, { id: 'tg_8', name: '750 Stars', price: 52936 },
    { id: 'tg_9', name: '1K Stars', price: 70582 }, { id: 'tg_10', name: '1.5K Stars', price: 105873 },
    { id: 'tg_11', name: '2.5K Stars', price: 176454 }, { id: 'tg_12', name: '5K Stars', price: 352908 },
    { id: 'tg_13', name: '10K Stars', price: 705816 }, { id: 'tg_14', name: '3 months premium', price: 56420 },
    { id: 'tg_15', name: '6 months premium', price: 75241 }, { id: 'tg_16', name: '12 months premium', price: 136412 }
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const smileCoinPackages = [
    { id: '30', jcProductId: '30', name: 'R$ 30 Smile Coin Code', bonus: 'Instant Auto Code', price: 24400 },
    { id: '100', jcProductId: '100', name: 'R$ 100 Smile Coin Code', bonus: 'Instant Auto Code', price: 81100 },
    { id: '500', jcProductId: '500', name: 'R$ 500 Smile Coin Code', bonus: 'Instant Auto Code', price: 405400 },
    { id: '1000', jcProductId: '1000', name: 'R$ 1000 Smile Coin Code', bonus: 'Instant Auto Code', price: 810800 },
    { id: '5000', jcProductId: '5000', name: 'R$ 5000 Smile Coin Code', bonus: 'Instant Auto Code', price: 4050000 }
  ];

  const aniimoPackages = [
    { id: 'an1', name: '60 Stars', price: 3900 },
    { id: 'an2', name: '300 Stars', price: 23000 },
    { id: 'an3', name: '980 Stars', price: 67100 },
    { id: 'an4', name: '1980 Stars', price: 134100 },
    { id: 'an5', name: '3280 Stars', price: 227400 },
    { id: 'an6', name: '6480 Stars', price: 439000 },
  ].map(pkg => ({ ...pkg, bonus: 'No bonus' }));

  const spotifyPackages = [
    { id: 'sp1', name: '1m - Individual', bonus: 'Individual Plan', price: 8500 },
    { id: 'sp2', name: '3m - Individual', bonus: 'Individual Plan', price: 33000 },
    { id: 'sp3', name: '6m - Individual', bonus: 'Individual Plan', price: 52000 },
    { id: 'sp4', name: '12m - Individual', bonus: 'Individual Plan', price: 78000 },
    { id: 'sp5', name: '2m - Family', bonus: 'Family plan', price: 12000 },
    { id: 'sp6', name: '3m - Family', bonus: 'Family plan', price: 16000 },
    { id: 'sp7', name: '6m - Family', bonus: 'Family plan', price: 29000 },
    { id: 'sp8', name: '1yr - Family', bonus: 'Family plan', price: 50000 },
  ];

  const jumpJumpPackages = [
    { id: 'jv1', name: '1 Month - 1 Device (Share)', bonus: 'Share', price: 10000 },
    { id: 'jv2', name: '1 Month - 1 Device (Own)', bonus: 'Own', price: 14500 },
    { id: 'jv3', name: '1 Month - 2 Device (Own)', bonus: 'Own', price: 19000 },
    { id: 'jv4', name: '6 Month - 2 Device (Own)', bonus: 'Own', price: 95000 },
    { id: 'jv5', name: '12 Month - 2 Device (Own)', bonus: 'Own', price: 123000 },
  ];

  const expressVpnPackages = [
    { id: 'ev1', name: '1 Month - 1 Device', bonus: '1 Device', price: 2000 },
    { id: 'ev2', name: '1 Month - 12 Device', bonus: '12 Device', price: 12000 },
  ];

  // ==========================================
  // 🌟 DB Category Mapping 🌟
  // ==========================================
  const gameConfigs: Record<string, any> = {
    'mobile-legends': { name: 'Mobile Legends', sub: 'Global Server', img: '/mlbb.png', packages: mlbbGlobalPackages, inputType: 'mlbb', dbCat: 'mobile_legends_global' },
    'mobile-legends-br': { name: 'Mobile Legends (BR)', sub: 'Brazil Server', img: '/mlbb.png', packages: mlbbBrazilPackages, inputType: 'mlbb', dbCat: 'mobile_legends_brazil' },
    'mobile-legends-ph': { name: 'Mobile Legends (PH)', sub: 'Philippines Server', img: '/mlbb.png', packages: mlbbPHPackages, inputType: 'mlbb', dbCat: 'mobile_legends_philippines' },
    'magic-chess': { name: 'Magic Chess Go Go', sub: 'Global Server', img: '/MCGG.png', packages: mcggPackages, inputType: 'mlbb', dbCat: 'magic_chess_gogo_global' },
    'mcgg': { name: 'Magic Chess Go Go', sub: 'Global Server', img: '/MCGG.png', packages: mcggPackages, inputType: 'mlbb', dbCat: 'magic_chess_gogo_global' },
    'pubg-uc': { name: 'PUBG UC', sub: 'Global', img: '/pubg.png', packages: pubgPackages, inputType: 'pubg', dbCat: 'pubg_mobile_manual' },
    'uc-pack': { name: 'UC Pack', sub: 'Global', img: '/Pubgucpack.png', packages: ucPackPackages, inputType: 'pubg', dbCat: 'ucPack' },
    'heartopia': { name: 'Heartopia', sub: 'Game Topup', img: '/heartopia.png', packages: heartopiaPackages, inputType: 'heartopia', dbCat: 'heartopia' },

    'eafc-id': { name: 'EAFC Mobile (ID)', sub: 'ID Server', img: '/eafc.jpg', packages: eafcIdPackages, inputType: 'eafc', dbCat: 'eafc_mobile_id' },
    'eafc-my': { name: 'EAFC Mobile (MY)', sub: 'MY Server', img: '/eafc.jpg', packages: eafcMyPackages, inputType: 'eafc', dbCat: 'eafc_mobile_my' },
    'genshin-auto': { name: 'Genshin Impact', sub: 'Auto Via Login', img: '/genshin.jpg', packages: genshinLoginPackages, inputType: 'genshin_login', dbCat: 'genshin_impact_login' },
    'genshin-global': { name: 'Genshin Impact (Global)', sub: 'Global', img: '/genshin.jpg', packages: genshinGlobalPackages, inputType: 'genshin_global', dbCat: 'genshin_impact_global' },
    'capcut': { name: 'CapCut', sub: 'Pro Subscription', img: '/capcut.jpg', packages: capcutPackages, inputType: 'capcut', dbCat: 'capcut' },

    'discord': { name: 'Discord', sub: 'Global', img: '/discord.jpg', packages: discordPackages, inputType: 'email', dbCat: 'discord_global' },
    'appstore': { name: 'App Store & iTunes', sub: 'US Region', img: '/appstore.jpg', packages: itunesUSPackages, inputType: 'email', dbCat: 'app_store_itunes_us' },
    'netflix-us': { name: 'Netflix', sub: 'US Region', img: '/netflix-us.jpg', packages: netflixUSPackages, inputType: 'email', dbCat: 'netflix_us' },
    'roblox-global': { name: 'Roblox (Global)', sub: 'Global', img: '/roblox-global.jpg', packages: robloxGlobalPackages, inputType: 'email', dbCat: 'roblox_global' },
    'roblox-id': { name: 'Roblox (ID)', sub: 'ID Region', img: '/roblox.jpg', packages: robloxIDPackages, inputType: 'email', dbCat: 'roblox_id' },
    'robux-us': { name: 'Roblox Robux (US)', sub: 'US Region', img: '/roblox.jpg', packages: robloxUSPackages, inputType: 'email', dbCat: 'roblox_robux_us' },
    'minecraft': { name: 'Minecraft', sub: 'Minecoins', img: '/minecraft.jpg', packages: minecraftPackages, inputType: 'email', dbCat: 'minecraft_minecoins' },

    'telegram': { name: 'Telegram Premium', sub: 'Social App', img: '/telegram.png', packages: telegramPackages, inputType: 'username', dbCat: 'telegram' },
    'smile-coin': { name: 'Smile coin', sub: 'Instant Voucher Code', img: '/smile_coin.png', packages: smileCoinPackages, inputType: 'username', dbCat: 'smileCoin' },
    'aniimo': { name: 'Aniimo', sub: 'Global', img: '/Aniimo.jpg', packages: aniimoPackages, inputType: 'pubg', dbCat: 'aniimo' },
    'spotify': { name: 'Spotify Premium', sub: 'Music Subscription', img: '/Spotify.jpg', packages: spotifyPackages, inputType: 'email', dbCat: 'spotify' },
    'jump-jump-vpn': { name: 'Jump Jump VPN', sub: 'VPN Subscription', img: '/JumpJump vpn.jpg', packages: jumpJumpPackages, inputType: 'email', dbCat: 'jumpjump' },
    'express-vpn': { name: 'Express VPN', sub: 'VPN Subscription', img: '/Express Vpn.jpg', packages: expressVpnPackages, inputType: 'email', dbCat: 'expressvpn' },
  };

  const game = gameConfigs[id] || Object.values(gameConfigs).find(g => id.includes(g.dbCat.toLowerCase()));
  const [displayPackages, setDisplayPackages] = useState<any[]>(game ? game.packages : []);

  useEffect(() => {
    if (!game) return;

    const fetchRealOrderCount = async () => {
      try {
        const { count, error } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('game_name', game.name);
        if (!error && count !== null) {
          setOrderCount(count);
        }
      } catch (err) {
        console.error(err);
      }
    };

    // 🌟 Smile Coin အတွက် JCPlay Live Price ဆွဲယူခြင်း 🌟
    if (id === 'smile-coin') {
      const fetchLiveSmileCoins = async () => {
        setIsLoadingPrices(true);
        try {
          const [priceRes, settingRes] = await Promise.all([
            fetch('/api/jcplay/prices?product=smileonecode').then((r) => r.json()),
            supabase.from('settings').select('*').limit(1),
          ]);

          const rateMmk = Number(settingRes.data?.[0]?.rate_mmk || 4500);
          const profitPct = Number(settingRes.data?.[0]?.profit_percent || 3);

          const rawList = priceRes?.listRes?.data?.product || [];
          if (rawList.length > 0) {
            const livePackages = rawList.map((item: any) => {
              const costUsd = Number(item.price || 0);
              const rawMmk = costUsd * rateMmk * (1 + profitPct / 100);
              const sellMmk = Math.ceil(rawMmk / 100) * 100;
              return {
                id: String(item.id),
                jcProductId: String(item.id),
                name: `${item.spu} Smile Coin Code`,
                bonus: 'Instant Auto Code',
                price: sellMmk,
              };
            });
            setDisplayPackages(livePackages);
          } else {
            setDisplayPackages(game.packages || []);
          }
        } catch {
          setDisplayPackages(game.packages || []);
        } finally {
          setIsLoadingPrices(false);
        }
      };

      fetchLiveSmileCoins();
      fetchRealOrderCount();
      return;
    }

    const fetchRealPrices = async () => {
      try {
        const { data, error } = await supabase.from('game_prices').select('*').eq('category', game.dbCat);
        if (error) throw error;
        if (data && data.length > 0) {
          setDisplayPackages(data.sort((a, b) => Number(a.price) - Number(b.price)));
        } else {
          setDisplayPackages(game.packages || []);
        }
      } catch (error) {
        setDisplayPackages(game.packages || []);
      } finally {
        setIsLoadingPrices(false);
      }
    };

    fetchRealPrices();
    fetchRealOrderCount();
  }, [game, id]);

  useEffect(() => {
    if (game?.inputType !== 'mlbb') return;
    setIdCheckResult({ status: 'idle', name: '', region: '', flag: '' });

    if (userId.trim() && zoneId.trim()) {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
      setIsCheckingId(true);
      checkTimeoutRef.current = setTimeout(async () => {
        try {
          const response = await fetch(`https://api.isan.eu.org/nickname/ml?id=${userId}&zone=${zoneId}`);
          if (!response.ok) throw new Error('API Error');
          const data = await response.json();
          if (!data.name || data.name === "User not found" || data.error) {
            setIdCheckResult({ status: 'error', name: '', region: '', flag: '' });
          } else {
            const flagMap: Record<string, string> = { "MM": "🇲🇲", "ID": "🇮🇩", "PH": "🇵🇭", "MY": "🇲🇾", "SG": "🇸🇬", "TH": "🇹🇭", "VN": "🇻🇳", "GLOBAL": "🌐" };
            const regionCode = data.region?.toUpperCase() || "GLOBAL";
            setIdCheckResult({ status: 'success', name: data.name, region: regionCode, flag: flagMap[regionCode] || "🌐" });
          }
        } catch (error) {
          setIdCheckResult({ status: 'error', name: '', region: '', flag: '' });
        } finally {
          setIsCheckingId(false);
        }
      }, 1000);
    } else {
      setIsCheckingId(false);
    }
    return () => { if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current); };
  }, [userId, zoneId, game?.inputType]);

  const paymentMethods = [
    { id: 'kpay', name: 'KBZ Pay', img: '/kpay.png' },
    { id: 'wave', name: 'Wave Pay', img: '/wave.png' },
    { id: 'ayapay', name: 'AYA Pay', img: '/ayapay.png' },
    { id: 'uabpay', name: 'UAB Pay', img: '/uabpay.png' },
    { id: 'wallet', name: 'Wallet', img: '/wallet.png' }
  ];

  // Smile Coin အတွက် Wallet သီးသန့် (Instant Auto Code ဖြစ်သောကြောင့်)
  const availablePaymentMethods =
    id === 'smile-coin'
      ? paymentMethods.filter((pm) => pm.id === 'wallet')
      : paymentMethods;

  // ==========================================
  // ✨ Celestial Dreams 3D Glassmorphism Tokens ✨
  // ==========================================
  const glassCard =
    'bg-[#413C8F]/40 backdrop-blur-2xl border border-[#C3A9E0]/30 rounded-3xl shadow-[0_20px_45px_rgba(14,10,48,0.65),inset_0_1px_1px_rgba(195,169,224,0.4)]';
  const glassSubCard =
    'bg-[#281E76]/50 backdrop-blur-xl border border-[#C3A9E0]/25 rounded-2xl shadow-[0_12px_28px_rgba(14,10,48,0.45),inset_0_1px_1px_rgba(195,169,224,0.25)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#C3A9E0]/30 via-[#413C8F]/50 to-[#4C9AB2]/35 backdrop-blur-2xl border border-[#C3A9E0]/45 rounded-3xl shadow-[0_22px_50px_rgba(40,30,118,0.55),inset_0_1px_2px_rgba(255,255,255,0.45)]';
  const glassInput =
    'w-full bg-[#191252]/65 border border-[#C3A9E0]/30 rounded-xl px-3 md:px-4 py-2.5 md:py-3 text-white placeholder-[#C3A9E0]/50 text-xs md:text-sm font-semibold focus:outline-none focus:border-[#4C9AB2] focus:bg-[#191252]/85 focus:ring-2 focus:ring-[#4C9AB2]/35 transition-all shadow-[inset_0_1px_1px_rgba(195,169,224,0.2)]';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white border border-[#C3A9E0]/55 shadow-[0_12px_30px_rgba(76,154,178,0.45),inset_0_1px_1px_rgba(255,255,255,0.5)]';

  if (!game) {
    return (
      <main className="min-h-screen bg-[#191252] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <CelestialBackground />
        <div className={`p-8 text-center max-w-sm w-full relative z-10 ${glassCard}`}>
          <h1 className="text-white text-2xl font-black mb-2">Game Not Found</h1>
          <p className="text-[#C3A9E0]/75 text-xs mb-6">Requested ID: {id}</p>
          <Link href="/" className={`inline-block w-full px-6 py-3 rounded-full font-black text-sm ${primaryGlassBtn}`}>
            Go Back Home
          </Link>
        </div>
      </main>
    );
  }

  // 🌟 Form Validation အပိုင်း 🌟
  const isFormValid = (() => {
    if (!selectedPkg || !paymentMethod) return false;
    if (id === 'smile-coin') return true;
    if (game.inputType === 'mlbb') return userId && zoneId && idCheckResult.status === 'success';
    if (game.inputType === 'pubg') return userId;
    if (game.inputType === 'heartopia') return userId && serverField;
    if (game.inputType === 'eafc') return userId;
    if (game.inputType === 'capcut') return userId;
    if (game.inputType === 'genshin_global') return userId && serverField;
    if (game.inputType === 'genshin_login') return email && password && userId;
    if (game.inputType === 'username' || game.inputType === 'email') return userId;
    return false;
  })();

  const getTargetAccountText = () => {
    if (id === 'smile-coin') return userId || userEmail || 'Instant Code Delivery';
    if (!userId && !email) return 'Not filled';
    if (game.inputType === 'mlbb') return idCheckResult.name ? `${idCheckResult.name} (${userId} | ${zoneId})` : zoneId ? `${userId} (${zoneId})` : userId;
    if (game.inputType === 'heartopia') return `UID: ${userId} (${serverField})`;
    if (game.inputType === 'genshin_login') return `UID: ${userId} (${email})`;
    if (game.inputType === 'genshin_global') return `UID: ${userId} (${serverField})`;
    if (game.inputType === 'eafc' || game.inputType === 'capcut' || game.inputType === 'email' || game.inputType === 'username') return userId;
    return userId;
  };

  const openPaymentModal = () => {
    if (!isFormValid) return;
    setShowPaymentModal(true);
  };

  const confirmOrder = async () => {
    setIsUploading(true);

    try {
      // 🌟 Smile Coin ဖြစ်ပါက Auto-Buy API ဖြင့် Code တန်းထုတ်ပေးခြင်း 🌟
      if (id === 'smile-coin') {
        if (paymentMethod !== 'wallet') {
          alert('Smile Coin Auto-Code ဝယ်ယူရန် Wallet ကို ရွေးချယ်ပေးပါ။');
          setIsUploading(false);
          return;
        }
        if (!userEmail) {
          alert('Wallet ဖြင့်ဝယ်ရန် အကောင့်ဝင် (Login) ထားရန် လိုအပ်ပါသည်။');
          setIsUploading(false);
          return;
        }

        const autoRes = await fetch('/api/jcplay/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userEmail,
            accountInfo: userId || userEmail,
            product: 'smileonecode',
            productid: selectedPkg.jcProductId || selectedPkg.id,
            itemName: selectedPkg.name,
            sellPriceMmk: selectedPkg.price,
            qty: 1,
          }),
        });

        const autoData = await autoRes.json();
        if (!autoRes.ok || !autoData.ok) {
          alert(autoData.error || 'Code ထုတ်ယူရာတွင် အမှားဖြစ်နေပါသည်');
          setIsUploading(false);
          return;
        }

        setIssuedCodes(autoData.codes || []);
        setShowPaymentModal(false);
        setOrderSuccess(true);
        setIsUploading(false);
        return;
      }

      let publicUrl = null;

      const BOT_TOKEN = "8916421457:AAHfALcMnORdMSoGc0gpEXEKzNqqLmPWvN0";
      const CHAT_ID = "1934339791";

      if (paymentMethod === 'wallet') {
        if (!userEmail) {
          alert("Wallet ဖြင့်ဝယ်ရန် အကောင့်ဝင် (Login) ထားရန် လိုအပ်ပါသည်။");
          setIsUploading(false);
          return;
        }

        const cleanEmail = userEmail.trim();

        const { data: walletList, error: walletError } = await supabase
          .from('users_wallet')
          .select('balance')
          .ilike('email', cleanEmail);

        if (walletError) {
          alert("Database Error: " + walletError.message);
          setIsUploading(false);
          return;
        }

        if (!walletList || walletList.length === 0) {
          alert("Wallet အကောင့် မတွေ့ပါ သို့မဟုတ် ငွေဖြည့်သွင်းထားခြင်း မရှိသေးပါ။");
          setIsUploading(false);
          return;
        }

        const walletData = walletList[0];

        if (Number(walletData.balance) < Number(selectedPkg.price)) {
          alert("သင့် Wallet တွင် ငွေလုံလောက်မှု မရှိပါ။ ကျေးဇူးပြု၍ ငွေအရင်ဖြည့်ပါ။");
          setIsUploading(false);
          return;
        }

        const newBalance = Number(walletData.balance) - Number(selectedPkg.price);
        const { error: updateError } = await supabase
          .from('users_wallet')
          .update({ balance: newBalance })
          .ilike('email', cleanEmail);

        if (updateError) {
          alert("ငွေဖြတ်ရာတွင် အမှားအယွင်းဖြစ်နေပါသည်: " + updateError.message);
          setIsUploading(false);
          return;
        }
      } else {
        if (!slipFile) {
          alert("ကျေးဇူးပြု၍ ငွေလွှဲပြေစာ (Screenshot) အရင်တင်ပေးပါ။");
          setIsUploading(false);
          return;
        }
        const fileExt = slipFile.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage.from('receipts').upload(fileName, slipFile);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('receipts').getPublicUrl(fileName);
        publicUrl = data.publicUrl;
      }

      const { data: insertData, error: insertError } = await supabase.from('orders').insert([{
        game_name: game.name,
        player_id: userId,
        zone_id: zoneId || null,
        item_name: selectedPkg.name,
        price: selectedPkg.price,
        payment_method: paymentMethod,
        slip_url: publicUrl,
        status: 'pending',
        user_email: userEmail || null,
      }]).select();

      if (insertError) throw insertError;

      const newOrderId = insertData && insertData[0] ? insertData[0].id : 'N/A';

      const targetAcc = getTargetAccountText();
      const tgCaption = `🚨 <b>အော်ဒါအသစ် ဝင်လာပါပြီ (Order #${newOrderId})</b>\n\n`
        + `🎮 <b>ဂိမ်း :</b> ${game.name}\n`
        + `👤 <b>အကောင့် :</b> <code>${targetAcc}</code>\n`
        + `📦 <b>ပစ္စည်း :</b> ${selectedPkg.name}\n`
        + `💰 <b>ဈေးနှုန်း :</b> ${selectedPkg.price.toLocaleString()} Ks\n`
        + `💳 <b>ပေးချေမှု :</b> ${paymentMethod === 'wallet' ? 'Wallet' : paymentMethod.toUpperCase()}\n`
        + `📧 <b>Email :</b> ${userEmail || 'Guest'}\n\n`
        + `⏳ <i>Admin မှ 'Done' နှိပ်ပါက Bot မှ Auto ဖြည့်ပေးပါမည်။</i>`;

      try {
        if (paymentMethod === 'wallet' || !slipFile) {
          await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: CHAT_ID, text: tgCaption, parse_mode: 'HTML' })
          });
        } else {
          const formData = new FormData();
          formData.append('chat_id', CHAT_ID);
          formData.append('photo', slipFile);
          formData.append('caption', tgCaption);
          formData.append('parse_mode', 'HTML');

          await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
            method: 'POST',
            body: formData
          });
        }
      } catch (tgError) {
        console.error("Telegram Notification Error:", tgError);
      }

      setShowPaymentModal(false);
      setOrderSuccess(true);
    } catch (error: any) {
      alert("Error processing order: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <main className="min-h-screen pb-28 relative bg-[#191252] text-white font-sans overflow-x-hidden selection:bg-[#C3A9E0]/40">
      
      {/* 🌟 Animated Shooting Stars, Twinkling Sky & Crescent Moon 🌟 */}
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-2">
          
          {/* ==================== CELESTIAL 3D GLASS HERO GAME BANNER ==================== */}
          <div className={`relative w-full p-6 md:p-8 overflow-hidden flex flex-col md:flex-row items-center md:items-start mb-8 mt-2 ${glassIridescentCard}`}>
            
            <div className="pointer-events-none absolute -top-10 -right-10 w-64 h-64 bg-[#C3A9E0]/25 rounded-full blur-[80px]"></div>

            <div className="absolute right-[-10px] md:right-8 top-1/2 -translate-y-1/2 w-32 h-32 md:w-[250px] md:h-[250px] opacity-20 md:opacity-70 pointer-events-none flex items-center justify-center transition-all">
              <img 
                src="/painggyi-logo-clear.png" 
                alt="Paing Gyi Logo" 
                className="w-full h-full object-contain drop-shadow-[0_12px_30px_rgba(14,10,48,0.65)]" 
              />
            </div>

            <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-6 w-full md:w-[70%]">
              
              <div className="w-20 h-20 md:w-28 md:h-28 flex-shrink-0 rounded-[1.25rem] overflow-hidden border border-[#C3A9E0]/45 bg-[#281E76]/70 shadow-[0_14px_30px_rgba(14,10,48,0.65),inset_0_1px_2px_rgba(255,255,255,0.45)]">
                <img src={game.img} alt={game.name} className="w-full h-full object-cover" />
              </div>

              <div className="text-center md:text-left flex flex-col justify-center pt-1">
                <h1 className="text-xl md:text-[28px] font-black tracking-tight leading-tight bg-gradient-to-r from-[#F5F0DC] via-white to-[#C3A9E0] bg-clip-text text-transparent">
                  {game.name}
                </h1>
                <p className="text-xs md:text-sm text-[#8ee3fc] font-semibold mt-1">{game.sub}</p>
                
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 md:gap-4 text-[10px] md:text-xs font-bold text-[#F5F0DC]/85 mt-3">
                  <span className="flex items-center gap-1 whitespace-nowrap"><span className="text-amber-300 text-sm">★</span> Verified Service</span>
                  <span className="text-[#C3A9E0]/35">•</span>
                  <span className="flex items-center gap-1 whitespace-nowrap">
                    <span className="text-[#8ee3fc] text-sm">👥</span> 
                    {orderCount > 0 ? `${orderCount} players` : 'Active players'}
                  </span>
                  <span className="text-[#C3A9E0]/35">•</span>
                  <span className="flex items-center gap-1 whitespace-nowrap"><span className="text-emerald-300 text-sm">⚡</span> Fast process</span>
                </div>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-4">
                  <span className="px-3 py-1.5 bg-[#281E76]/65 border border-[#C3A9E0]/35 text-white text-[9px] md:text-[10px] font-bold rounded-full backdrop-blur-xl flex items-center gap-1.5 whitespace-nowrap">
                    <svg className="w-3 h-3 text-[#8ee3fc]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    CS 24/7
                  </span>
                  <span className="px-3 py-1.5 bg-[#281E76]/65 border border-[#C3A9E0]/35 text-white text-[9px] md:text-[10px] font-bold rounded-full backdrop-blur-xl flex items-center gap-1.5 whitespace-nowrap">
                    <svg className="w-3 h-3 text-amber-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                    Instant Process
                  </span>
                  <span className="px-3 py-1.5 bg-[#281E76]/65 border border-[#C3A9E0]/35 text-white text-[9px] md:text-[10px] font-bold rounded-full backdrop-blur-xl flex items-center gap-1.5 whitespace-nowrap">
                    <svg className="w-3 h-3 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    100% Safe
                  </span>
                </div>
              </div>

            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6">
            <div className="lg:col-span-2 space-y-6 md:space-y-8">
              
              {/* ==================== STEP 01: CHOOSE NOMINAL AMOUNT ==================== */}
              <section>
                <div className="flex items-end gap-2.5 md:gap-3 mb-4">
                  <span className="text-3xl md:text-4xl italic font-black bg-gradient-to-b from-[#C3A9E0] to-[#413C8F]/30 bg-clip-text text-transparent select-none">01</span>
                  <div className="mb-0.5 md:mb-1">
                    <h2 className="text-base md:text-lg font-black text-white">Choose Nominal Amount</h2>
                    <p className="text-[#C3A9E0]/75 text-[9px] md:text-[11px]">Pick the {game.name} amount you want to top up</p>
                  </div>
                </div>

                {isLoadingPrices ? (
                  <div className={`text-center text-[#C3A9E0] py-10 font-medium animate-pulse text-sm ${glassSubCard}`}>
                    Loading packages...
                  </div>
                ) : displayPackages.length === 0 ? (
                  <div className={`text-center text-[#C3A9E0]/60 py-10 text-sm ${glassSubCard}`}>No items available yet.</div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 md:gap-3.5">
                    {displayPackages.map((pkg: any) => {
                      const isSelected = selectedPkg?.id === pkg.id;
                      return (
                        <button
                          key={pkg.id}
                          onClick={() => setSelectedPkg(pkg)}
                          className={`relative p-3 md:p-4 rounded-2xl text-left transition-all duration-200 overflow-hidden h-full flex flex-col justify-between ${
                            isSelected
                              ? 'bg-gradient-to-br from-[#4C9AB2]/65 via-[#413C8F]/80 to-[#C3A9E0]/55 backdrop-blur-2xl border-2 border-[#C3A9E0] shadow-[0_14px_30px_rgba(76,154,178,0.45),inset_0_1px_1px_rgba(255,255,255,0.55)] -translate-y-0.5'
                              : 'bg-[#281E76]/55 backdrop-blur-xl border border-[#C3A9E0]/25 hover:border-[#C3A9E0]/55 hover:bg-[#413C8F]/60 shadow-[0_10px_25px_rgba(14,10,48,0.45)]'
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute top-0 right-0 bg-gradient-to-bl from-[#4C9AB2] to-[#C3A9E0] rounded-bl-xl p-1.5 shadow-md border-b border-l border-white/40">
                              <svg className="h-2.5 w-2.5 md:h-3 md:w-3 text-[#191252]" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                            </div>
                          )}
                          <div>
                            <div className="text-xs md:text-sm mb-1 line-clamp-2 text-white font-bold">
                              {pkg.name}
                            </div>
                            <div className={`text-[9px] md:text-[10px] mb-2 md:mb-3 ${isSelected ? 'text-[#F5F0DC]/90' : 'text-[#C3A9E0]/60'}`}>
                              {pkg.bonus || 'No bonus'}
                            </div>
                          </div>
                          <div className={`text-xs md:text-sm font-black mt-auto pt-2 border-t ${isSelected ? 'text-[#F5F0DC] border-white/30' : 'text-[#8ee3fc] border-[#C3A9E0]/20'}`}>
                            {pkg.price.toLocaleString()} Ks
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* ==================== STEP 02: GAME ACCOUNT DATA ==================== */}
              <section>
                <div className="flex items-end gap-2.5 md:gap-3 mb-4">
                  <span className="text-3xl md:text-4xl italic font-black bg-gradient-to-b from-[#C3A9E0] to-[#413C8F]/30 bg-clip-text text-transparent select-none">02</span>
                  <div className="mb-0.5 md:mb-1">
                    <h2 className="text-base md:text-lg font-black text-white">Game Account Data</h2>
                    <p className="text-[#C3A9E0]/75 text-[9px] md:text-[11px]">Make sure your account details are correct</p>
                  </div>
                </div>
                
                <div className={`p-4 md:p-6 space-y-4 ${glassCard}`}>
                  
                  {/* 🌟 MLBB နှင့် MCGG အတွက် Form 🌟 */}
                  {game.inputType === 'mlbb' && (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                        <div className="w-full sm:w-1/2 relative">
                          <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">User ID <span className="text-[#8ee3fc]">*</span></label>
                          <input type="text" placeholder="Enter User ID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                        </div>
                        <div className="w-full sm:w-1/2 relative">
                          <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">Server (Zone) ID <span className="text-[#8ee3fc]">*</span></label>
                          <input type="text" placeholder="Enter Zone ID" className={glassInput} value={zoneId} onChange={(e) => setZoneId(e.target.value)} />
                        </div>
                      </div>

                      {isCheckingId && (
                        <div className="flex items-center justify-center gap-2 text-[#8ee3fc] text-xs font-bold py-2">
                           <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                           Checking Account...
                        </div>
                      )}

                      {!isCheckingId && idCheckResult.status !== 'idle' && (
                        <div className={`w-full p-4 rounded-2xl border backdrop-blur-xl ${idCheckResult.status === 'success' ? 'bg-emerald-500/15 border-emerald-400/45' : 'bg-rose-500/15 border-rose-400/45'}`}>
                          {idCheckResult.status === 'success' ? (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className="text-2xl">{idCheckResult.flag}</span>
                                <div className="flex flex-col">
                                  <span className="text-white font-black text-sm">{idCheckResult.name}</span>
                                  <span className="text-emerald-300 text-[10px] font-bold uppercase">{idCheckResult.region}</span>
                                </div>
                              </div>
                              <span className="bg-emerald-500/30 border border-emerald-300/45 text-emerald-200 text-[10px] font-black px-3 py-1 rounded-full flex items-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg> VALID
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-2xl">❌</span>
                                <span className="text-rose-200 font-bold text-sm">Account not found</span>
                              </div>
                              <span className="bg-rose-500/30 border border-rose-300/45 text-rose-200 text-[10px] font-black px-3 py-1 rounded-full flex items-center gap-1">
                                INVALID
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between items-center mt-3 pt-3 border-t border-[#C3A9E0]/20">
                             <div className="flex flex-col">
                               <span className="text-[#C3A9E0]/65 text-[9px] uppercase">User ID</span>
                               <span className="text-white text-xs font-bold">{userId || '-'}</span>
                             </div>
                             <div className="flex flex-col text-right">
                               <span className="text-[#C3A9E0]/65 text-[9px] uppercase">Server (Zone) ID</span>
                               <span className="text-white text-xs font-bold">{zoneId || '-'}</span>
                             </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 🌟 EAFC & PUBG Form 🌟 */}
                  {(game.inputType === 'pubg' || game.inputType === 'eafc') && (
                    <div>
                      <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">Player ID <span className="text-[#8ee3fc]">*</span></label>
                      <input type="text" placeholder="Enter Player ID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                    </div>
                  )}

                  {/* 🌟 CapCut Form 🌟 */}
                  {game.inputType === 'capcut' && (
                    <div>
                      <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">CapCut User ID <span className="text-[#8ee3fc]">*</span></label>
                      <input type="text" placeholder="Enter User ID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                    </div>
                  )}

                  {/* 🌟 Genshin Global Form 🌟 */}
                  {game.inputType === 'genshin_global' && (
                    <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                      <div className="w-full sm:w-1/2 relative">
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">Genshin UID <span className="text-[#8ee3fc]">*</span></label>
                        <input type="text" placeholder="Enter Genshin UID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                      </div>
                      <div className="w-full sm:w-1/2 relative">
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">Server <span className="text-[#8ee3fc]">*</span></label>
                        <select className={glassInput} value={serverField} onChange={(e) => setServerField(e.target.value)}>
                          <option value="america" className="bg-[#191252] text-white">America</option>
                          <option value="asia" className="bg-[#191252] text-white">Asia</option>
                          <option value="europe" className="bg-[#191252] text-white">Europe</option>
                          <option value="tw_hk_mo" className="bg-[#191252] text-white">TW, HK, MO</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* 🌟 Genshin Login Form 🌟 */}
                  {game.inputType === 'genshin_login' && (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                        <div className="w-full sm:w-1/2 relative">
                          <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">HoYoverse Email <span className="text-[#8ee3fc]">*</span></label>
                          <input type="email" placeholder="Email Address" className={glassInput} value={email} onChange={(e) => setEmail(e.target.value)} />
                        </div>
                        <div className="w-full sm:w-1/2 relative">
                          <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">Password <span className="text-[#8ee3fc]">*</span></label>
                          <input type="password" placeholder="Password" className={glassInput} value={password} onChange={(e) => setPassword(e.target.value)} />
                        </div>
                      </div>
                      <div>
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">Genshin UID <span className="text-[#8ee3fc]">*</span></label>
                        <input type="text" placeholder="Enter Genshin UID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                      </div>
                      <p className="text-[#F5F0DC] text-[10px] italic">* HoYoverse (Email/Password) ဖြင့်သာ Login ဝင်၍ရပါမည်။</p>
                    </div>
                  )}

                  {/* 🌟 Gift Cards & Smile Coin Form 🌟 */}
                  {(game.inputType === 'username' || game.inputType === 'email') && (
                    <div>
                      <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">
                        {id === 'smile-coin'
                          ? 'Note / Smile Account (Optional)'
                          : ['Discord', 'App Store & iTunes', 'Netflix', 'Roblox', 'Minecraft'].some(n => game.name.includes(n))
                            ? 'Email Address'
                            : 'Account Info'}{' '}
                        {id !== 'smile-coin' && <span className="text-[#8ee3fc]">*</span>}
                      </label>
                      <input
                        type="text"
                        placeholder={
                          id === 'smile-coin'
                            ? 'ဝယ်ယူပြီးသည်နှင့် Voucher Code တန်းပေါ်လာပါမည် (Optional)'
                            : ['Discord', 'App Store & iTunes', 'Netflix', 'Roblox', 'Minecraft'].some(n => game.name.includes(n))
                              ? 'Enter your email to receive code'
                              : 'Enter username or email'
                        }
                        className={glassInput}
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                      />
                      {id === 'smile-coin' ? (
                        <p className="text-[#8ee3fc] text-[10px] italic mt-2">
                          ⚡ Wallet ဖြင့် Confirm နှိပ်လိုက်သည်နှင့် Smile Coin Voucher Code ကို စက္ကန့်ပိုင်းအတွင်း အလိုအလျောက် ထုတ်ပေးပါမည်။
                        </p>
                      ) : (
                        ['Discord', 'App Store & iTunes', 'Netflix', 'Roblox', 'Minecraft'].some(n => game.name.includes(n)) && (
                          <p className="text-[#F5F0DC] text-[10px] italic mt-2">* Redeem Code (ကုဒ်) ကို ထည့်သွင်းထားသော Email သို့ ပို့ပေးပါမည်။</p>
                        )
                      )}
                    </div>
                  )}

                  {/* 🌟 Heartopia Form 🌟 */}
                  {game.inputType === 'heartopia' && (
                    <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                      <div className="w-full sm:w-1/2 relative">
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">User ID <span className="text-[#8ee3fc]">*</span></label>
                        <input type="text" placeholder="Enter User ID" className={glassInput} value={userId} onChange={(e) => setUserId(e.target.value)} />
                      </div>
                      <div className="w-full sm:w-1/2 relative">
                        <label className="text-[9px] md:text-[10px] font-bold text-[#C3A9E0] mb-1.5 md:mb-2 block uppercase tracking-wider">Server <span className="text-[#8ee3fc]">*</span></label>
                        <select className={glassInput} value={serverField} onChange={(e) => setServerField(e.target.value)}>
                          <option value="America" className="bg-[#191252] text-white">America</option>
                          <option value="Asia" className="bg-[#191252] text-white">Asia</option>
                          <option value="Global" className="bg-[#191252] text-white">Global</option>
                          <option value="SEA" className="bg-[#191252] text-white">SEA</option>
                          <option value="TW,HK,MO" className="bg-[#191252] text-white">TW,HK,MO</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* ==================== STEP 03: CHOOSE PAYMENT METHOD ==================== */}
              <section>
                <div className="flex items-end gap-2.5 md:gap-3 mb-4">
                  <span className="text-3xl md:text-4xl italic font-black bg-gradient-to-b from-[#C3A9E0] to-[#413C8F]/30 bg-clip-text text-transparent select-none">03</span>
                  <div className="mb-0.5 md:mb-1">
                    <h2 className="text-base md:text-lg font-black text-white">Choose Payment Method</h2>
                    <p className="text-[#C3A9E0]/75 text-[9px] md:text-[11px]">
                      {id === 'smile-coin' ? 'Instant Auto-Code delivery via Website Wallet' : 'Various payment methods available'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 md:gap-3">
                  {availablePaymentMethods.map((pm) => {
                    const isSelected = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`relative p-3 md:p-3.5 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all duration-200 ${
                          isSelected
                            ? 'bg-gradient-to-br from-[#4C9AB2]/65 via-[#413C8F]/80 to-[#C3A9E0]/55 backdrop-blur-2xl border-2 border-[#C3A9E0] shadow-[0_12px_28px_rgba(76,154,178,0.45),inset_0_1px_1px_rgba(255,255,255,0.55)] -translate-y-0.5'
                            : 'bg-[#281E76]/55 backdrop-blur-xl border border-[#C3A9E0]/25 hover:border-[#C3A9E0]/55 hover:bg-[#413C8F]/60 shadow-[0_10px_25px_rgba(14,10,48,0.45)]'
                        }`}
                      >
                        <div className="w-9 h-9 md:w-11 md:h-11 rounded-xl bg-white/95 border border-white flex items-center justify-center p-1 overflow-hidden shadow-md mb-0.5">
                          <img
                            src={pm.img}
                            alt={pm.name}
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.parentElement!.innerHTML = `<span class="text-[#281E76] font-black text-xs">${pm.name.charAt(0)}</span>`;
                            }}
                          />
                        </div>
                        <span className={`text-[10px] md:text-xs font-bold text-center ${isSelected ? 'text-white' : 'text-[#C3A9E0]'}`}>
                          {pm.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* ==================== RIGHT COLUMN: CELESTIAL 3D GLASS ORDER SUMMARY ==================== */}
            <div className="lg:col-span-1">
              <div className={`sticky top-24 p-5 md:p-6 ${glassIridescentCard}`}>
                <h3 className="text-[#C3A9E0] text-[10px] md:text-xs font-black uppercase tracking-widest mb-4 border-b border-[#C3A9E0]/25 pb-3">
                  Order Summary
                </h3>
                
                <div className="flex items-center gap-3 mb-5">
                  <img src={game.img} alt={game.name} className="w-11 h-11 md:w-12 md:h-12 rounded-xl object-cover border border-[#C3A9E0]/45 shadow-md" />
                  <div>
                    <h4 className="text-white font-black text-xs md:text-sm">{game.name}</h4>
                    <p className="text-[#8ee3fc] text-[10px] md:text-xs font-bold mt-0.5">{selectedPkg ? selectedPkg.name : 'No amount selected'}</p>
                  </div>
                </div>

                <div className="space-y-3.5 mb-5">
                  <div className="bg-[#191252]/55 p-3 rounded-xl border border-[#C3A9E0]/25">
                    <p className="text-[#C3A9E0]/65 text-[9px] md:text-[10px] uppercase tracking-wider mb-0.5">Target Account</p>
                    <p className="text-white text-[11px] md:text-xs font-semibold italic break-words">{getTargetAccountText()}</p>
                  </div>
                  <div className="bg-[#191252]/55 p-3 rounded-xl border border-[#C3A9E0]/25">
                    <p className="text-[#C3A9E0]/65 text-[9px] md:text-[10px] uppercase tracking-wider mb-0.5">Payment Method</p>
                    <p className="text-white text-[11px] md:text-xs font-semibold italic">
                      {paymentMethod ? paymentMethods.find(p => p.id === paymentMethod)?.name : 'Not selected'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#C3A9E0]/25 pt-4 mb-3">
                  <div className="flex justify-between text-[11px] md:text-xs">
                    <span className="text-[#C3A9E0]/80">Subtotal</span>
                    <span className="text-white font-bold">{selectedPkg ? selectedPkg.price.toLocaleString() : 0} Ks</span>
                  </div>
                </div>

                <div className="flex justify-between items-center border-t border-[#C3A9E0]/25 pt-4 mb-6">
                  <span className="text-white font-bold text-xs md:text-sm">Total Payment</span>
                  <span className="text-[#F5F0DC] font-black text-lg md:text-xl drop-shadow-[0_0_12px_rgba(245,240,220,0.35)]">
                    {selectedPkg ? selectedPkg.price.toLocaleString() : 0} Ks
                  </span>
                </div>
                
                <button
                  onClick={openPaymentModal}
                  disabled={!isFormValid}
                  className={`w-full py-3.5 rounded-2xl font-black text-xs md:text-sm uppercase tracking-wider transition-all duration-300 ${
                    isFormValid
                      ? `${primaryGlassBtn} hover:-translate-y-0.5`
                      : 'bg-[#191252]/55 border border-[#C3A9E0]/20 text-[#C3A9E0]/45 cursor-not-allowed'
                  }`}
                >
                  {!isFormValid ? 'Complete data first' : 'Buy Now'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="relative z-50">
        <BottomNav />
      </div>

      {/* ==================== CELESTIAL 3D GLASS PAYMENT MODAL ==================== */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#191252]/80 px-4 backdrop-blur-xl">
          <div className="bg-gradient-to-br from-[#281E76]/95 via-[#413C8F]/90 to-[#191252]/95 backdrop-blur-2xl p-5 md:p-7 rounded-3xl border border-[#C3A9E0]/45 w-full max-w-md shadow-[0_25px_60px_rgba(14,10,48,0.85),inset_0_1px_2px_rgba(255,255,255,0.4)] relative text-white overflow-hidden">

            <button
              onClick={() => setShowPaymentModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#191252]/70 border border-[#C3A9E0]/35 text-[#C3A9E0] hover:text-white flex items-center justify-center text-sm transition-all"
            >
              ✕
            </button>
            
            <h3 className="text-lg md:text-xl font-black bg-gradient-to-r from-[#F5F0DC] to-[#C3A9E0] bg-clip-text text-transparent mb-1.5">
              ငွေပေးချေရန်
            </h3>
            
            {paymentMethod === 'wallet' ? (
              <p className="text-[#C3A9E0]/80 text-[11px] md:text-xs mb-5">သင့် Wallet ဖြင့် အလိုအလျောက် ပေးချေပါမည်။</p>
            ) : (
              <p className="text-[#C3A9E0]/80 text-[11px] md:text-xs mb-5">အောက်ပါအကောင့်သို့ ငွေလွှဲပြီး ပြေစာ (Screenshot) တင်ပေးပါ။</p>
            )}

            {paymentMethod !== 'wallet' && (
              <div className="bg-gradient-to-br from-[#4C9AB2]/25 via-[#281E76]/70 to-[#C3A9E0]/25 p-4 md:p-5 rounded-2xl border border-[#C3A9E0]/35 mb-5 relative z-10">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[#C3A9E0]/75 text-[10px] md:text-xs uppercase font-bold tracking-wider">Pay To:</span>
                  <span className="text-[#191252] font-black text-xs uppercase bg-gradient-to-r from-[#4C9AB2] to-[#C3A9E0] px-3 py-1 rounded-full">
                    {paymentMethod}
                  </span>
                </div>
                <div className="text-white text-xl md:text-2xl font-black tracking-widest mt-2 select-all">
                  {adminAccounts[paymentMethod]?.phone}
                </div>
                <div className="text-[#C3A9E0] text-xs md:text-sm mt-1">အမည်: {adminAccounts[paymentMethod]?.name}</div>
                
                <div className="flex justify-between items-end mt-4 pt-3.5 border-t border-[#C3A9E0]/25">
                  <span className="text-[#C3A9E0]/80 text-[10px] md:text-xs">ကျသင့်ငွေ</span>
                  <span className="text-[#F5F0DC] font-black text-lg md:text-xl">{selectedPkg?.price.toLocaleString()} Ks</span>
                </div>
              </div>
            )}

            {paymentMethod === 'wallet' ? (
              <div className="mb-6 relative z-10">
                <label className="block text-[#C3A9E0] text-[10px] md:text-xs font-bold mb-2 uppercase tracking-wider">Your Account Email</label>
                <div className="w-full bg-[#191252]/70 border border-[#C3A9E0]/30 rounded-xl px-4 py-3 text-white text-xs md:text-sm font-bold opacity-85 cursor-not-allowed overflow-hidden text-ellipsis">
                  {userEmail || 'Please Login First'}
                </div>
                <div className="flex justify-between items-end mt-4 pt-4 border-t border-[#C3A9E0]/25">
                  <span className="text-[#C3A9E0]/80 text-[10px] md:text-xs">ဖြတ်တောက်မည့်ငွေ</span>
                  <span className="text-[#F5F0DC] font-black text-lg md:text-xl">{selectedPkg?.price.toLocaleString()} Ks</span>
                </div>
              </div>
            ) : (
              <div className="mb-6 relative z-10">
                <label className="block text-[#C3A9E0] text-[10px] md:text-xs font-bold mb-2.5 uppercase tracking-wider">
                  ငွေလွှဲပြေစာ (Screenshot) ရွေးရန် <span className="text-[#8ee3fc]">*</span>
                </label>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={(e) => setSlipFile(e.target.files?.[0] || null)} 
                  className="w-full text-[11px] md:text-xs text-[#C3A9E0] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border file:border-[#C3A9E0]/50 file:text-[11px] file:font-black file:bg-gradient-to-r file:from-[#4C9AB2] file:to-[#C3A9E0] file:text-[#191252] hover:file:opacity-90 cursor-pointer border border-dashed border-[#C3A9E0]/40 bg-[#191252]/55 rounded-2xl p-2 transition-all" 
                />
              </div>
            )}

            <button 
              onClick={confirmOrder} 
              disabled={isUploading || (paymentMethod !== 'wallet' && !slipFile)} 
              className={`w-full py-3.5 md:py-4 rounded-2xl font-black text-xs md:text-sm uppercase tracking-wider transition-all relative z-10 ${
                (!slipFile && paymentMethod !== 'wallet') || isUploading 
                  ? 'bg-[#191252]/65 border border-[#C3A9E0]/20 text-[#C3A9E0]/45 cursor-not-allowed' 
                  : primaryGlassBtn
              }`}
            >
              {isUploading ? 'Processing...' : (paymentMethod === 'wallet' ? 'Confirm Wallet Payment' : 'Confirm Order & Upload')}
            </button>
          </div>
        </div>
      )}

      {/* ==================== CELESTIAL 3D GLASS ORDER SUCCESS MODAL ==================== */}
      {orderSuccess && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#191252]/80 px-4 backdrop-blur-xl transition-opacity duration-300">
          <div className="bg-gradient-to-br from-[#281E76]/95 via-[#413C8F]/90 to-[#191252]/95 backdrop-blur-2xl p-6 md:p-8 rounded-3xl text-center max-w-sm w-full border border-[#C3A9E0]/45 shadow-[0_25px_60px_rgba(14,10,48,0.85)] relative overflow-hidden">
            <div className="w-14 h-14 md:w-16 md:h-16 bg-emerald-500/25 border border-emerald-300/50 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-[0_0_25px_rgba(52,211,153,0.4)] relative z-10">
              <svg className="w-7 h-7 md:w-8 md:h-8 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
            </div>
            <h2 className="font-black text-lg md:text-xl mb-1.5 text-white relative z-10">Order Successful!</h2>

            {issuedCodes.length > 0 ? (
              <div className="my-4 bg-[#191252]/80 border border-[#4C9AB2]/50 rounded-2xl p-4 text-left relative z-10">
                <p className="text-[#8ee3fc] text-[10px] font-black uppercase tracking-wider mb-2">
                  🎟️ Your Smile Coin Voucher Code:
                </p>
                {issuedCodes.map((c, idx) => (
                  <div key={idx} className="bg-[#281E76]/80 border border-[#C3A9E0]/35 rounded-xl px-3 py-2.5 font-mono text-xs md:text-sm font-black text-[#F5F0DC] break-all select-all mb-2">
                    {c}
                  </div>
                ))}
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(issuedCodes.join('\n'));
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 2000);
                  }}
                  className="w-full mt-1 py-2 rounded-xl bg-emerald-500/30 border border-emerald-300/50 text-emerald-200 text-xs font-black"
                >
                  {copiedCode ? 'Copied Code ✓' : 'Copy Voucher Code'}
                </button>
              </div>
            ) : (
              <p className="text-[#C3A9E0]/80 text-xs mb-6 relative z-10">Admin will process your order shortly.</p>
            )}

            <button 
              onClick={() => window.location.href = '/'} 
              className={`relative z-10 inline-block font-black py-3 px-8 rounded-2xl w-full transition-all text-xs md:text-sm ${primaryGlassBtn}`}
            >
              Return Home
            </button>
          </div>
        </div>
      )}

    </main>
  );
}