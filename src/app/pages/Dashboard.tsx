import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { TrendingUp, TrendingDown, Wallet, Target, Sparkles, ArrowRight, PiggyBank, Loader2, Database, CreditCard } from "lucide-react";
import { AreaChart, Area, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { supabase } from "@/lib/supabase";
import { Emoji } from "@/app/components/Emoji";
import { seedDemoData } from "@/lib/seedDemoData"
import { seedFromDataset } from "@/lib/seedFromDataset";

interface TxRow {
  id: string;
  name: string;
  amount: number;
  type: "income" | "expense" | "transfer";
  date: string;
  categories: { name: string; color: string; icon: string | null } | null;
}

interface GoalRow {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  icon: string;
  color: string;
}

const fmt = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
const pctChange = (curr: number, prev: number) => (prev === 0 ? (curr === 0 ? 0 : 100) : ((curr - prev) / prev) * 100);

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0A0A0A] border border-purple-500/30 rounded-xl px-4 py-3 shadow-xl">
      {label && <p className="text-gray-400 text-xs mb-1">{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-sm font-semibold" style={{ color: p.color || p.payload?.color || p.fill }}>
          {p.name}: {fmt(Number(p.value))}
        </p>
      ))}
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;
  const color = score >= 70 ? "#34D399" : score >= 40 ? "#FBBF24" : "#F87171";
  return (
    <div className="relative w-16 h-16 shrink-0">
      <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="#1F2937" strokeWidth="6" />
        <circle cx="32" cy="32" r={radius} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset} style={{ transition: "stroke-dashoffset 1s ease-out" }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-sm font-bold">{score}</div>
    </div>
  );
}

export default function Dashboard() {
  const [wallets, setWallets] = useState<{ balance: number }[]>([]);
  const [investments, setInvestments] = useState<{ value: number }[]>([]);
  const [transactions, setTransactions] = useState<TxRow[]>([]);
  const [goals, setGoals] = useState<GoalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [w, inv, tx, g] = await Promise.all([
      supabase.from("wallets").select("balance"),
      supabase.from("investments").select("value"),
      supabase.from("transactions").select("id, name, amount, type, date, categories(name, color, icon)").order("date", { ascending: false }).limit(200),
      supabase.from("goals").select("id, name, target_amount, current_amount, icon, color").eq("status", "active").order("created_at").limit(4),
    ]);
    if (w.data) setWallets(w.data);
    if (inv.data) setInvestments(inv.data);
    if (tx.data) setTransactions(tx.data as unknown as TxRow[]);
    if (g.data) setGoals(g.data);
    setLoading(false);
  };

  const [seedingDataset, setSeedingDataset] = useState(false);

  const handleSeedDemo = async () => {
    setSeeding(true);
    setSeedMsg(null);
    const result = await seedDemoData();
    if (result.ok) {
      setSeedMsg({ ok: true, text: 'Demo data loaded! Refreshing…' });
      await fetchData();
    } else {
      setSeedMsg({ ok: false, text: result.error ?? 'Something went wrong.' });
    }
    setSeeding(false);
  };

  const handleSeedDataset = async () => {
    setSeedingDataset(true);
    setSeedMsg(null);
    const result = await seedFromDataset();
    if (result.ok) {
      setSeedMsg({ ok: true, text: 'Dataset profile loaded (Sarah Mitchell · Visa/BofA/Chase)! Refreshing…' });
      await fetchData();
    } else {
      setSeedMsg({ ok: false, text: result.error ?? 'Something went wrong.' });
    }
    setSeedingDataset(false);
  };

  const isEmpty = !loading && wallets.length === 0 && transactions.length === 0;

  const netWorth = wallets.reduce((s, w) => s + Number(w.balance), 0) + investments.reduce((s, i) => s + Number(i.value), 0);

  const now = new Date();
  const thisMonthKey = monthKey(now);
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = monthKey(lastMonthDate);

  let monthlyIncome = 0, monthlyExpense = 0, lastIncome = 0, lastExpense = 0;
  transactions.forEach(t => {
    const key = monthKey(new Date(t.date));
    const amt = Math.abs(Number(t.amount));
    if (key === thisMonthKey) {
      if (t.type === "income") monthlyIncome += amt;
      else if (t.type === "expense") monthlyExpense += amt;
    } else if (key === lastMonthKey) {
      if (t.type === "income") lastIncome += amt;
      else if (t.type === "expense") lastExpense += amt;
    }
  });
  const monthlySavings = monthlyIncome - monthlyExpense;
  const savingsRate = monthlyIncome > 0 ? monthlySavings / monthlyIncome : 0;
  const financialScore = Math.max(0, Math.min(100, Math.round(50 + savingsRate * 100)));
  const incomeChange = pctChange(monthlyIncome, lastIncome);
  const expenseChange = pctChange(monthlyExpense, lastExpense);

  const cashFlowData = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const key = monthKey(d);
    const monthTx = transactions.filter(t => monthKey(new Date(t.date)) === key);
    return {
      month: d.toLocaleDateString(undefined, { month: "short" }),
      income: monthTx.filter(t => t.type === "income").reduce((s, t) => s + Math.abs(Number(t.amount)), 0),
      expense: monthTx.filter(t => t.type === "expense").reduce((s, t) => s + Math.abs(Number(t.amount)), 0),
    };
  });
  const hasCashFlow = cashFlowData.some(m => m.income > 0 || m.expense > 0);

  const expenseByCategory = Object.values(
    transactions
      .filter(t => t.type === "expense")
      .reduce<Record<string, { name: string; value: number; color: string }>>((acc, t) => {
        const name = t.categories?.name ?? "Uncategorized";
        const color = t.categories?.color ?? "#6B7280";
        if (!acc[name]) acc[name] = { name, value: 0, color };
        acc[name].value += Math.abs(Number(t.amount));
        return acc;
      }, {})
  ).sort((a, b) => b.value - a.value);
  const totalExpenseAllTime = expenseByCategory.reduce((s, c) => s + c.value, 0);

  const stats = [
    { label: "Net Worth", value: fmt(netWorth), icon: Wallet, color: "purple", sub: `${wallets.length + investments.length} accounts & holdings` },
    { label: "Monthly Income", value: fmt(monthlyIncome), icon: TrendingUp, color: "blue", change: incomeChange, good: incomeChange >= 0 },
    { label: "Monthly Expense", value: fmt(monthlyExpense), icon: TrendingDown, color: "red", change: expenseChange, good: expenseChange <= 0 },
    { label: "Monthly Savings", value: fmt(monthlySavings), icon: PiggyBank, color: "green", sub: `${(savingsRate * 100).toFixed(0)}% of income saved` },
  ];

  const borderMap: Record<string, string> = {
    purple: "border-purple-500/20 hover:border-purple-500/40 hover:shadow-purple-500/20",
    blue: "border-blue-500/20 hover:border-blue-500/40 hover:shadow-blue-500/20",
    green: "border-green-500/20 hover:border-green-500/40 hover:shadow-green-500/20",
    red: "border-red-500/20 hover:border-red-500/40 hover:shadow-red-500/20",
    yellow: "border-yellow-500/20 hover:border-yellow-500/40 hover:shadow-yellow-500/20",
  };
  const iconMap: Record<string, string> = {
    purple: "bg-purple-600/20 text-purple-400",
    blue: "bg-blue-600/20 text-blue-400",
    green: "bg-green-600/20 text-green-400",
    red: "bg-red-600/20 text-red-400",
    yellow: "bg-yellow-600/20 text-yellow-400",
  };

  if (loading) {
    return <div className="flex items-center justify-center py-32"><Loader2 className="w-8 h-8 text-purple-400 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Empty-state banner — two dataset choices */}
      {isEmpty && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-purple-600/10 to-blue-600/10 border border-purple-500/20 rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-600/30 rounded-2xl flex items-center justify-center shrink-0">
              <Database className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="font-semibold">Your dashboard is empty — pick a dataset to load</p>
              <p className="text-sm text-gray-400">All data stays private to your account (Row-Level Security).</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* Option 1 — Generic demo */}
            <div className="bg-gray-900/50 border border-purple-500/20 rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-blue-600/20 rounded-xl flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <p className="font-semibold text-sm">Generic Demo Profile</p>
                  <p className="text-xs text-gray-500">Chase / Wells Fargo / Ally — fictional user</p>
                </div>
              </div>
              <ul className="text-xs text-gray-400 space-y-1 pl-1">
                <li>· 6 wallets (3 bank + 3 credit cards)</li>
                <li>· 150+ transactions over 6 months</li>
                <li>· 6 investments · 4 goals</li>
              </ul>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={handleSeedDemo} disabled={seeding || seedingDataset}
                className="mt-auto bg-blue-600/80 hover:bg-blue-600 disabled:opacity-50 rounded-xl px-4 py-2.5 text-sm font-semibold flex items-center justify-center gap-2">
                {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                {seeding ? 'Loading…' : 'Load Demo Data'}
              </motion.button>
            </div>

            {/* Option 2 — Real dataset (cards_data + users_data) */}
            <div className="bg-gray-900/50 border border-purple-500/20 rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-purple-600/20 rounded-xl flex items-center justify-center shrink-0">
                  <CreditCard className="w-4 h-4 text-purple-400" />
                </div>
                <div>
                  <p className="font-semibold text-sm">Real Dataset Profile</p>
                  <p className="text-xs text-gray-500">Client #825 from your CSV — Visa / BofA / Chase</p>
                </div>
              </div>
              <ul className="text-xs text-gray-400 space-y-1 pl-1">
                <li>· Age 53 · Income $59,696 · Score 787</li>
                <li>· 4 wallets mapped from <code className="text-purple-400">cards_data.csv</code></li>
                <li>· 130+ real-pattern transactions · 4 goals</li>
              </ul>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={handleSeedDataset} disabled={seeding || seedingDataset}
                className="mt-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-50 rounded-xl px-4 py-2.5 text-sm font-semibold flex items-center justify-center gap-2">
                {seedingDataset ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                {seedingDataset ? 'Importing dataset…' : 'Load Dataset Profile'}
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}

      {seedMsg && (
        <div className={`rounded-2xl px-5 py-3 text-sm font-medium border ${seedMsg.ok ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
          {seedMsg.text}
        </div>
      )}

      {/* Hero */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-700 via-purple-600 to-blue-600 p-8 shadow-2xl"
        style={{ boxShadow: "0 0 100px rgba(139, 92, 246, 0.25)" }}>
        <motion.div className="absolute -top-20 -right-20 w-72 h-72 bg-white/10 rounded-full blur-3xl"
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} />
        <motion.div className="absolute -bottom-24 -left-10 w-72 h-72 bg-blue-300/10 rounded-full blur-3xl"
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.2, 0.4, 0.2] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
          <div>
            <p className="text-purple-100/90 mb-1 flex items-center gap-2"><Sparkles className="w-4 h-4" /> Welcome back</p>
            <h1 className="text-4xl font-bold mb-3">Your Financial Universe</h1>
            <p className="text-purple-100/80 max-w-md">A live snapshot of your net worth, cash flow, and goals — all in one place.</p>
          </div>
          <div className="text-left lg:text-right">
            <p className="text-purple-100/90 mb-1">Total Net Worth</p>
            <h2 className="text-5xl font-bold tracking-tight">{fmt(netWorth)}</h2>
            <p className="text-purple-100/70 text-sm mt-2">{wallets.length} wallet{wallets.length !== 1 ? "s" : ""} • {investments.length} investment{investments.length !== 1 ? "s" : ""}</p>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className={`bg-gray-900/60 backdrop-blur-xl border ${borderMap[stat.color]} rounded-3xl p-6 transition-all shadow-lg`}>
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 ${iconMap[stat.color]} rounded-2xl flex items-center justify-center`}>
                  <Icon className="w-6 h-6" />
                </div>
                {"change" in stat && stat.change !== undefined && (
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1 ${stat.good ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                    {stat.change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {Math.abs(stat.change).toFixed(0)}%
                  </span>
                )}
              </div>
              <h3 className="text-gray-400 text-sm mb-1">{stat.label}</h3>
              <p className="text-3xl font-bold">{stat.value}</p>
              {"sub" in stat && stat.sub && <p className="text-xs text-gray-500 mt-1">{stat.sub}</p>}
            </motion.div>
          );
        })}
      </div>

      {/* Cash Flow + AI */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
          className="lg:col-span-2 min-w-0 bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6 overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-semibold mb-1">Income vs Expense</h3>
              <p className="text-gray-400 text-sm">Last 6 months overview</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-purple-500 rounded-full" /><span className="text-sm text-gray-400">Income</span></div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-pink-500 rounded-full" /><span className="text-sm text-gray-400">Expense</span></div>
            </div>
          </div>
          {hasCashFlow ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={cashFlowData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A855F7" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#A855F7" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EC4899" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#EC4899" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                <XAxis dataKey="month" stroke="#6B7280" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#6B7280" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="income" name="Income" stroke="#A855F7" strokeWidth={2} fill="url(#incomeGradient)" />
                <Area type="monotone" dataKey="expense" name="Expense" stroke="#EC4899" strokeWidth={2} fill="url(#expenseGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px]">
              <div className="text-center">
                <TrendingUp className="w-12 h-12 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500">Add transactions to see your cash flow chart</p>
              </div>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
          className="bg-gradient-to-br from-purple-600/20 to-blue-600/20 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-purple-600 rounded-2xl flex items-center justify-center"><Sparkles className="w-6 h-6" /></div>
            <div>
              <h3 className="text-lg font-semibold">AI Advisor</h3>
              <p className="text-xs text-gray-300">Personalized insights</p>
            </div>
          </div>
          <div className="space-y-3 mb-6 flex-1">
            <div className="bg-black/30 rounded-2xl p-4 border border-purple-500/20 flex items-center gap-4">
              <ScoreRing score={financialScore} />
              <div>
                <p className="text-sm font-semibold mb-1">Financial Score</p>
                <p className="text-xs text-gray-400">
                  {financialScore >= 70 ? "You're in great shape — keep it up!" : financialScore >= 40 ? "Steady — small tweaks can boost your score." : "Let's work on building healthier habits."}
                </p>
              </div>
            </div>
            <div className="bg-black/30 rounded-2xl p-4 border border-purple-500/20">
              <p className="text-sm text-gray-400">
                {monthlyIncome === 0 && monthlyExpense === 0
                  ? "Add your wallets, transactions, and goals to unlock AI-powered financial insights tailored to you."
                  : monthlySavings >= 0
                  ? `You saved ${fmt(monthlySavings)} this month — that's ${(savingsRate * 100).toFixed(0)}% of your income. Nice work!`
                  : `You spent ${fmt(Math.abs(monthlySavings))} more than you earned this month. Let's find ways to trim expenses.`}
              </p>
            </div>
          </div>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl py-3 font-semibold flex items-center justify-center gap-2 transition-all">
            Ask AI Advisor <ArrowRight className="w-4 h-4" />
          </motion.button>
        </motion.div>
      </div>

      {/* Breakdown + Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
          className="min-w-0 bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6 overflow-hidden">
          <div className="flex items-center justify-between mb-6 gap-3">
            <h3 className="text-xl font-semibold">Expense Breakdown</h3>
            <span className="text-xs text-gray-500 text-right shrink-0">All time • {fmt(totalExpenseAllTime)} spent</span>
          </div>
          {expenseByCategory.length > 0 ? (
            <div className="flex flex-col lg:flex-row lg:items-center gap-6 min-w-0">
              <div className="w-full lg:w-1/2 min-w-0 h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={expenseByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}>
                      {expenseByCategory.map((c, i) => <Cell key={i} fill={c.color} stroke="none" />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full lg:w-1/2 min-w-0 space-y-3">
                {expenseByCategory.slice(0, 6).map((c, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                      <span className="text-gray-300 truncate">{c.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold">{fmt(c.value)}</span>
                      <span className="text-gray-500 text-xs w-10 text-right">{totalExpenseAllTime > 0 ? Math.round((c.value / totalExpenseAllTime) * 100) : 0}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px]">
              <div className="text-center">
                <TrendingDown className="w-10 h-10 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No expense transactions yet</p>
              </div>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold">Goal Progress</h3>
            <Target className="w-5 h-5 text-purple-400" />
          </div>
          {goals.length > 0 ? (
            <div className="space-y-5">
              {goals.map(g => {
                const pct = Number(g.target_amount) > 0 ? Math.min(100, (Number(g.current_amount) / Number(g.target_amount)) * 100) : 0;
                return (
                  <div key={g.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Emoji emoji={g.icon} size={20} />
                        <span className="font-medium text-sm">{g.name}</span>
                      </div>
                      <span className="text-xs text-gray-400">{fmt(Number(g.current_amount))} / {fmt(Number(g.target_amount))}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, delay: 0.3 }}
                        className={`h-full bg-gradient-to-r ${g.color}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px]">
              <div className="text-center">
                <Target className="w-10 h-10 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No goals yet — add one on the Goals page</p>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Recent Transactions */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xl font-semibold">Recent Transactions</h3>
          <a href="/transactions" className="text-purple-400 hover:text-purple-300 text-sm font-semibold flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </a>
        </div>
        {transactions.length > 0 ? (
          <div className="divide-y divide-gray-800">
            {transactions.slice(0, 5).map((t, i) => (
              <motion.div key={t.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                className="flex items-center justify-between py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${t.categories?.color ?? "#6B7280"}26` }}>
                    <Emoji emoji={t.categories?.icon || (t.type === "income" ? "💰" : t.type === "transfer" ? "🔁" : "💸")} size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.categories?.name ?? "Uncategorized"} • {new Date(t.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>
                  </div>
                </div>
                <p className={`font-semibold shrink-0 ${t.type === "income" ? "text-green-400" : t.type === "expense" ? "text-red-400" : "text-gray-300"}`}>
                  {t.type === "income" ? "+" : t.type === "expense" ? "-" : ""}{fmt(Math.abs(Number(t.amount)))}
                </p>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Wallet className="w-10 h-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500">No transactions yet — add one on the Transactions page</p>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
