'use client';

import { useState } from 'react';
import Navbar from '../components/Navbar';
import CelestialBackground from '../components/CelestialBackground';
import Link from 'next/link';

export default function Home() {
  const totalUsers = "500+";
  const totalProducts = "15+";
  const successOrders = "1,200+";
  const avgDeliveryTime = "5s";

  const [activeCategory, setActiveCategory] = useState('Favorit');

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

  // ✨ Celestial Dreams 3D Glassmorphism Tokens ✨
  const glassCard =
    'bg-[#413C8F]/40 backdrop-blur-2xl border border-[#C3A9E0]/30 rounded-3xl shadow-[0_20px_45px_rgba(14,10,48,0.65),inset_0_1px_1px_rgba(195,169,224,0.4)]';
  const glassSubCard =
    'bg-[#281E76]/50 backdrop-blur-xl border border-[#C3A9E0]/25 rounded-2xl shadow-[0_12px_28px_rgba(14,10,48,0.45),inset_0_1px_1px_rgba(195,169,224,0.25)]';
  const glassIridescentCard =
    'bg-gradient-to-br from-[#C3A9E0]/30 via-[#413C8F]/50 to-[#4C9AB2]/35 backdrop-blur-2xl border border-[#C3A9E0]/45 rounded-3xl shadow-[0_22px_50px_rgba(40,30,118,0.55),inset_0_1px_2px_rgba(255,255,255,0.45)]';
  const activeTabBtn =
    'bg-gradient-to-r from-[#4C9AB2]/80 via-[#413C8F]/85 to-[#C3A9E0]/70 text-white border border-[#C3A9E0]/60 shadow-[0_8px_20px_rgba(76,154,178,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)]';
  const inactiveTabBtn =
    'text-[#C3A9E0]/80 hover:text-white hover:bg-[#C3A9E0]/15 border border-transparent';

  return (
    <main className="min-h-screen pb-28 relative bg-[#191252] text-white font-sans overflow-x-hidden selection:bg-[#C3A9E0]/40">
      
      {/* 🌟 Animated Shooting Stars, Twinkling Sky & Crescent Moon 🌟 */}
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        {/* ==================== Category Filter Bar ==================== */}
        <div className="max-w-4xl mx-auto px-4 mb-6 mt-2">
          <div className={`flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide p-2.5 rounded-2xl ${glassCard}`}>
             <button 
               onClick={() => setActiveCategory('Favorit')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'Favorit' ? activeTabBtn : inactiveTabBtn
               }`}
             >
                <span>⭐</span> Favorit
             </button>
             
             <button 
               onClick={() => setActiveCategory('Topup Games')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'Topup Games' ? activeTabBtn : inactiveTabBtn
               }`}
             >
                <span>🎮</span> Topup Games
             </button>
             
             <button 
               onClick={() => setActiveCategory('Gift Card & Voucher')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'Gift Card & Voucher' ? activeTabBtn : inactiveTabBtn
               }`}
             >
                <span>🎫</span> Gift Card &amp; Voucher
             </button>
             
             <button 
               onClick={() => setActiveCategory('VPN')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'VPN' ? activeTabBtn : inactiveTabBtn
               }`}
             >
                <span>🛡️</span> VPN
             </button>

             <button
               onClick={() => setActiveCategory('Favorit')}
               className="ml-auto flex items-center gap-1.5 text-[#8ee3fc] text-xs font-extrabold whitespace-nowrap px-3 hover:text-white transition uppercase"
             >
                See More <span>→</span>
             </button>
          </div>
        </div>

        <div id="games" className="max-w-4xl mx-auto px-4 mb-4 scroll-mt-24">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-[#413C8F]/50 backdrop-blur-xl border border-[#C3A9E0]/30 shadow-[inset_0_1px_1px_rgba(195,169,224,0.35)]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4C9AB2] shadow-[0_0_10px_#4C9AB2]"></span>
            <h2 className="text-[#F5F0DC] text-xs sm:text-sm font-black tracking-wide uppercase">
              ရရှိနိုင်သော ဂိမ်းနှင့် ဝန်ဆောင်မှုများ:
            </h2>
          </div>
        </div>

        {/* ==================== Games List (Celestial 3D Glass Cards) ==================== */}
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          {filteredGames.map((game) => (
            <Link
              key={game.id}
              href={`/topup/${game.id}`}
              className={`overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-[#C3A9E0]/60 hover:bg-[#413C8F]/60 hover:shadow-[0_24px_50px_rgba(76,154,178,0.35),inset_0_1px_1px_rgba(255,255,255,0.45)] flex flex-col group ${glassCard}`}
            >
              <div className="w-full h-32 sm:h-36 md:h-44 relative bg-[#191252]/45 overflow-hidden">
                <img 
                  src={game.img} 
                  alt={game.name} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#191252]/80 via-transparent to-[#C3A9E0]/10" />
              </div>
              
              <div className="p-3 sm:p-4 flex flex-col justify-between flex-1">
                <div>
                  <h3 className="text-white font-bold text-xs sm:text-sm truncate group-hover:text-[#F5F0DC] transition-colors">
                    {game.name}
                  </h3>
                  <p className="text-[#C3A9E0]/75 font-medium text-[9px] sm:text-[10px] truncate mt-0.5">{game.sub}</p>
                </div>
                
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#C3A9E0]/20">
                   <span className="text-[#C3A9E0]/80 text-[9px] sm:text-[10px] font-semibold group-hover:text-[#8ee3fc] transition-colors">
                     View details
                   </span>
                   <div className="w-6 h-6 rounded-full bg-[#281E76]/75 border border-[#C3A9E0]/35 flex items-center justify-center text-[#C3A9E0] group-hover:bg-gradient-to-r group-hover:from-[#4C9AB2] group-hover:to-[#C3A9E0] group-hover:text-[#191252] transition-all">
                     <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path></svg>
                   </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* ==================== 1. How it Works ==================== */}
        <div className="max-w-5xl mx-auto px-4 mt-20">
          <h2 className="text-2xl sm:text-3xl font-black text-white mb-2 uppercase tracking-tight">
            Fully Automated.{' '}
            <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent italic">
              Instant Delivery.
            </span>
          </h2>
          <p className="text-[#C3A9E0]/80 text-xs sm:text-sm mb-8 font-medium max-w-2xl">
            Powered by our advanced auto-bot system. No waiting time, top up directly and get your diamonds in seconds.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`p-8 relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-[#C3A9E0]/55 ${glassIridescentCard}`}>
               <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">01</div>
               <h3 className="text-lg font-black text-[#F5F0DC] mb-3 relative z-10 uppercase tracking-wide">Select Your Game</h3>
               <p className="text-white/80 text-xs relative z-10 leading-relaxed">Choose Mobile Legends, PUBG, or any other supported game. Select the diamond package you need.</p>
            </div>
            
            <div className={`p-8 relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-[#C3A9E0]/45 ${glassCard}`}>
               <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">02</div>
               <h3 className="text-lg font-black text-[#F5F0DC] mb-3 relative z-10 uppercase tracking-wide">Enter Game ID</h3>
               <p className="text-[#C3A9E0]/85 text-xs relative z-10 leading-relaxed">Carefully input your User ID &amp; Zone ID. Our system will automatically verify your account before processing.</p>
            </div>

            <div className={`p-8 relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-[#C3A9E0]/45 ${glassCard}`}>
               <div className="text-6xl font-black text-white/10 absolute top-4 right-5 italic select-none">03</div>
               <h3 className="text-lg font-black text-[#F5F0DC] mb-3 relative z-10 uppercase tracking-wide">Auto Processing</h3>
               <p className="text-[#C3A9E0]/85 text-xs relative z-10 leading-relaxed">Once you confirm the payment from your wallet, our bot completes the order in less than 5 seconds.</p>
            </div>
          </div>
        </div>

        {/* ==================== 2. Statistics ==================== */}
        <div className="max-w-5xl mx-auto px-4 mt-20 flex flex-col md:flex-row gap-10 items-center">
          <div className="w-full md:w-2/5">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4 leading-tight uppercase tracking-tight">
              Trust the <br/>
              <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent italic">
                System.
              </span>
            </h2>
            <p className="text-[#C3A9E0]/80 text-sm font-medium leading-relaxed">
              We provide a secure, fast, and automated gaming top-up experience. Thousands of gamers trust Paing Gyi Shop for their daily needs.
            </p>
            <Link href="#games">
              <button className="mt-6 bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white text-sm font-black py-3.5 px-8 rounded-full border border-[#C3A9E0]/55 shadow-[0_12px_30px_rgba(76,154,178,0.45),inset_0_1px_1px_rgba(255,255,255,0.5)] transition-all hover:-translate-y-1 uppercase tracking-wider">
                Top up now
              </button>
            </Link>
          </div>
          
          <div className={`w-full md:w-3/5 grid grid-cols-2 gap-4 p-4 ${glassCard}`}>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-[#8ee3fc] text-[10px] font-bold uppercase tracking-wider mb-2">Active Users</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{totalUsers}</h4>
             </div>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-[#C3A9E0] text-[10px] font-bold uppercase tracking-wider mb-2">Supported Products</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{totalProducts}</h4>
             </div>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-emerald-300 text-[10px] font-bold uppercase tracking-wider mb-2">Successful Orders</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{successOrders}</h4>
             </div>
             <div className={`p-6 sm:p-8 ${glassSubCard}`}>
                <p className="text-[#F5F0DC] text-[10px] font-bold uppercase tracking-wider mb-2">Avg. Delivery Time</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{avgDeliveryTime}</h4>
             </div>
          </div>
        </div>

        {/* ==================== 3. FAQ Section ==================== */}
        <div className="max-w-3xl mx-auto px-4 mt-24">
          <h2 className="text-2xl sm:text-3xl font-black text-white text-center mb-10 uppercase tracking-tight">
            Things users{' '}
            <span className="bg-gradient-to-r from-[#F5F0DC] via-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent italic">
              ask often.
            </span>
          </h2>
          <div className="space-y-4">
             <details className={`group overflow-hidden cursor-pointer transition-all hover:border-[#C3A9E0]/45 ${glassSubCard}`}>
                <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                   ငွေမဖြည့်ဘဲ တိုက်ရိုက်ဝယ်လို့ရနိုင်လား?
                   <span className="text-[#4C9AB2] text-2xl group-open:rotate-45 transition-transform duration-300">+</span>
                </summary>
                <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                   ရပါတယ်။ KPay, Wave Money တို့ဖြင့် ငွေလွှဲပြေစာ (Screenshot) တင်ပြီး တိုက်ရိုက် ဝယ်ယူနိုင်ပါတယ်။ အက်မင်မှ စစ်ဆေးပြီး မိနစ်ပိုင်းအတွင်း စိန်ရောက်ရှိပါမည်။
                </div>
             </details>
             
             <details className={`group overflow-hidden cursor-pointer transition-all hover:border-[#C3A9E0]/45 ${glassSubCard}`}>
                <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                   Wallet ငွေဖြည့်ချင်ရင် ဘယ်အချိန်ကနေ ဘယ်အချိန်အတွင်း ဖြည့်လို့ရလဲ
                   <span className="text-[#4C9AB2] text-2xl group-open:rotate-45 transition-transform duration-300">+</span>
                </summary>
                <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                   Website မှတဆင့် 24 နာရီ အချိန်မရွေး ငွေဖြည့်သွင်းနိုင်ပါတယ်။ Wallet ထဲတွင် ငွေရှိပါက Auto Bot မှ စိန်ကို ချက်ချင်း (Auto) လွှဲပေးသွားမည် ဖြစ်ပါသည်။
                </div>
             </details>

             <details className={`group overflow-hidden cursor-pointer transition-all hover:border-[#C3A9E0]/45 ${glassSubCard}`}>
                <summary className="p-6 text-sm font-bold text-white flex justify-between items-center list-none outline-none">
                   Owner ကိုဘယ်လိုဆက်သွယ်ရမလဲ
                   <span className="text-[#4C9AB2] text-2xl group-open:rotate-45 transition-transform duration-300">+</span>
                </summary>
                <div className="px-6 pb-6 text-[#C3A9E0]/85 text-xs leading-relaxed border-t border-[#C3A9E0]/15 pt-4">
                   အခက်အခဲ တစ်စုံတစ်ရာ ရှိပါက Telegram Bot သို့မဟုတ် Page Messenger မှတဆင့် အချိန်မရွေး ဆက်သွယ် မေးမြန်းနိုင်ပါသည်။
                </div>
             </details>
          </div>
        </div>

        {/* ==================== 4. Footer ==================== */}
        <footer className={`max-w-5xl mx-auto px-4 mt-24 pt-12 pb-28 md:pb-12 rounded-b-none ${glassCard}`}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12 px-6">
            <div className="col-span-1 md:col-span-1">
               <h3 className="text-xl font-black text-white mb-4 uppercase">
                 PAING GYI{' '}
                 <span className="bg-gradient-to-r from-[#C3A9E0] to-[#4C9AB2] bg-clip-text text-transparent">
                   SHOP
                 </span>
               </h3>
               <p className="text-[#C3A9E0]/75 font-medium text-xs leading-relaxed mb-4">
                 Fast, reliable, and automated gaming top-ups. Buy premium subscriptions and get instant delivery 24/7 with our Auto-bot.
               </p>
            </div>
            
            <div>
               <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">Navigation</h4>
               <ul className="space-y-3 text-[#C3A9E0]/75 font-semibold text-sm">
                 <li><Link href="/" className="hover:text-[#8ee3fc] transition">Home</Link></li>
                 <li><Link href="/account" className="hover:text-[#8ee3fc] transition">My Account</Link></li>
                 <li><Link href="/history" className="hover:text-[#8ee3fc] transition">Track Order</Link></li>
               </ul>
            </div>
            
            <div>
               <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">Help</h4>
               <ul className="space-y-3 text-[#C3A9E0]/75 font-semibold text-sm">
                 <li><Link href="#" className="hover:text-[#8ee3fc] transition">Telegram Support</Link></li>
                 <li><Link href="#" className="hover:text-[#8ee3fc] transition">Facebook Page</Link></li>
                 <li><Link href="#" className="hover:text-[#8ee3fc] transition">Terms &amp; Conditions</Link></li>
               </ul>
            </div>
            
            <div>
               <h4 className="text-[#F5F0DC] text-xs font-black mb-5 uppercase tracking-widest">Payment Methods</h4>
               <div className="flex flex-wrap gap-2">
                  <span className="bg-[#281E76]/75 border border-[#C3A9E0]/35 text-xs text-[#F5F0DC] px-3 py-1.5 rounded-xl font-bold tracking-wide">KBZ Pay</span>
                  <span className="bg-[#281E76]/75 border border-[#C3A9E0]/35 text-xs text-[#F5F0DC] px-3 py-1.5 rounded-xl font-bold tracking-wide">Wave Pay</span>
                  <span className="bg-[#281E76]/75 border border-[#C3A9E0]/35 text-xs text-[#F5F0DC] px-3 py-1.5 rounded-xl font-bold tracking-wide">Website Wallet</span>
               </div>
               <p className="text-[#C3A9E0]/70 font-semibold text-[10px] mt-4 flex items-center gap-1.5">
                 <svg className="w-3.5 h-3.5 text-[#4C9AB2]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                 Encrypted secure transactions
               </p>
            </div>
          </div>
          
          <div className="text-center text-[#C3A9E0]/55 font-semibold text-[10px] pb-6 border-t border-[#C3A9E0]/15 pt-6">
             © 2026 Paing Gyi Game Store. All rights reserved.
          </div>
        </footer>

      </div>
    </main>
  );
}