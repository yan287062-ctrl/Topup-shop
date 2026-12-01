'use client';

import { useState } from 'react';
import Navbar from '../../components/Navbar';
import BottomNav from '../../components/BottomNav';
import CelestialBackground from '../../components/CelestialBackground';
import { supabase } from '../../lib/supabase';

export default function HistoryPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState('Newest');
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const getGameImage = (gameName: string) => {
    const name = gameName?.toLowerCase() || '';
    if (name.includes('mobile legends')) return '/mlbb.png';
    if (name.includes('magic chess')) return '/MCGG.png';
    if (name.includes('pubg')) return '/pubg.png';
    if (name.includes('uc pack')) return '/Pubgucpack.png';
    if (name.includes('telegram')) return '/telegram.png';
    if (name.includes('heartopia')) return '/heartopia.png';
    if (name.includes('smile')) return '/smile_coin.png';
    if (name.includes('eafc')) return '/eafc.jpg';
    if (name.includes('genshin')) return '/genshin.jpg';
    if (name.includes('capcut')) return '/capcut.jpg';
    if (name.includes('discord')) return '/discord.jpg';
    if (name.includes('app store') || name.includes('itunes')) return '/appstore.jpg';
    if (name.includes('netflix')) return '/netflix-us.jpg';
    if (name.includes('roblox')) return '/roblox.jpg';
    if (name.includes('minecraft')) return '/minecraft.jpg';
    if (name.includes('spotify')) return '/Spotify.jpg';
    return '/mlbb.png';
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const searchTerm = search.trim();
    if (!searchTerm) return;

    setIsSearching(true);
    setHasSearched(true);

    try {
      // ၁။ ဂိမ်းအော်ဒါများ ရှာခြင်း (Player ID သို့မဟုတ် Invoice Code ဖြင့် ရှာမည်)
      const { data: ordersData } = await supabase
        .from('orders')
        .select('*')
        .or(`player_id.eq.${searchTerm},invoice_code.eq.${searchTerm}`);

      // ၂။ Wallet ငွေဖြည့်မှတ်တမ်းများ ရှာခြင်း (Email သို့မဟုတ် Invoice Code ဖြင့် ရှာမည်)
      const { data: walletData } = await supabase
        .from('wallet_history')
        .select('*')
        .or(`email.eq.${searchTerm},invoice_code.eq.${searchTerm}`);

      let combined: any[] = [];

      if (ordersData) {
        const mappedOrders = ordersData.map(o => ({
          id: `ord-${o.id}`,
          game: o.game_name,
          package: o.item_name,
          server: o.zone_id || '-',
          price: o.price,
          status: (o.status === 'done' || o.status === 'success') ? 'Success' : 'Pending',
          date: new Date(o.created_at).toLocaleString(),
          rawDate: new Date(o.created_at).getTime(),
          invoice: o.invoice_code || `ORD-${o.id}`,
          img: getGameImage(o.game_name)
        }));
        combined = [...combined, ...mappedOrders];
      }

      if (walletData) {
        const mappedWallet = walletData.map(w => ({
          id: `wal-${w.id}`,
          game: 'Wallet Topup',
          package: 'Balance Topup',
          server: '-',
          price: w.amount,
          status: (w.status === 'done' || w.status === 'success') ? 'Success' : 'Pending',
          date: new Date(w.created_at).toLocaleString(),
          rawDate: new Date(w.created_at).getTime(),
          invoice: w.invoice_code || `WAL-${w.id}`,
          img: '/wallet.png'
        }));
        combined = [...combined, ...mappedWallet];
      }

      setTransactions(combined);
    } catch (error) {
      console.error("Error fetching history:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Success':
        return 'bg-emerald-500/25 text-emerald-200 border-emerald-400/45 shadow-[0_0_15px_rgba(52,211,153,0.2)]';
      case 'Pending':
        return 'bg-amber-400/20 text-amber-200 border-amber-300/40 shadow-[0_0_15px_rgba(251,191,36,0.2)]';
      default:
        return 'bg-[#281E76]/70 text-[#C3A9E0] border-[#C3A9E0]/30';
    }
  };

  const displayData = transactions
    .filter(item => filter === 'All' || item.status === filter)
    .sort((a, b) => sortOrder === 'Newest' ? b.rawDate - a.rawDate : a.rawDate - b.rawDate);

  // ✨ Celestial Dreams 3D Glassmorphism Tokens ✨
  const glassCard =
    'bg-[#413C8F]/40 backdrop-blur-2xl border border-[#C3A9E0]/30 rounded-3xl shadow-[0_20px_45px_rgba(14,10,48,0.65),inset_0_1px_1px_rgba(195,169,224,0.4)]';
  const glassInput =
    'bg-[#191252]/65 border border-[#C3A9E0]/30 rounded-xl text-white placeholder-[#C3A9E0]/50 focus:outline-none focus:border-[#4C9AB2] focus:bg-[#191252]/85 focus:ring-2 focus:ring-[#4C9AB2]/35 transition-all shadow-[inset_0_1px_1px_rgba(195,169,224,0.2)]';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#4C9AB2] via-[#413C8F] to-[#C3A9E0] hover:opacity-95 text-white border border-[#C3A9E0]/55 shadow-[0_10px_25px_rgba(76,154,178,0.4),inset_0_1px_1px_rgba(255,255,255,0.5)]';

  return (
    <main className="min-h-screen bg-[#191252] text-white pb-28 font-sans relative overflow-x-hidden selection:bg-[#C3A9E0]/40">
      
      {/* 🌟 Animated Shooting Stars, Twinkling Sky & Crescent Moon 🌟 */}
      <CelestialBackground />

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-4">
          
          {/* Header Title */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-[#F5F0DC] via-white to-[#C3A9E0] bg-clip-text text-transparent">
              Transaction History
            </h1>
            <p className="text-[#C3A9E0]/80 text-xs mt-1 font-medium">
              Check your latest orders and wallet topups here.
            </p>
          </div>

          {/* ==================== SEARCH & FILTER GLASS BAR ==================== */}
          <div className={`p-4 sm:p-5 mb-6 ${glassCard}`}>
            <div className="flex flex-col md:flex-row justify-between gap-4">
              
              <form onSubmit={handleSearch} className="relative w-full md:w-1/2 flex gap-2.5">
                <input 
                  type="text" 
                  placeholder="Invoice Code, Game ID (သို့) Email ဖြင့်ရှာပါ..." 
                  className={`w-full px-4 py-2.5 text-xs font-semibold ${glassInput}`}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  disabled={isSearching}
                  className={`text-xs font-black px-5 py-2.5 rounded-xl transition-all whitespace-nowrap ${primaryGlassBtn}`}
                >
                  {isSearching ? 'ရှာနေသည်...' : 'ရှာမည်'}
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                {['All', 'Success', 'Pending'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`px-4 py-2 rounded-full text-[10px] sm:text-xs font-bold transition-all ${
                      filter === status 
                        ? 'bg-gradient-to-r from-[#4C9AB2]/80 via-[#413C8F]/85 to-[#C3A9E0]/70 text-white border border-[#C3A9E0]/60 shadow-[0_8px_20px_rgba(76,154,178,0.4)] -translate-y-0.5' 
                        : 'bg-[#281E76]/60 border border-[#C3A9E0]/25 text-[#C3A9E0] hover:text-white hover:border-[#C3A9E0]/55 hover:bg-[#413C8F]/60'
                    }`}
                  >
                    {status}
                  </button>
                ))}
                <div className="ml-auto md:ml-2">
                   <select 
                    className={`text-xs font-bold px-3.5 py-2.5 ${glassInput}`}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                   >
                     <option value="Newest" className="bg-[#191252] text-white">Newest</option>
                     <option value="Oldest" className="bg-[#191252] text-white">Oldest</option>
                   </select>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== CELESTIAL 3D GLASS RESULTS TABLE / LIST ==================== */}
          <div className={`overflow-hidden min-h-[320px] ${glassCard}`}>
            <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 bg-[#281E76]/55 border-b border-[#C3A9E0]/20 text-[#C3A9E0] text-[10px] font-black uppercase tracking-widest">
              <div className="col-span-4">Item</div>
              <div className="col-span-4">Invoice</div>
              <div className="col-span-2 text-right">Price</div>
              <div className="col-span-2 text-center">Status</div>
            </div>

            {!hasSearched ? (
              <div className="p-16 flex flex-col items-center justify-center text-center">
                <div className="w-20 h-20 bg-[#281E76]/75 backdrop-blur-xl rounded-3xl flex items-center justify-center mb-5 border border-[#C3A9E0]/35 shadow-[0_14px_30px_rgba(14,10,48,0.55),inset_0_1px_2px_rgba(255,255,255,0.3)]">
                  <span className="text-3xl">🔍</span>
                </div>
                <h3 className="text-white text-base font-black mb-2">မှတ်တမ်း ရှာဖွေရန်</h3>
                <p className="text-[#C3A9E0]/75 text-xs max-w-xs leading-relaxed">
                  သင်ဝယ်ယူထားသော မှတ်တမ်းများကို ကြည့်ရှုရန် အပေါ်က အကွက်တွင် သင်၏ Invoice Code, Game ID (သို့) Email ကို ရိုက်ထည့်ပြီး ရှာဖွေပါ။
                </p>
              </div>
            ) : displayData.length > 0 ? (
              <div className="divide-y divide-[#C3A9E0]/15">
                {displayData.map((tx) => (
                  <div key={tx.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 sm:px-6 sm:py-5 hover:bg-[#413C8F]/40 transition-colors items-center relative">
                    
                    <div className={`md:hidden absolute top-4 right-4 w-2.5 h-2.5 rounded-full ${tx.status === 'Success' ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-amber-300 shadow-[0_0_10px_#fbbf24]'}`}></div>

                    <div className="col-span-1 md:col-span-4 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl overflow-hidden border border-[#C3A9E0]/35 bg-[#191252]/70 shrink-0">
                        <img
                          src={tx.img}
                          alt={tx.game}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-white text-sm font-bold truncate max-w-[200px]">{tx.package}</h4>
                        <p className="text-[#C3A9E0]/75 text-[10px] mt-0.5 truncate max-w-[200px]">
                          {tx.game} {tx.server !== '-' ? `(${tx.server})` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="col-span-1 md:col-span-4 flex flex-col justify-center">
                      <span className="text-[#C3A9E0]/60 text-[10px] md:hidden mb-1 uppercase font-bold">Invoice</span>
                      <p className="text-[#F5F0DC] text-xs font-mono font-bold tracking-wide">{tx.invoice}</p>
                      <p className="text-[#C3A9E0]/65 text-[10px] mt-0.5">{tx.date}</p>
                    </div>

                    <div className="col-span-1 md:col-span-2 flex flex-col md:items-end justify-center">
                      <span className="text-[#C3A9E0]/60 text-[10px] md:hidden mb-1 uppercase font-bold">Price</span>
                      <p className="text-[#8ee3fc] text-sm font-black">K {tx.price.toLocaleString()}</p>
                    </div>

                    <div className="col-span-1 md:col-span-2 flex items-center justify-between md:justify-center gap-4 mt-2 md:mt-0">
                      <div className={`px-3.5 py-1.5 rounded-xl text-[10px] font-black border backdrop-blur-md ${getStatusStyle(tx.status)}`}>
                        {tx.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-16 flex flex-col items-center justify-center text-center">
                <div className="w-20 h-20 bg-[#281E76]/75 backdrop-blur-xl rounded-3xl flex items-center justify-center mb-5 border border-[#C3A9E0]/35 shadow-[0_14px_30px_rgba(14,10,48,0.55)] text-3xl">
                  📭
                </div>
                <h3 className="text-white text-base font-black mb-2">မှတ်တမ်း မရှိပါ</h3>
                <p className="text-[#C3A9E0]/75 text-xs max-w-xs leading-relaxed">
                  ဒီ အချက်အလက်ဖြင့် ဝယ်ယူထားသော မှတ်တမ်း မတွေ့ရှိပါ။ မှန်ကန်စွာ ရိုက်ထည့်ထားခြင်း ရှိမရှိ ပြန်စစ်ကြည့်ပါ။
                </p>
              </div>
            )}
            
          </div>
        </div>
      </div>

      <BottomNav />
    </main>
  );
}