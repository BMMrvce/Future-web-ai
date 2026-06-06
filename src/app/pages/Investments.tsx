import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { TrendingUp, TrendingDown, DollarSign, Plus, X, BarChart2, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type AssetType = "stocks" | "mutual_funds" | "gold" | "crypto" | "fixed_deposits" | "other";

interface InvestmentRow {
  id: string;
  name: string;
  symbol: string | null;
  asset_type: AssetType;
  units: number;
  purchase_price: number;
  current_price: number;
  value: number;
}

const ASSET_COLORS: Record<AssetType, string> = {
  stocks: "#8B5CF6", mutual_funds: "#3B82F6", gold: "#F59E0B",
  crypto: "#10B981", fixed_deposits: "#EF4444", other: "#6366F1",
};
const ASSET_LABELS: Record<AssetType, string> = {
  stocks: "Stocks", mutual_funds: "Mutual Funds", gold: "Gold",
  crypto: "Crypto", fixed_deposits: "Fixed Deposits", other: "Other",
};
const EMPTY_FORM = { name: "", symbol: "", assetType: "stocks" as AssetType, units: "", purchasePrice: "", currentPrice: "" };

export default function Investments() {
  const [holdings, setHoldings] = useState<InvestmentRow[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { fetchHoldings(); }, []);

  const fetchHoldings = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("investments").select("*").order("created_at");
    if (data) setHoldings(data);
    if (error) setError(error.message);
    setLoading(false);
  };

  const totalValue  = holdings.reduce((s, h) => s + Number(h.value), 0);
  const totalCost   = holdings.reduce((s, h) => s + Number(h.units) * Number(h.purchase_price), 0);
  const totalReturn = totalValue - totalCost;
  const returnPct   = totalCost > 0 ? (totalReturn / totalCost) * 100 : 0;

  const portfolio = Object.entries(
    holdings.reduce<Record<string, number>>((acc, h) => {
      acc[h.asset_type] = (acc[h.asset_type] || 0) + Number(h.value);
      return acc;
    }, {})
  ).map(([type, value]) => ({
    name: ASSET_LABELS[type as AssetType],
    value,
    color: ASSET_COLORS[type as AssetType],
    allocation: totalValue > 0 ? Math.round((value / totalValue) * 100) : 0,
  }));

  const handleAdd = async () => {
    if (!form.name.trim() || !form.units || !form.currentPrice) return;
    setSaving(true);
    setError("");
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) { setError("Not authenticated. Please sign in again."); setSaving(false); return; }
    const { data, error } = await supabase.from("investments").insert({
      user_id: userId,
      name: form.name.trim(),
      symbol: form.symbol.trim().toUpperCase() || null,
      asset_type: form.assetType,
      units: parseFloat(form.units),
      purchase_price: parseFloat(form.purchasePrice) || 0,
      current_price: parseFloat(form.currentPrice),
    }).select().single();
    setSaving(false);
    if (error) { setError(error.message); return; }
    if (data) setHoldings(prev => [...prev, data]);
    setForm(EMPTY_FORM);
    setShowModal(false);
  };

  const handleRemove = async (id: string) => {
    const { error } = await supabase.from("investments").delete().eq("id", id);
    if (!error) setHoldings(prev => prev.filter(h => h.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Investment Portfolio</h1>
          <p className="text-gray-400">Track and manage your investments</p>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowModal(true)}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl px-6 py-3 font-semibold flex items-center gap-2 w-fit">
          <Plus className="w-5 h-5" /> Add Investment
        </motion.button>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3 text-red-400 text-sm">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Portfolio Value", value: `$${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, sub: returnPct !== 0 ? `${returnPct > 0 ? "+" : ""}${returnPct.toFixed(1)}% overall` : "—", border: "border-purple-500/20", valueColor: "", icon: DollarSign },
          { label: "Total Returns",   value: `${totalReturn >= 0 ? "+" : ""}$${Math.abs(totalReturn).toLocaleString(undefined, { minimumFractionDigits: 2 })}`, sub: "Since inception", border: "border-green-500/20", valueColor: totalReturn > 0 ? "text-green-400" : totalReturn < 0 ? "text-red-400" : "", icon: TrendingUp },
          { label: "Holdings",        value: holdings.length.toString(), sub: `${portfolio.length} asset type${portfolio.length !== 1 ? "s" : ""}`, border: "border-blue-500/20", valueColor: "", icon: BarChart2 },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className={`bg-gray-900/60 backdrop-blur-xl border ${s.border} rounded-3xl p-6`}>
              <div className="flex items-center justify-between mb-2"><p className="text-gray-400">{s.label}</p><Icon className="w-5 h-5 text-purple-400" /></div>
              <p className={`text-3xl font-bold ${s.valueColor}`}>{s.value}</p>
              <p className="text-sm text-gray-400 mt-1">{s.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 text-purple-400 animate-spin" /></div>
      ) : holdings.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 bg-gray-900/40 rounded-3xl border border-dashed border-purple-500/30">
          <BarChart2 className="w-14 h-14 text-gray-700 mb-4" />
          <p className="text-gray-400 text-lg font-medium mb-2">No investments yet</p>
          <p className="text-gray-500 text-sm mb-6">Add your first holding to build your portfolio</p>
          <button onClick={() => setShowModal(true)} className="text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Investment
          </button>
        </motion.div>
      ) : (
        <>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
            <h3 className="text-xl font-semibold mb-6">Asset Allocation</h3>
            <div className="space-y-3">
              {portfolio.map((item, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-sm text-gray-300">{item.name}</span>
                    </div>
                    <span className="text-sm font-semibold">{item.allocation}% · ${item.value.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${item.allocation}%` }} transition={{ duration: 0.8, delay: i * 0.05 }}
                      className="h-full rounded-full" style={{ backgroundColor: item.color }} />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
            <h3 className="text-xl font-semibold mb-6">Your Holdings</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="text-left text-sm font-medium text-gray-400 pb-3">Asset</th>
                    <th className="text-left text-sm font-medium text-gray-400 pb-3">Type</th>
                    <th className="text-left text-sm font-medium text-gray-400 pb-3">Units</th>
                    <th className="text-left text-sm font-medium text-gray-400 pb-3">Current Price</th>
                    <th className="text-left text-sm font-medium text-gray-400 pb-3">Value</th>
                    <th className="text-right text-sm font-medium text-gray-400 pb-3">Return</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {holdings.map(h => {
                    const ret = Number(h.purchase_price) > 0 ? ((Number(h.current_price) - Number(h.purchase_price)) / Number(h.purchase_price)) * 100 : 0;
                    return (
                      <tr key={h.id} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/30 transition-all">
                        <td className="py-4">
                          <p className="font-semibold">{h.name}</p>
                          {h.symbol && <p className="text-sm text-gray-400">{h.symbol}</p>}
                        </td>
                        <td className="text-gray-300 text-sm">{ASSET_LABELS[h.asset_type]}</td>
                        <td className="text-gray-300">{Number(h.units)}</td>
                        <td className="text-gray-300">${Number(h.current_price).toFixed(2)}</td>
                        <td className="font-semibold">${Number(h.value).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className={`text-right font-semibold ${ret >= 0 ? "text-green-400" : "text-red-400"}`}>
                          {Number(h.purchase_price) > 0 ? `${ret >= 0 ? "+" : ""}${ret.toFixed(1)}%` : "—"}
                        </td>
                        <td className="text-right">
                          <button onClick={() => handleRemove(h.id)} className="text-gray-600 hover:text-red-400 transition-colors ml-2"><X className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        </>
      )}

      <AnimatePresence>
        {showModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="bg-[#0A0A0A] border border-purple-500/30 rounded-3xl p-8 w-full max-w-md shadow-2xl">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold">Add Investment</h2>
                  <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white"><X className="w-6 h-6" /></button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Asset Name *</label>
                    <input type="text" placeholder="e.g. Apple Inc." value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Ticker / Symbol</label>
                      <input type="text" placeholder="e.g. AAPL" value={form.symbol} onChange={e => setForm(f => ({ ...f, symbol: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Asset Type</label>
                      <select value={form.assetType} onChange={e => setForm(f => ({ ...f, assetType: e.target.value as AssetType }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                        {(Object.entries(ASSET_LABELS) as [AssetType, string][]).map(([v, l]) => <option key={v} value={v} className="bg-gray-900">{l}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Units / Shares *</label>
                    <input type="number" placeholder="0" min="0" value={form.units} onChange={e => setForm(f => ({ ...f, units: e.target.value }))}
                      className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Purchase Price</label>
                      <input type="number" placeholder="0.00" min="0" value={form.purchasePrice} onChange={e => setForm(f => ({ ...f, purchasePrice: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Current Price *</label>
                      <input type="number" placeholder="0.00" min="0" value={form.currentPrice} onChange={e => setForm(f => ({ ...f, currentPrice: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button onClick={() => setShowModal(false)} className="flex-1 bg-gray-800 hover:bg-gray-700 rounded-2xl py-3 font-semibold transition-all">Cancel</button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleAdd}
                    disabled={!form.name.trim() || !form.units || !form.currentPrice || saving}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-2xl py-3 font-semibold transition-all flex items-center justify-center gap-2">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {saving ? "Saving…" : "Add Investment"}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
