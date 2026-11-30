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
  const glassSurface =
    'bg-white/65 backdrop-blur-2xl border border-white/90 shadow-[0_18px_40px_rgba(31,38,135,0.14),inset_0_1px_2px_rgba(255,255,255,0.95)]';
  const glassDarkIridescent =
    'bg-gradient-to-br from-slate-900/80 via-indigo-950/75 to-purple-950/80 backdrop-blur-2xl border border-white/35 shadow-[0_20px_45px_rgba(30,27,75,0.35),inset_0_1px_2px_rgba(255,255,255,0.45)]';

  return (
    <main className="min-h-screen pb-28 relative bg-[url('/snoopy-bg.jpg')] bg-cover bg-center bg-fixed font-sans selection:bg-pink-300/60">
      
      {/* Soft Frosted Veil so Snoopy doodle stays crisp while text remains super readable */}
      <div className="fixed inset-0 bg-white/20 backdrop-blur-[1.5px] z-0 pointer-events-none"></div>
      <div className="fixed top-16 left-1/2 -translate-x-1/2 w-[420px] h-[420px] bg-pink-400/15 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="fixed bottom-10 right-10 w-[380px] h-[380px] bg-cyan-400/15 rounded-full blur-[120px] pointer-events-none z-0"></div>

      <div className="relative z-10">
        <Navbar />

        {/* ==================== Category Filter Bar (3D Glass) ==================== */}
        <div className="max-w-4xl mx-auto px-4 mb-6 mt-2">
          <div className={`flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide p-2.5 rounded-2xl ${glassSurface}`}>
             <button 
               onClick={() => setActiveCategory('Favorit')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'Favorit'
                   ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border border-white/60 shadow-[0_8px_20px_rgba(236,72,153,0.4),inset_0_1px_1px_rgba(255,255,255,0.7)]'
                   : 'bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80'
               }`}
             >
                <span>⭐</span> Favorit
             </button>
             
             <button 
               onClick={() => setActiveCategory('Topup Games')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'Topup Games'
                   ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border border-white/60 shadow-[0_8px_20px_rgba(236,72,153,0.4),inset_0_1px_1px_rgba(255,255,255,0.7)]'
                   : 'bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80'
               }`}
             >
                <span>🎮</span> Topup Games
             </button>
             
             <button 
               onClick={() => setActiveCategory('Gift Card & Voucher')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'Gift Card & Voucher'
                   ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border border-white/60 shadow-[0_8px_20px_rgba(236,72,153,0.4),inset_0_1px_1px_rgba(255,255,255,0.7)]'
                   : 'bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80'
               }`}
             >
                <span>🎫</span> Gift Card &amp; Voucher
             </button>
             
             <button 
               onClick={() => setActiveCategory('VPN')}
               className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black whitespace-nowrap transition-all hover:-translate-y-0.5 ${
                 activeCategory === 'VPN'
                   ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border border-white/60 shadow-[0_8px_20px_rgba(236,72,153,0.4),inset_0_1px_1px_rgba(255,255,255,0.7)]'
                   : 'bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80'
               }`}
             >
                <span>🛡️</span> VPN
             </button>

             <button
               onClick={() => setActiveCategory('Favorit')}
               className="ml-auto flex items-center gap-1.5 text-pink-600 text-xs font-black whitespace-nowrap px-3 hover:text-pink-700 transition uppercase"
             >
                See More <span>→</span>
             </button>
          </div>
        </div>

        <div id="games" className="max-w-4xl mx-auto px-4 mb-3 scroll-mt-24">
          <h2 className={`text-slate-800 inline-block px-4 py-2 rounded-xl text-xs sm:text-sm font-black tracking-wide uppercase ${glassSurface}`}>
            ရရှိနိုင်သော ဂိမ်းနှင့် ဝန်ဆောင်မှုများ:
          </h2>
        </div>

        {/* ==================== Games List (3D Glass Cards) ==================== */}
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          {filteredGames.map((game) => (
            <Link
              key={game.id}
              href={`/topup/${game.id}`}
              className={`rounded-3xl overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:bg-white/80 flex flex-col group ${glassSurface}`}
            >
              <div className="w-full h-32 sm:h-36 md:h-44 relative bg-white/30 overflow-hidden">
                <img 
                  src={game.img} 
                  alt={game.name} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-white/20" />
              </div>
              
              <div className="p-3 sm:p-4 flex flex-col justify-between flex-1 bg-white/40 backdrop-blur-md">
                <div>
                  <h3 className="text-slate-900 font-black text-xs sm:text-sm truncate group-hover:text-pink-600 transition-colors">
                    {game.name}
                  </h3>
                  <p className="text-slate-600 font-bold text-[9px] sm:text-[10px] truncate mt-0.5">{game.sub}</p>
                </div>
                
                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/70">
                   <span className="text-slate-700 text-[9px] sm:text-[10px] font-extrabold group-hover:text-pink-600 transition-colors">
                     View details
                   </span>
                   <div className="w-6 h-6 rounded-full bg-white/80 border border-white flex items-center justify-center text-slate-600 group-hover:bg-gradient-to-r group-hover:from-pink-500 group-hover:to-rose-500 group-hover:text-white shadow-sm transition-all">
                     <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path></svg>
                   </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* ==================== 1. How it Works (3D Glass) ==================== */}
        <div className="max-w-5xl mx-auto px-4 mt-20">
          <div className={`inline-block px-5 py-3 rounded-2xl mb-3 ${glassSurface}`}>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 uppercase tracking-tight">
              Fully Automated. <span className="text-pink-600 italic">Instant Delivery.</span>
            </h2>
          </div>
          <br/>
          <p className={`text-slate-700 inline-block px-4 py-2 rounded-xl text-xs sm:text-sm mb-8 font-bold ${glassSurface}`}>
            Powered by our advanced auto-bot system. No waiting time, top up directly and get your diamonds in seconds.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`p-8 rounded-3xl relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 ${glassDarkIridescent}`}>
               <div className="text-6xl font-black text-white/15 absolute top-4 right-4 italic">01</div>
               <h3 className="text-lg font-black text-white mb-3 relative z-10 uppercase tracking-wide">Select Your Game</h3>
               <p className="text-indigo-100/85 text-xs relative z-10 leading-relaxed font-medium">Choose Mobile Legends, PUBG, or any other supported game. Select the diamond package you need.</p>
            </div>
            
            <div className={`p-8 rounded-3xl relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 ${glassDarkIridescent}`}>
               <div className="text-6xl font-black text-white/15 absolute top-4 right-4 italic">02</div>
               <h3 className="text-lg font-black text-white mb-3 relative z-10 uppercase tracking-wide">Enter Game ID</h3>
               <p className="text-indigo-100/85 text-xs relative z-10 leading-relaxed font-medium">Carefully input your User ID &amp; Zone ID. Our system will automatically verify your account before processing.</p>
            </div>

            <div className={`p-8 rounded-3xl relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 ${glassDarkIridescent}`}>
               <div className="text-6xl font-black text-white/15 absolute top-4 right-4 italic">03</div>
               <h3 className="text-lg font-black text-white mb-3 relative z-10 uppercase tracking-wide">Auto Processing</h3>
               <p className="text-indigo-100/85 text-xs relative z-10 leading-relaxed font-medium">Once you confirm the payment from your wallet, our bot completes the order in less than 5 seconds.</p>
            </div>
          </div>
        </div>

        {/* ==================== 2. Statistics (3D Glass) ==================== */}
        <div className="max-w-5xl mx-auto px-4 mt-20 flex flex-col md:flex-row gap-8 items-center">
          <div className={`w-full md:w-2/5 p-7 rounded-3xl ${glassSurface}`}>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 mb-3 leading-tight uppercase tracking-tight">
              Trust the <br/><span className="text-pink-600 italic">System.</span>
            </h2>
            <p className="text-slate-700 text-xs sm:text-sm font-bold leading-relaxed">
              We provide a secure, fast, and automated gaming top-up experience. Thousands of gamers trust Paing Gyi Shop for their daily needs.
            </p>
            <Link href="#games">
              <button className="mt-6 bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:from-pink-600 hover:to-amber-600 text-white text-xs sm:text-sm font-black py-3.5 px-8 rounded-full border border-white/70 shadow-[0_10px_25px_rgba(236,72,153,0.4),inset_0_1px_1px_rgba(255,255,255,0.75)] transition-all hover:-translate-y-1 uppercase tracking-wider">
                Top up now
              </button>
            </Link>
          </div>
          
          <div className={`w-full md:w-3/5 grid grid-cols-2 gap-3 p-3 rounded-3xl ${glassSurface}`}>
             <div className={`p-6 sm:p-8 rounded-2xl ${glassDarkIridescent}`}>
                <p className="text-pink-300 text-[10px] font-black uppercase tracking-wider mb-2">Active Users</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{totalUsers}</h4>
             </div>
             <div className={`p-6 sm:p-8 rounded-2xl ${glassDarkIridescent}`}>
                <p className="text-cyan-300 text-[10px] font-black uppercase tracking-wider mb-2">Supported Products</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{totalProducts}</h4>
             </div>
             <div className={`p-6 sm:p-8 rounded-2xl ${glassDarkIridescent}`}>
                <p className="text-amber-300 text-[10px] font-black uppercase tracking-wider mb-2">Successful Orders</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{successOrders}</h4>
             </div>
             <div className={`p-6 sm:p-8 rounded-2xl ${glassDarkIridescent}`}>
                <p className="text-emerald-300 text-[10px] font-black uppercase tracking-wider mb-2">Avg. Delivery Time</p>
                <h4 className="text-3xl sm:text-4xl font-black text-white">{avgDeliveryTime}</h4>
             </div>
          </div>
        </div>

        {/* ==================== 3. FAQ Section (3D Glass) ==================== */}
        <div className="max-w-3xl mx-auto px-4 mt-24">
          <div className="flex justify-center mb-8">
            <h2 className={`text-2xl sm:text-3xl font-black text-slate-900 text-center uppercase tracking-tight px-6 py-3 rounded-2xl ${glassSurface}`}>
              Things users <span className="text-pink-600 italic ml-1">ask often.</span>
            </h2>
          </div>
          <div className="space-y-4">
             <details className={`rounded-2xl group overflow-hidden cursor-pointer transition-all ${glassDarkIridescent}`}>
                <summary className="p-6 text-sm font-black text-white flex justify-between items-center list-none outline-none">
                   ငွေမဖြည့်ဘဲ တိုက်ရိုက်ဝယ်လို့ရနိုင်လား?
                   <span className="text-pink-400 text-2xl group-open:rotate-45 transition-transform duration-300">+</span>
                </summary>
                <div className="px-6 pb-6 text-indigo-100/90 text-xs leading-relaxed font-medium">
                   ရပါတယ်။ KPay, Wave Money တို့ဖြင့် ငွေလွှဲပြေစာ (Screenshot) တင်ပြီး တိုက်ရိုက် ဝယ်ယူနိုင်ပါတယ်။ အက်မင်မှ စစ်ဆေးပြီး မိနစ်ပိုင်းအတွင်း စိန်ရောက်ရှိပါမည်။
                </div>
             </details>
             
             <details className={`rounded-2xl group overflow-hidden cursor-pointer transition-all ${glassDarkIridescent}`}>
                <summary className="p-6 text-sm font-black text-white flex justify-between items-center list-none outline-none">
                   Wallet ငွေဖြည့်ချင်ရင် ဘယ်အချိန်ကနေ ဘယ်အချိန်အတွင်း ဖြည့်လို့ရလဲ
                   <span className="text-pink-400 text-2xl group-open:rotate-45 transition-transform duration-300">+</span>
                </summary>
                <div className="px-6 pb-6 text-indigo-100/90 text-xs leading-relaxed font-medium">
                   Website မှတဆင့် 24 နာရီ အချိန်မရွေး ငွေဖြည့်သွင်းနိုင်ပါတယ်။ Wallet ထဲတွင် ငွေရှိပါက Auto Bot မှ စိန်ကို ချက်ချင်း (Auto) လွှဲပေးသွားမည် ဖြစ်ပါသည်။
                </div>
             </details>

             <details className={`rounded-2xl group overflow-hidden cursor-pointer transition-all ${glassDarkIridescent}`}>
                <summary className="p-6 text-sm font-black text-white flex justify-between items-center list-none outline-none">
                   Owner ကိုဘယ်လိုဆက်သွယ်ရမလဲ
                   <span className="text-pink-400 text-2xl group-open:rotate-45 transition-transform duration-300">+</span>
                </summary>
                <div className="px-6 pb-6 text-indigo-100/90 text-xs leading-relaxed font-medium">
                   အခက်အခဲ တစ်စုံတစ်ရာ ရှိပါက Telegram Bot သို့မဟုတ် Page Messenger မှတဆင့် အချိန်မရွေး ဆက်သွယ် မေးမြန်းနိုင်ပါသည်။
                </div>
             </details>
          </div>
        </div>

        {/* ==================== 4. Footer (3D Glass) ==================== */}
        <footer className={`max-w-5xl mx-auto px-4 mt-24 pt-12 pb-28 md:pb-12 rounded-t-3xl ${glassSurface}`}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12 px-6">
            <div className="col-span-1 md:col-span-1">
               <h3 className="text-xl font-black text-slate-900 mb-4 uppercase">PAING GYI <span className="text-pink-600">SHOP</span></h3>
               <p className="text-slate-700 font-bold text-xs leading-relaxed mb-4">Fast, reliable, and automated gaming top-ups. Buy premium subscriptions and get instant delivery 24/7 with our Auto-bot.</p>
            </div>
            
            <div>
               <h4 className="text-slate-900 text-xs font-black mb-5 uppercase tracking-widest">Navigation</h4>
               <ul className="space-y-3 text-slate-700 font-bold text-sm">
                 <li><Link href="/" className="hover:text-pink-600 transition">Home</Link></li>
                 <li><Link href="/account" className="hover:text-pink-600 transition">My Account</Link></li>
                 <li><Link href="/history" className="hover:text-pink-600 transition">Track Order</Link></li>
               </ul>
            </div>
            
            <div>
               <h4 className="text-slate-900 text-xs font-black mb-5 uppercase tracking-widest">Help</h4>
               <ul className="space-y-3 text-slate-700 font-bold text-sm">
                 <li><Link href="#" className="hover:text-pink-600 transition">Telegram Support</Link></li>
                 <li><Link href="#" className="hover:text-pink-600 transition">Facebook Page</Link></li>
                 <li><Link href="#" className="hover:text-pink-600 transition">Terms &amp; Conditions</Link></li>
               </ul>
            </div>
            
            <div>
               <h4 className="text-slate-900 text-xs font-black mb-5 uppercase tracking-widest">Payment Methods</h4>
               <div className="flex flex-wrap gap-2">
                  <span className="bg-slate-900/85 text-xs text-white px-3 py-1.5 rounded-xl border border-white/40 shadow-sm font-bold tracking-wide">KBZ Pay</span>
                  <span className="bg-slate-900/85 text-xs text-white px-3 py-1.5 rounded-xl border border-white/40 shadow-sm font-bold tracking-wide">Wave Pay</span>
                  <span className="bg-slate-900/85 text-xs text-white px-3 py-1.5 rounded-xl border border-white/40 shadow-sm font-bold tracking-wide">Website Wallet</span>
               </div>
               <p className="text-slate-700 font-bold text-[10px] mt-4 flex items-center gap-1">
                 <svg className="w-3.5 h-3.5 text-pink-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                 Encrypted secure transactions
               </p>
            </div>
          </div>
          
          <div className="text-center text-slate-700 font-extrabold text-[10px] pb-6">
             © 2026 Paing Gyi Game Store. All rights reserved.
          </div>
        </footer>

      </div>
    </main>
  );
}