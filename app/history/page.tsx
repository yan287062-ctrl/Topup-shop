'use client';

import { useState } from 'react';
import Navbar from '../../components/Navbar';
import BottomNav from '../../components/BottomNav';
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
        return 'bg-emerald-500/20 text-emerald-700 border-emerald-400/50 shadow-sm';
      case 'Pending':
        return 'bg-amber-500/20 text-amber-700 border-amber-400/50 shadow-sm';
      default:
        return 'bg-[#FEFDF9]/80 text-[#565B89] border-[#A4C6E9]/50';
    }
  };

  const displayData = transactions
    .filter(item => filter === 'All' || item.status === filter)
    .sort((a, b) => sortOrder === 'Newest' ? b.rawDate - a.rawDate : a.rawDate - b.rawDate);

  // ✨ Exact Palette Pastel 3D Glassmorphism Tokens ✨
  // #FADCFE | #C7F3F6 | #FEFDF9 | #A4C6E9 | #838BCC | #B8AEE3
  const glassCard =
    'bg-[#FEFDF9]/65 backdrop-blur-2xl border border-[#FEFDF9]/90 rounded-3xl shadow-[0_18px_40px_rgba(131,139,204,0.18),inset_0_1px_2px_rgba(254,253,249,1)]';
  const glassInput =
    'bg-[#FEFDF9]/80 border border-[#A4C6E9]/60 rounded-xl text-[#262A56] placeholder-[#565B89]/60 focus:outline-none focus:border-[#838BCC] focus:bg-[#FEFDF9] focus:ring-2 focus:ring-[#B8AEE3]/45 transition-all shadow-[inset_0_1px_2px_rgba(131,139,204,0.1)]';
  const primaryGlassBtn =
    'bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] hover:opacity-95 text-[#FEFDF9] border border-[#FEFDF9]/75 shadow-[0_10px_25px_rgba(131,139,204,0.4),inset_0_1px_1px_rgba(254,253,249,0.75)]';

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#FADCFE] via-[#FEFDF9] to-[#C7F3F6] text-[#262A56] pb-28 font-sans relative overflow-x-hidden selection:bg-[#B8AEE3]/50">
      
      {/* 🌟 Pastel Ambient Light Orbs (Exact Palette) 🌟 */}
      <div className="fixed -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-[#B8AEE3]/55 blur-[130px] z-0 pointer-events-none"></div>
      <div className="fixed top-[20%] right-[-8%] w-[440px] h-[440px] rounded-full bg-[#A4C6E9]/60 blur-[130px] z-0 pointer-events-none"></div>
      <div className="fixed bottom-[-10%] left-[25%] w-[460px] h-[460px] rounded-full bg-[#C7F3F6]/75 blur-[130px] z-0 pointer-events-none"></div>

      <div className="relative z-10">
        <Navbar />

        <div className="max-w-5xl mx-auto px-4 mt-4">
          
          {/* Header Title */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#262A56]">
              Transaction <span className="text-[#838BCC]">History</span>
            </h1>
            <p className="text-[#565B89] text-xs mt-1 font-semibold">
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
                        ? 'bg-gradient-to-r from-[#838BCC] to-[#B8AEE3] text-[#FEFDF9] border border-[#FEFDF9]/75 shadow-[0_8px_20px_rgba(131,139,204,0.4)] -translate-y-0.5' 
                        : 'bg-[#FEFDF9]/70 border border-[#FEFDF9] text-[#494E7A] hover:text-[#838BCC] hover:border-[#A4C6E9]'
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
                     <option value="Newest" className="bg-[#FEFDF9] text-[#262A56]">Newest</option>
                     <option value="Oldest" className="bg-[#FEFDF9] text-[#262A56]">Oldest</option>
                   </select>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== PASTEL 3D GLASS RESULTS TABLE / LIST ==================== */}
          <div className={`overflow-hidden min-h-[320px] ${glassCard}`}>
            <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 bg-gradient-to-r from-[#FADCFE]/50 via-[#FEFDF9]/60 to-[#C7F3F6]/50 border-b border-[#A4C6E9]/35 text-[#838BCC] text-[10px] font-black uppercase tracking-widest">
              <div className="col-span-4">Item</div>
              <div className="col-span-4">Invoice</div>
              <div className="col-span-2 text-right">Price</div>
              <div className="col-span-2 text-center">Status</div>
            </div>

            {!hasSearched ? (
              <div className="p-16 flex flex-col items-center justify-center text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-[#FADCFE]/80 to-[#C7F3F6]/80 rounded-3xl flex items-center justify-center mb-5 border-2 border-[#FEFDF9] shadow-[0_14px_30px_rgba(131,139,204,0.25)]">
                  <span className="text-3xl">🔍</span>
                </div>
                <h3 className="text-[#262A56] text-base font-black mb-2">မှတ်တမ်း ရှာဖွေရန်</h3>
                <p className="text-[#565B89] text-xs font-semibold max-w-xs leading-relaxed">
                  သင်ဝယ်ယူထားသော မှတ်တမ်းများကို ကြည့်ရှုရန် အပေါ်က အကွက်တွင် သင်၏ Invoice Code, Game ID (သို့) Email ကို ရိုက်ထည့်ပြီး ရှာဖွေပါ။
                </p>
              </div>
            ) : displayData.length > 0 ? (
              <div className="divide-y divide-[#A4C6E9]/30">
                {displayData.map((tx) => (
                  <div key={tx.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 sm:px-6 sm:py-5 hover:bg-[#FEFDF9]/75 transition-colors items-center relative">
                    
                    <div className={`md:hidden absolute top-4 right-4 w-2.5 h-2.5 rounded-full ${tx.status === 'Success' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-amber-500 shadow-[0_0_8px_#f59e0b]'}`}></div>

                    <div className="col-span-1 md:col-span-4 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-[#FEFDF9] bg-[#FEFDF9] shadow-sm shrink-0">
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
                        <h4 className="text-[#262A56] text-sm font-black truncate max-w-[200px]">{tx.package}</h4>
                        <p className="text-[#565B89] text-[10px] font-semibold mt-0.5 truncate max-w-[200px]">
                          {tx.game} {tx.server !== '-' ? `(${tx.server})` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="col-span-1 md:col-span-4 flex flex-col justify-center">
                      <span className="text-[#565B89] text-[10px] md:hidden mb-1 uppercase font-bold">Invoice</span>
                      <p className="text-[#838BCC] text-xs font-mono font-black tracking-wide">{tx.invoice}</p>
                      <p className="text-[#565B89] text-[10px] font-medium mt-0.5">{tx.date}</p>
                    </div>

                    <div className="col-span-1 md:col-span-2 flex flex-col md:items-end justify-center">
                      <span className="text-[#565B89] text-[10px] md:hidden mb-1 uppercase font-bold">Price</span>
                      <p className="text-[#262A56] text-sm font-black">K {tx.price.toLocaleString()}</p>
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
                <div className="w-20 h-20 bg-gradient-to-br from-[#FADCFE]/80 to-[#C7F3F6]/80 rounded-3xl flex items-center justify-center mb-5 border-2 border-[#FEFDF9] shadow-[0_14px_30px_rgba(131,139,204,0.25)] text-3xl">
                  📭
                </div>
                <h3 className="text-[#262A56] text-base font-black mb-2">မှတ်တမ်း မရှိပါ</h3>
                <p className="text-[#565B89] text-xs font-semibold max-w-xs leading-relaxed">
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