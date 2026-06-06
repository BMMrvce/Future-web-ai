import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Wallet, CreditCard, PiggyBank, Bitcoin, TrendingUp, TrendingDown, Send, ArrowDownToLine, Plus, X, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type WalletKind = "checking" | "savings" | "credit" | "crypto" | "investment" | "other";

interface WalletRow {
  id: string;
  name: string;
  type: WalletKind;
  balance: number;
  credit_limit: number | null;
  color: string;
}

const KIND_META: Record<string, { icon: any; textColor: string; bgColor: string; borderColor: string; gradient: string }> = {
  checking:   { icon: Wallet,     textColor: "text-purple-400", bgColor: "bg-purple-600/20", borderColor: "border-purple-500/30", gradient: "from-purple-600 to-purple-400" },
  savings:    { icon: PiggyBank,  textColor: "text-blue-400",   bgColor: "bg-blue-600/20",   borderColor: "border-blue-500/30",   gradient: "from-blue-600 to-blue-400" },
  credit:     { icon: CreditCard, textColor: "text-red-400",    bgColor: "bg-red-600/20",    borderColor: "border-red-500/30",    gradient: "from-red-600 to-red-400" },
  crypto:     { icon: Bitcoin,    textColor: "text-yellow-400", bgColor: "bg-yellow-600/20", borderColor: "border-yellow-500/30", gradient: "from-yellow-600 to-yellow-400" },
  investment: { icon: TrendingUp, textColor: "text-green-400",  bgColor: "bg-green-600/20",  borderColor: "border-green-500/30",  gradient: "from-green-600 to-green-400" },
  other:      { icon: Wallet,     textColor: "text-gray-400",   bgColor: "bg-gray-600/20",   borderColor: "border-gray-500/30",   gradient: "from-gray-600 to-gray-400" },
};

const EMPTY_FORM = { name: "", type: "checking" as WalletKind, balance: "", creditLimit: "" };

export default function Wallets() {
  const [wallets, setWallets] = useState<WalletRow[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchWallets();
  }, []);

  const fetchWallets = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("wallets").select("*").order("created_at");
    if (data) setWallets(data);
    if (error) setError(error.message);
    setLoading(false);
  };

  const totalBalance = wallets.reduce((s, w) => s + Number(w.balance), 0);

  const handleAdd = async () => {
    if (!form.name.trim() || form.balance === "") return;
    setSaving(true);
    setError("");
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) { setError("Not authenticated. Please sign in again."); setSaving(false); return; }
    const { data, error } = await supabase.from("wallets").insert({
      user_id: userId,
      name: form.name.trim(),
      type: form.type,
      balance: parseFloat(form.balance),
      credit_limit: form.creditLimit !== "" ? parseFloat(form.creditLimit) : null,
    }).select().single();
    setSaving(false);
    if (error) { setError(error.message); return; }
    if (data) setWallets(prev => [...prev, data]);
    setForm(EMPTY_FORM);
    setShowModal(false);
  };

  const handleRemove = async (id: string) => {
    const { error } = await supabase.from("wallets").delete().eq("id", id);
    if (!error) setWallets(prev => prev.filter(w => w.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Wallets</h1>
          <p className="text-gray-400">Manage all your accounts in one place</p>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowModal(true)}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl px-6 py-3 font-semibold flex items-center gap-2">
          <Plus className="w-5 h-5" /> Add Wallet
        </motion.button>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3 text-red-400 text-sm">{error}</div>}

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-purple-600 to-blue-600 rounded-3xl p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="relative z-10">
          <p className="text-purple-100 mb-2">Total Balance</p>
          <h2 className="text-5xl font-bold mb-6">${totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
          <div className="flex items-center gap-4">
            <button className="bg-white/20 backdrop-blur-sm hover:bg-white/30 rounded-2xl px-6 py-3 font-semibold flex items-center gap-2"><Send className="w-5 h-5" /> Send</button>
            <button className="bg-white/20 backdrop-blur-sm hover:bg-white/30 rounded-2xl px-6 py-3 font-semibold flex items-center gap-2"><ArrowDownToLine className="w-5 h-5" /> Receive</button>
          </div>
        </div>
      </motion.div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 text-purple-400 animate-spin" /></div>
      ) : wallets.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 bg-gray-900/40 rounded-3xl border border-dashed border-purple-500/30">
          <Wallet className="w-14 h-14 text-gray-700 mb-4" />
          <p className="text-gray-400 text-lg font-medium mb-2">No wallets yet</p>
          <p className="text-gray-500 text-sm mb-6">Add your first account to get started</p>
          <button onClick={() => setShowModal(true)} className="text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Wallet
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {wallets.map((wallet, index) => {
            const meta = KIND_META[wallet.type] ?? KIND_META.other;
            const Icon = meta.icon;
            const isNegative = Number(wallet.balance) < 0;
            return (
              <motion.div key={wallet.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
                className={`bg-gray-900/60 backdrop-blur-xl border ${meta.borderColor} rounded-3xl p-6 transition-all`}>
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className={`w-14 h-14 ${meta.bgColor} rounded-2xl flex items-center justify-center`}>
                      <Icon className={`w-7 h-7 ${meta.textColor}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg mb-1">{wallet.name}</h3>
                      <p className="text-sm text-gray-400 capitalize">{wallet.type.replace("_", " ")}</p>
                    </div>
                  </div>
                  <button onClick={() => handleRemove(wallet.id)} className="text-gray-600 hover:text-red-400 transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-gray-400 text-sm mb-1">Balance</p>
                    <p className={`text-3xl font-bold ${isNegative ? "text-red-400" : ""}`}>
                      {isNegative ? "-" : ""}${Math.abs(Number(wallet.balance)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  {wallet.credit_limit !== null && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-gray-400 text-sm">Credit Limit</p>
                        <p className="text-sm font-semibold">${(Number(wallet.credit_limit) - Math.abs(Number(wallet.balance))).toLocaleString()} available</p>
                      </div>
                      <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                        <div className={`h-full bg-gradient-to-r ${meta.gradient}`}
                          style={{ width: `${Math.min((Math.abs(Number(wallet.balance)) / Number(wallet.credit_limit)) * 100, 100)}%` }} />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 mt-6">
                  <button className="flex-1 bg-gray-800 hover:bg-gray-700 rounded-xl py-2 text-sm font-medium transition-all">Transfer</button>
                  <button className="flex-1 bg-gray-800 hover:bg-gray-700 rounded-xl py-2 text-sm font-medium transition-all">Details</button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {showModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="bg-[#0A0A0A] border border-purple-500/30 rounded-3xl p-8 w-full max-w-md shadow-2xl">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold">Add Wallet</h2>
                  <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white"><X className="w-6 h-6" /></button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Account Name *</label>
                    <input type="text" placeholder="e.g. Primary Checking" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Account Type *</label>
                    <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as WalletKind }))}
                      className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                      <option value="checking">Checking</option>
                      <option value="savings">Savings</option>
                      <option value="credit">Credit Card</option>
                      <option value="crypto">Crypto</option>
                      <option value="investment">Investment</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Current Balance *</label>
                    <input type="number" placeholder="0.00" value={form.balance} onChange={e => setForm(f => ({ ...f, balance: e.target.value }))}
                      className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                  </div>
                  {form.type === "credit" && (
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Credit Limit</label>
                      <input type="number" placeholder="0.00" value={form.creditLimit} onChange={e => setForm(f => ({ ...f, creditLimit: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                  )}
                </div>

                <div className="flex gap-3 mt-6">
                  <button onClick={() => setShowModal(false)} className="flex-1 bg-gray-800 hover:bg-gray-700 rounded-2xl py-3 font-semibold transition-all">Cancel</button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleAdd}
                    disabled={!form.name.trim() || form.balance === "" || saving}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-2xl py-3 font-semibold transition-all flex items-center justify-center gap-2">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {saving ? "Saving…" : "Add Wallet"}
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
