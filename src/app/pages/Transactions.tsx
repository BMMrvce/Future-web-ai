import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Plus, TrendingUp, TrendingDown, Calendar, X, ArrowLeftRight, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type TxType = "income" | "expense" | "transfer";

interface Transaction {
  id: string;
  name: string;
  amount: number;
  type: TxType;
  date: string;
  category_id: string | null;
  wallet_id: string;
  notes: string | null;
  categories?: { name: string } | null;
  wallets?: { name: string } | null;
}

interface Wallet { id: string; name: string; }

const CATEGORIES = ["Income", "Housing", "Food", "Transport", "Utilities", "Entertainment", "Investment", "Healthcare", "Shopping", "Other"];
const EMPTY_FORM = { name: "", amount: "", type: "expense" as TxType, date: new Date().toISOString().slice(0, 10), category: "Food", walletId: "", notes: "" };

export default function Transactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [showDateRange, setShowDateRange] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    const [txRes, walletRes] = await Promise.all([
      supabase.from("transactions").select("*, categories(name), wallets(name)").order("date", { ascending: false }),
      supabase.from("wallets").select("id, name").order("name"),
    ]);
    if (txRes.data) setTransactions(txRes.data as Transaction[]);
    if (walletRes.data) setWallets(walletRes.data);
    setLoading(false);
  };

  const totalIncome  = transactions.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = transactions.filter(t => t.type === "expense").reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
  const netCashflow  = totalIncome - totalExpense;

  const filtered = transactions.filter(t => {
    const matchSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchType   = filterType === "All" || t.type === filterType.toLowerCase();
    const matchFrom   = !dateFrom || t.date >= dateFrom;
    const matchTo     = !dateTo   || t.date <= dateTo;
    return matchSearch && matchType && matchFrom && matchTo;
  });

  const handleAdd = async () => {
    if (!form.name.trim() || form.amount === "" || !form.walletId) return;
    setSaving(true);
    setError("");
    const raw = parseFloat(form.amount);
    const amount = form.type === "expense" ? -Math.abs(raw) : Math.abs(raw);

    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) { setError("Not authenticated. Please sign in again."); setSaving(false); return; }
    const { data: catData } = await supabase
      .from("categories")
      .select("id")
      .eq("name", form.type === "income" ? "Income" : form.category)
      .maybeSingle();

    const { data, error } = await supabase.from("transactions").insert({
      user_id: userId,
      name: form.name.trim(),
      amount,
      type: form.type,
      date: form.date,
      wallet_id: form.walletId,
      category_id: catData?.id ?? null,
      notes: form.notes.trim() || null,
    }).select("*, categories(name), wallets(name)").single();

    setSaving(false);
    if (error) { setError(error.message); return; }
    if (data) setTransactions(prev => [data as Transaction, ...prev]);
    setForm(EMPTY_FORM);
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Transactions</h1>
          <p className="text-gray-400">View and manage all your transactions</p>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowModal(true)}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl px-6 py-3 font-semibold flex items-center gap-2 w-fit">
          <Plus className="w-5 h-5" /> Add Transaction
        </motion.button>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3 text-red-400 text-sm">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Total Income",  value: totalIncome,   color: "green",  icon: TrendingUp },
          { label: "Total Expense", value: totalExpense,  color: "red",    icon: TrendingDown },
          { label: "Net Cashflow",  value: netCashflow,   color: "purple", icon: TrendingUp },
        ].map((s, i) => {
          const Icon = s.icon;
          const border = { green: "border-green-500/20", red: "border-red-500/20", purple: "border-purple-500/20" }[s.color];
          const text   = { green: "text-green-400", red: "text-red-400", purple: "" }[s.color];
          return (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className={`bg-gray-900/60 backdrop-blur-xl border ${border} rounded-3xl p-6`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-400">{s.label}</p>
                <Icon className={`w-5 h-5 ${text}`} />
              </div>
              <p className={`text-3xl font-bold ${text}`}>
                {s.value < 0 ? "-" : ""}${Math.abs(s.value).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
              <p className="text-sm text-gray-400 mt-1">All time</p>
            </motion.div>
          );
        })}
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input type="text" placeholder="Search transactions..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl pl-12 pr-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
          </div>
          <select value={filterType} onChange={e => setFilterType(e.target.value)}
            className="bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
            {["All", "Income", "Expense", "Transfer"].map(o => <option key={o} value={o} className="bg-gray-900">{o}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3 mt-4 flex-wrap">
          <button onClick={() => setShowDateRange(p => !p)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              showDateRange || dateFrom || dateTo
                ? "bg-purple-600/30 text-purple-300 border border-purple-500/40"
                : "bg-gray-800 hover:bg-gray-700"
            }`}>
            <Calendar className="w-4 h-4" />
            {dateFrom || dateTo ? `${dateFrom || "Any"} → ${dateTo || "Any"}` : "Date Range"}
          </button>
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(""); setDateTo(""); setShowDateRange(false); }}
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all">
              <X className="w-3 h-3" /> Clear
            </button>
          )}
        </div>

        {showDateRange && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
            className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">From Date</label>
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">To Date</label>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
            </div>
          </motion.div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
        <h3 className="text-xl font-semibold mb-6">Transaction History</h3>

        {loading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 text-purple-400 animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <ArrowLeftRight className="w-12 h-12 text-gray-700 mb-4" />
            <p className="text-gray-400 font-medium mb-1">{transactions.length === 0 ? "No transactions yet" : "No results found"}</p>
            {transactions.length === 0 && (
              <button onClick={() => setShowModal(true)} className="mt-4 text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-2">
                <Plus className="w-4 h-4" /> Add your first transaction
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Description</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Category</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Wallet</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Date</th>
                  <th className="text-right text-sm font-medium text-gray-400 pb-3">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/30 transition-all cursor-pointer">
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${t.type === "income" ? "bg-green-600/20" : t.type === "transfer" ? "bg-blue-600/20" : "bg-red-600/20"}`}>
                          {t.type === "income" ? <TrendingUp className="w-5 h-5 text-green-400" /> : <TrendingDown className="w-5 h-5 text-red-400" />}
                        </div>
                        <span className="font-medium">{t.name}</span>
                      </div>
                    </td>
                    <td className="text-gray-400 text-sm">{t.categories?.name ?? "—"}</td>
                    <td className="text-gray-400 text-sm">{t.wallets?.name ?? "—"}</td>
                    <td className="text-gray-400 text-sm">{t.date}</td>
                    <td className={`text-right font-semibold ${t.type === "income" ? "text-green-400" : "text-red-400"}`}>
                      {Number(t.amount) > 0 ? "+" : ""}${Math.abs(Number(t.amount)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {showModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="bg-[#0A0A0A] border border-purple-500/30 rounded-3xl p-8 w-full max-w-md shadow-2xl">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold">Add Transaction</h2>
                  <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white"><X className="w-6 h-6" /></button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Description *</label>
                    <input type="text" placeholder="e.g. Salary Deposit" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Amount *</label>
                      <input type="number" placeholder="0.00" min="0" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Type *</label>
                      <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as TxType }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                        <option value="income">Income</option>
                        <option value="expense">Expense</option>
                        <option value="transfer">Transfer</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Wallet *</label>
                    <select value={form.walletId} onChange={e => setForm(f => ({ ...f, walletId: e.target.value }))}
                      className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                      <option value="">Select wallet</option>
                      {wallets.map(w => <option key={w.id} value={w.id} className="bg-gray-900">{w.name}</option>)}
                    </select>
                    {wallets.length === 0 && <p className="text-xs text-yellow-400 mt-1">No wallets found — add one on the Wallets page first.</p>}
                  </div>
                  {form.type !== "income" && (
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Category</label>
                      <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                        {CATEGORIES.filter(c => c !== "Income").map(c => <option key={c} value={c} className="bg-gray-900">{c}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Date</label>
                      <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Notes</label>
                      <input type="text" placeholder="Optional" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button onClick={() => setShowModal(false)} className="flex-1 bg-gray-800 hover:bg-gray-700 rounded-2xl py-3 font-semibold transition-all">Cancel</button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleAdd}
                    disabled={!form.name.trim() || form.amount === "" || !form.walletId || saving}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-2xl py-3 font-semibold transition-all flex items-center justify-center gap-2">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {saving ? "Saving…" : "Add Transaction"}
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
