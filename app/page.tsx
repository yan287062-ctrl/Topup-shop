'use client'; 

import { useState } from 'react';
import Navbar from '../components/Navbar';
import Link from 'next/link';

export default function Home() {
  const totalUsers = "500+"; 
  const totalProducts = "15+";
  const successOrders = "1,200+";
  const avgDeliveryTime = "5s";

  const [activeCategory, setActiveCategory] = useState('Favorit');

  // ==========================================
  // 🌟 ဂိမ်းစာရင်း (Games List အသစ်များ အားလုံးပါဝင်သည်) 🌟
  // ==========================================
  const games = [
    // --- 🎮 Topup Games ---
    { id: 'mobile-legends', name: 'Mobile Legend', sub: 'Myanmar (Global)', img: '/mlbb.png', category: 'Topup Games' },
    { id: 'mobile-legends-br', name: 'Mobile Legend', sub: 'Brazil', img: '/mlbb.png', category: 'Topup Games' },
    { id: 'mobile-legends-ph', name: 'Mobile Legend', sub: 'Philippines', img: '/mlbb.png', category: 'Topup Games' },
    { id: 'magic-chess', name: 'Magic Chess', sub: 'Myanmar (Global)', img: '/MCGG.png', category: 'Topup Games' },
    { id: 'pubg-uc', name: 'PUBG UC', sub: 'Global', img: '/pubg.png', category: 'Topup Games' },
    { id: 'uc-pack', name: 'UC pack', sub: 'Global', img: '/Pubgucpack.png', category: 'Topup Games' },
    { id: 'heartopia', name: 'Heartopia', sub: 'Game Topup', img: '/heartopia.png', category: 'Topup Games' },
    { id: 'aniimo', name: 'Aniimo', sub: 'Global', img: '/Aniimo.jpg', category: 'Topup Games' },
    
    // EAFC Mobile
    { id: 'eafc-id', name: 'EAFC Mobile', sub: 'ID Server', img: '/eafc.jpg', category: 'Topup Games' },
    { id: 'eafc-my', name: 'EAFC Mobile', sub: 'MY Server', img: '/eafc.jpg', category: 'Topup Games' },
    
    // Genshin Impact
    { id: 'genshin-auto', name: 'Genshin Impact', sub: 'Auto Via Login', img: '/genshin.jpg', category: 'Topup Games' },
    { id: 'genshin-global', name: 'Genshin Impact', sub: 'Global', img: '/genshin.jpg', category: 'Topup Games' },

    // --- 🎫 Gift Card & Voucher ---
    { id: 'telegram', name: 'Telegram Premium', sub: 'Social App', img: '/telegram.png', category: 'Gift Card & Voucher' },
    { id: 'smile-coin', name: 'Smile coin', sub: 'Game Currency', img: '/smile_coin.png', category: 'Gift Card & Voucher' },
    { id: 'spotify', name: 'Spotify', sub: 'Premium', img: '/Spotify.jpg', category: 'Gift Card & Voucher' },
    
    // Discord, AppStore, Netflix, CapCut
    { id: 'discord', name: 'Discord', sub: 'Global', img: '/discord.jpg', category: 'Gift Card & Voucher' },
    { id: 'appstore', name: 'App Store & iTunes', sub: 'US Region', img: '/appstore.jpg', category: 'Gift Card & Voucher' },
    { id: 'netflix-us', name: 'Netflix', sub: 'US Region', img: '/netflix-us.jpg', category: 'Gift Card & Voucher' },
    { id: 'capcut', name: 'CapCut', sub: 'Pro Subscription', img: '/capcut.jpg', category: 'Gift Card & Voucher' },
    
    // Roblox & Minecraft
    { id: 'roblox-id', name: 'Roblox', sub: 'ID Region', img: '/roblox.jpg', category: 'Gift Card & Voucher' },
    { id: 'roblox-global', name: 'Roblox', sub: 'Global', img: '/roblox-global.jpg', category: 'Gift Card & Voucher' },
    { id: 'robux-us', name: 'Roblox Robux', sub: 'US Region', img: '/roblox.jpg', category: 'Gift Card & Voucher' },
    { id: 'minecraft', name: 'Minecraft', sub: 'Minecoins', img: '/minecraft.jpg', category: 'Gift Card & Voucher' },

    // --- 🛡️ VPN ---
    { id: 'jump-jump-vpn', name: 'Jump Jump VPN', sub: 'VPN Subscription', img: '/JumpJump vpn.jpg', category: 'VPN' },
    { id: 'express-vpn', name: 'Express VPN', sub: 'VPN Subscription', img: '/Express Vpn.jpg', category: 'VPN' },
  ];

  const filteredGames = games.filter(game => {
    if (activeCategory === 'Favorit') return true; 
    return game.category === activeCategory;
  });

  // ==========================================
  // ✨ 3D Glassmorphism Reusable Style Tokens ✨
  // ==========================================
  const glassCard =
    'bg-white/[0.06] backdrop-blur-2xl border border-white/20 rounded-3xl shadow-[0_20px_45px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.35)]';
  const glassSubCard =
    'bg-white/[0.04] backdrop-blur-xl border border-white/15 rounded-2xl shadow-[0_12px_28px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.22)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-indigo-500/30 via-purple-500/20 to-amber-500/20 backdrop-blur-2xl border border-white/35 rounded-3xl shadow-[0_22px_50px_rgba(99,102,241,0.35),inset_0_1px_2px_rgba(255,255,255,0.5)]';

  return (
    <main className="min-h-screen pb-28 relative bg-[#06060c] text-white font-sans overflow-x-hidden selection:bg-indigo-500/40">
      
      {/* 🌟 3D Ambient Light Orbs (Behind Glass Layers) 🌟 */}
      <div className="fixed -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-indigo-600/30 blur-[140px] z-0 pointer-events-none"></div>
      <div className="fixed top-[15%] right-[-8%] w-[420px] h-[420px] rounded-full bg-purple-600/25 blur-[140px] z-0 pointer-events-none"></div>
      <div className="fixed top-[48%] left-[12%] w-[380px] h-[380px] rounded-full bg-cyan-500/15 blur-[130px] z-0 pointer-events-none"></div>
      <div className="fixed bottom-[-10%] right-[20%] w-[460px] h-[460px] rounded-full bg-amber-500/15 blur-[140px] z-0 pointer-events-none"></div>

      <div className="relative z-10">
        <Navbar />

        {/* ==================== Category Filter Bar (3D Glass) ==================== */}
        <div className="max-w-4xl mx-auto px-4 mb-6 mt-2">
          <div className={`flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide p-2.5 rounded-2xl ${glassCard}`}>
             <button 
               onClick={() => setActiveCategory('Favorit')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'Favorit'
                   ? 'bg-gradient-to-r from-indigo-500/60 via-purple-500/50 to-pink-500/50 text-white border border-white/40 shadow-[0_8px_20px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)]'
                   : 'text-white/65 hover:text-white hover:bg-white/[0.08] border border-transparent'
               }`}
             >
                <span>⭐</span> Favorit
             </button>
             
             <button 
               onClick={() => setActiveCategory('Topup Games')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'Topup Games'
                   ? 'bg-gradient-to-r from-indigo-500/60 via-purple-500/50 to-pink-500/50 text-white border border-white/40 shadow-[0_8px_20px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)]'
                   : 'text-white/65 hover:text-white hover:bg-white/[0.08] border border-transparent'
               }`}
             >
                <span>🎮</span> Topup Games
             </button>
             
             <button 
               onClick={() => setActiveCategory('Gift Card & Voucher')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'Gift Card & Voucher'
                   ? 'bg-gradient-to-r from-indigo-500/60 via-purple-500/50 to-pink-500/50 text-white border border-white/40 shadow-[0_8px_20px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)]'
                   : 'text-white/65 hover:text-white hover:bg-white/[0.08] border border-transparent'
               }`}
             >
                <span>🎫</span> Gift Card &amp; Voucher
             </button>
             
             <button 
               onClick={() => setActiveCategory('VPN')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'VPN'
                   ? 'bg-gradient-to-r from-indigo-500/60 via-purple-500/50 to-pink-500/50 text-white border border-white/40 shadow-[0_8px_20px_rgba(99,102,241,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)]'
                   : 'text-white/65 hover:text-white hover:bg-white/[0.08] border border-transparent'
               }`}
             >
                <span>🛡️</span> VPN
             </button>

             <button
               onClick={() => setActiveCategory('Favorit')}
               className="ml-auto flex items-center gap-1.5 text-indigo-300 text-xs font-extrabold whitespace-nowrap px-3 hover:text-white transition uppercase"
             >
                See More <span>→</span>
             </button>
          </div>
        </div>

        <div id="games" className="max-w-4xl mx-auto px-4 mb-4 scroll-mt-24">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)]">
            <span className="w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_10px_#818cf8]"></span>
            <h2 className="text-white/90 text-xs sm:text-sm font-black tracking-wide uppercase">
              ရရှိနိုင်သော ဂိမ်းနှင့် ဝန်ဆောင်မှုများ:
            </h2>
          </div>
        </div>

        {/* ==================== Games List (3D Glass Cards) ==================== */}
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          {filteredGames.map((game) => (
            <Link
              key={game.id}
              href={`/topup/${game.id}`}
              className={`overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-white/40 hover:bg-white/[0.1] hover:shadow-[0_24px_50px_rgba(99,102,241,0.28),inset_0_1px_1px_rgba(255,255,255,0.45)] flex flex-col group ${glassCard}`}
            >
              <div className="w-full h-32 sm:h-36 md:h-44 relative bg-white/[0.03] overflow-hidden">
                <img 
                  src={game.img} 
                  alt={game.name} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06060c]/80 via-transparent to-white/10" />
              </div>
              
              <div className="p-3 sm:p-4 flex flex-col justify-between flex-1">
                <div>
                  <h3 className="text-white font-bold text-xs sm:text-sm truncate group-hover:text-indigo-200 transition-colors">
                    {game.name}
                  </h3>
                  <p className="text-white/50 font-medium text-[9px] sm:text-[10px] truncate mt-0.5">{game.sub}</p>
                </div>
                
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
                   <span className="text-white/55 text-[9px] sm:text-[10px] font-semibold group-hover:text-indigo-300 transition-colors">
                     View details
                   </span>
                   <div className="w-6 h-6 rounded-full bg-white/[0.08] border border-white/20 flex items-center justify-center text-white/75 group-hover:bg-gradient-to-r group-hover:from-indigo-500 group-hover:to-purple-500 group-hover:border-white/40 group-hover:text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] transition-all">
                     <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path></svg>
                   </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* ==================== 1. How it Works (3D Glass) ==================== */}
        <div className="max-w-5xl mx-auto px-4 mt-20">
          <h2 className="text-2xl sm:text-3xl font-black text-white mb-2 uppercase tracking-tight">
            Fully Automated.{' '}
            <span className="bg-gradient-to-r from-indigo-300 via-purple-300 to-amber-200 bg-clip-text text-transparent italic">
              Instant Delivery.
            </span>
          </h2>
          <p className="text-white/60 text-xs sm:text-sm mb-8 font-medium max-w-2xl">
            Powered by our advanced auto-bot system. No waiting time, top up directly and get your diamonds in seconds.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`p-8 relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-white/40 ${glassIridescentCard}`}>
               <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">01</div>
               <h3 className="text-lg font-black text-white mb-3 relative z-10 uppercase tracking-wide">Select Your Game</h3>
               <p className="text-white/75 text-xs relative z-10 leading-relaxed">Choose Mobile Legends, PUBG, or any other supported game. Select the diamond package you need.</p>
            </div>
            
            <div className={`p-8 relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-white/35 ${glassCard}`}>
               <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">02</div>
               <h3 className="text-lg font-black text-white mb-3 relative z-10 uppercase tracking-wide">Enter Game ID</h3>
               <p className="text-white/70 text-xs relative z-10 leading-relaxed">Carefully input your User ID &amp; Zone ID. Our system will automatically verify your account before processing.</p>
            </div>

            <div className={`p-8 relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-white/35 ${glassCard}`}>
               <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">03</div>
               <h3 className="text-lg font-black text-white mb-3 relative z-10 uppercase tracking-wide">Auto Processing</h3>
               <p className="text-white/70 text-xs relative z-10 leading-relaxed">Once you confirm the payment from your wallet, our bot completes the order in less than 5 seconds.</p>
            </div>
          </div>
        </div>

        {/* ==================== 2. Statistics (3D Glass) ==================== */}
        <div className="max-w-5xl mx-auto px-4 mt-20 flex flex-col md:flex-row gap-10 items-center">
          <div className="w-full md:w-2/5">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4 leading-tight uppercase tracking-tight">
              Trust the <br/>
              <span className="bg-gradient-to-r from-indigo-300 via-purple-300 to-amber-200 bg-clip-text text-transparent italic">
                System.
              </span>
            </h2>
            <p className="text-white/60 text-sm font-medium leading-relaxed">
              We provide a secure, fast, and automated gaming top-up experience. Thousands of gamers trust Paing Gyi Shop for their daily needs.
            </p>
            <Link href="#games">
              <button className="mt-6 bg-gradient-to-r from-indigo-500/85 via-purple-500/85 to-pink-500/75 hover:from-indigo-500 hover:to-pink-500 text-white text-sm font-black py-3.5 px-8 rounded-full border border-white/35 shadow-[0_12px_30px_rgba(99,102,241,0.45),inset_0_1px_1px_rgba(255,255,255,0.5)] transition-all hover:-translate-y-1 uppercase tracking-wider">
                Top up now
              </button>
            </Link>
          </div>
          
          <div className={`w-full md:w-3/5 grid grid-cols-2 gap-4 p-4 ${glassCard}`}>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-2">Active Users</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{totalUsers}</h4>
             </div>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-purple-300 text-[10px] font-bold uppercase tracking-wider mb-2">Supported Products</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{totalProducts}</h4>
             </div>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-emerald-300 text-[10px] font-bold uppercase tracking-wider mb-2">Successful Orders</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{successOrders}</h4>
             </div>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-amber-300 text-[10px] font-bold uppercase tracking-wider mb-2">Avg. Delivery Time</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{avgDeliveryTime}</h4>
             </div>
          </div>
        </div>

        {/* ==================== 3. FAQ Section (3D Glass) ==================== */}
        <div className="max-w-3xl mx-auto px-4 mt-24">
          <h2 className="text-2xl sm:text-3xl font-black text-white text-center mb-10 uppercase tracking-tight">
            Things users{' '}
            <span className="bg-gradient-to-r from-indigo-300 via-purple-300 to-amber-200 bg-clip-text text-transparent italic">
              ask often.
            </span>
          </h2>
          <div className="space-y-4">
             <details className={`group overflow-hidden cursor-pointer transition-all hover:border-white/30 ${glassSubCard}`}>
                <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                   ငွေမဖြည့်ဘဲ တိုက်ရိုက်ဝယ်လို့ရနိုင်လား?
                   <span className="text-indigo-300 text-2xl group-open:rotate-45 transition-transform duration-300">+</span>
                </summary>
                <div className="px-6 pb-6 text-white/70 text-xs leading-relaxed border-t border-white/10 pt-4">
                   ရပါတယ်။ KPay, Wave Money တို့ဖြင့် ငွေလွှဲပြေစာ (Screenshot) တင်ပြီး တိုက်ရိုက် ဝယ်ယူနိုင်ပါတယ်။ အက်မင်မှ စစ်ဆေးပြီး မိနစ်ပိုင်းအတွင်း စိန်ရောက်ရှိပါမည်။
                </div>
             </details>
             
             <details className={`group overflow-hidden cursor-pointer transition-all hover:border-white/30 ${glassSubCard}`}>
                <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                   Wallet ငွေဖြည့်ချင်ရင် ဘယ်အချိန်ကနေ ဘယ်အချိန်အတွင်း ဖြည့်လို့ရလဲ
                   <span className="text-indigo-300 text-2xl group-open:rotate-45 transition-transform duration-300">+</span>
                </summary>
                <div className="px-6 pb-6 text-white/70 text-xs leading-relaxed border-t border-white/10 pt-4">
                   Website မှတဆင့် 24 နာရီ အချိန်မရွေး ငွေဖြည့်သွင်းနိုင်ပါတယ်။ Wallet ထဲတွင် ငွေရှိပါက Auto Bot မှ စိန်ကို ချက်ချင်း (Auto) လွှဲပေးသွားမည် ဖြစ်ပါသည်။
                </div>
             </details>

             <details className={`group overflow-hidden cursor-pointer transition-all hover:border-white/30 ${glassSubCard}`}>
                <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                   Owner ကိုဘယ်လိုဆက်သွယ်ရမလဲ
                   <span className="text-indigo-300 text-2xl group-open:rotate-45 transition-transform duration-300">+</span>
                </summary>
                <div className="px-6 pb-6 text-white/70 text-xs leading-relaxed border-t border-white/10 pt-4">
                   အခက်အခဲ တစ်စုံတစ်ရာ ရှိပါက Telegram Bot သို့မဟုတ် Page Messenger မှတဆင့် အချိန်မရွေး ဆက်သွယ် မေးမြန်းနိုင်ပါသည်။
                </div>
             </details>
          </div>
        </div>

        {/* ==================== 4. Footer (3D Glass) ==================== */}
        <footer className={`max-w-5xl mx-auto px-4 mt-24 pt-12 pb-28 md:pb-12 rounded-b-none ${glassCard}`}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12 px-6">
            <div className="col-span-1 md:col-span-1">
               <h3 className="text-xl font-black text-white mb-4 uppercase">
                 PAING GYI{' '}
                 <span className="bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">
                   SHOP
                 </span>
               </h3>
               <p className="text-white/60 font-medium text-xs leading-relaxed mb-4">
                 Fast, reliable, and automated gaming top-ups. Buy premium subscriptions and get instant delivery 24/7 with our Auto-bot.
               </p>
            </div>
            
            <div>
               <h4 className="text-white/85 text-xs font-black mb-5 uppercase tracking-widest">Navigation</h4>
               <ul className="space-y-3 text-white/60 font-semibold text-sm">
                 <li><Link href="/" className="hover:text-indigo-300 transition">Home</Link></li>
                 <li><Link href="/account" className="hover:text-indigo-300 transition">My Account</Link></li>
                 <li><Link href="/history" className="hover:text-indigo-300 transition">Track Order</Link></li>
               </ul>
            </div>
            
            <div>
               <h4 className="text-white/85 text-xs font-black mb-5 uppercase tracking-widest">Help</h4>
               <ul className="space-y-3 text-white/60 font-semibold text-sm">
                 <li><Link href="#" className="hover:text-indigo-300 transition">Telegram Support</Link></li>
                 <li><Link href="#" className="hover:text-indigo-300 transition">Facebook Page</Link></li>
                 <li><Link href="#" className="hover:text-indigo-300 transition">Terms &amp; Conditions</Link></li>
               </ul>
            </div>
            
            <div>
               <h4 className="text-white/85 text-xs font-black mb-5 uppercase tracking-widest">Payment Methods</h4>
               <div className="flex flex-wrap gap-2">
                  <span className="bg-white/[0.08] border border-white/20 text-xs text-white px-3 py-1.5 rounded-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)] font-bold tracking-wide">KBZ Pay</span>
                  <span className="bg-white/[0.08] border border-white/20 text-xs text-white px-3 py-1.5 rounded-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)] font-bold tracking-wide">Wave Pay</span>
                  <span className="bg-white/[0.08] border border-white/20 text-xs text-white px-3 py-1.5 rounded-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)] font-bold tracking-wide">Website Wallet</span>
               </div>
               <p className="text-white/55 font-semibold text-[10px] mt-4 flex items-center gap-1.5">
                 <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                 Encrypted secure transactions
               </p>
            </div>
          </div>
          
          <div className="text-center text-white/45 font-semibold text-[10px] pb-6 border-t border-white/10 pt-6">
             © 2026 Paing Gyi Game Store. All rights reserved.
          </div>
        </footer>

      </div>
    </main>
  );
}