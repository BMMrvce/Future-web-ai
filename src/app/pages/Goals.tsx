import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Target, Plus, Calendar, TrendingUp, CheckCircle2, X,
  Loader2, Copy, Check, Gift, Sparkles, Trophy,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Emoji } from "@/app/components/Emoji";

interface Wallet { id: string; name: string; }

interface GoalRow {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  category: string | null;
  icon: string;
  color: string;
  status: string;
  coupon_type: string | null;
}

interface Coupon {
  code: string;
  reward: string;
  expiry: string;
  store: StoreConfig;
  goal: GoalRow;
}

interface StoreConfig {
  name: string;
  emoji: string;
  gradient: string;
  border: string;
  textColor: string;
  codeBg: string;
  reward: string;
  prefix: string;
}

const STORES: Record<string, StoreConfig> = {
  Amazon:     { name: "Amazon",      emoji: "🛒", gradient: "from-[#FF9900] to-[#FF6600]",   border: "border-[#FF9900]/50", textColor: "text-[#FF9900]", codeBg: "bg-[#232F3E]",     reward: "10% off on your next Amazon order",         prefix: "AMZ" },
  Flipkart:   { name: "Flipkart",    emoji: "🛍️", gradient: "from-[#2874F0] to-[#0055C7]",   border: "border-[#2874F0]/50", textColor: "text-[#2874F0]", codeBg: "bg-[#172337]",     reward: "₹500 off on orders above ₹2000",            prefix: "FK"  },
  Apple:      { name: "Apple Store", emoji: "🍎", gradient: "from-gray-500 to-gray-300",      border: "border-gray-400/50",  textColor: "text-gray-200",  codeBg: "bg-gray-900",      reward: "5% cashback on Apple products",              prefix: "APL" },
  MakeMyTrip: { name: "MakeMyTrip",  emoji: "✈️", gradient: "from-[#E74C3C] to-[#F39C12]",   border: "border-red-500/50",   textColor: "text-red-400",   codeBg: "bg-[#1A0A0A]",     reward: "₹1,000 off on flights & hotels",            prefix: "MMT" },
  Swiggy:     { name: "Swiggy",      emoji: "🍔", gradient: "from-[#FC8019] to-[#E67E22]",   border: "border-orange-500/50",textColor: "text-orange-400",codeBg: "bg-[#1A0F00]",     reward: "30% off on your next 3 Swiggy orders",      prefix: "SWG" },
  Zomato:     { name: "Zomato",      emoji: "🍕", gradient: "from-[#CB202D] to-[#A91D28]",   border: "border-red-600/50",   textColor: "text-red-400",   codeBg: "bg-[#1A0205]",     reward: "₹200 off on your next Zomato order",        prefix: "ZMT" },
  BookMyShow: { name: "BookMyShow",  emoji: "🎬", gradient: "from-[#E4001B] to-[#AA003D]",   border: "border-red-700/50",   textColor: "text-red-400",   codeBg: "bg-[#1A0009]",     reward: "Buy 2 Get 1 free on movie tickets",         prefix: "BMS" },
  Myntra:     { name: "Myntra",      emoji: "👗", gradient: "from-[#FF3F6C] to-[#D4145A]",   border: "border-pink-500/50",  textColor: "text-pink-400",  codeBg: "bg-[#1A0010]",     reward: "20% off on fashion & accessories",          prefix: "MYN" },
  Uber:       { name: "Uber",        emoji: "🚗", gradient: "from-gray-700 to-gray-900",      border: "border-gray-600/50",  textColor: "text-gray-300",  codeBg: "bg-gray-900",      reward: "3 free rides up to ₹150 each",              prefix: "UBR" },
  Nykaa:      { name: "Nykaa",       emoji: "💄", gradient: "from-[#FC2779] to-[#A0155A]",   border: "border-pink-600/50",  textColor: "text-pink-400",  codeBg: "bg-[#1A0013]",     reward: "15% off on beauty & skincare products",     prefix: "NYK" },
  Meesho:     { name: "Meesho",      emoji: "🏷️", gradient: "from-[#9B2CFA] to-[#6B21A8]",  border: "border-purple-500/50",textColor: "text-purple-400",codeBg: "bg-[#0D0018]",     reward: "Extra ₹300 off on your next Meesho order",  prefix: "MSH" },
  Generic:    { name: "Reward",      emoji: "🎁", gradient: "from-purple-600 to-blue-600",    border: "border-purple-500/50",textColor: "text-purple-400",codeBg: "bg-gray-900",      reward: "Special reward for achieving your goal",     prefix: "GOAL"},
};

const STORE_NAMES = Object.keys(STORES);

const COLORS = [
  { label: "Purple", value: "from-purple-600 to-purple-400" },
  { label: "Blue",   value: "from-blue-600 to-blue-400" },
  { label: "Green",  value: "from-green-600 to-green-400" },
  { label: "Yellow", value: "from-yellow-600 to-yellow-400" },
  { label: "Pink",   value: "from-pink-600 to-pink-400" },
  { label: "Red",    value: "from-red-600 to-red-400" },
];
const CATEGORIES = ["Savings", "Travel", "Tech", "Auto", "Home", "Health", "Education", "Other"];
const EMPTY_FORM = {
  name: "", target: "", current: "0", deadline: "",
  category: "Savings", icon: "🎯", color: COLORS[0].value, couponType: "Amazon",
};

function buildCoupon(goal: GoalRow): Coupon {
  const storeKey = goal.coupon_type ?? "Generic";
  const store = STORES[storeKey] ?? STORES.Generic;
  const suffix = goal.id.replace(/-/g, "").slice(0, 6).toUpperCase();
  const code = `${store.prefix}-${suffix}`;
  const expiry = new Date();
  expiry.setMonth(expiry.getMonth() + 3);
  return {
    code,
    reward: store.reward,
    expiry: expiry.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
    store,
    goal,
  };
}

function CouponCard({ c, onCopy, copied }: { c: Coupon; onCopy: (code: string) => void; copied: boolean }) {
  const { store } = c;
  return (
    <div className={`relative border-2 border-dashed ${store.border} rounded-2xl p-5`}>
      {/* Punch holes */}
      <div className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#0A0A0A] border border-gray-700" />
      <div className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#0A0A0A] border border-gray-700" />

      {/* Store header */}
      <div className="flex items-center gap-2 mb-3">
        <div className={`bg-gradient-to-r ${store.gradient} rounded-lg px-3 py-1 flex items-center gap-1.5`}>
          <span className="text-sm">{store.emoji}</span>
          <span className="text-xs font-bold text-white tracking-wide">{store.name.toUpperCase()}</span>
        </div>
        <span className={`text-xs font-semibold ${store.textColor} uppercase tracking-wider`}>Coupon</span>
      </div>

      <p className="text-sm text-gray-200 mb-4">{c.reward}</p>

      <div className="flex items-center gap-3">
        <code className={`flex-1 ${store.codeBg} border ${store.border} rounded-xl px-4 py-3 ${store.textColor} font-mono font-bold tracking-[0.2em] text-base text-center`}>
          {c.code}
        </code>
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => onCopy(c.code)}
          className={`p-3 border ${store.border} rounded-xl ${store.textColor} transition-all hover:opacity-80`}>
          {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
        </motion.button>
      </div>
      <p className="text-xs text-gray-500 mt-3 text-center">Valid until {c.expiry}</p>
    </div>
  );
}

export default function Goals() {
  const [goals,     setGoals]     = useState<GoalRow[]>([]);
  const [completed, setCompleted] = useState<GoalRow[]>([]);
  const [wallets,   setWallets]   = useState<Wallet[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form,      setForm]      = useState(EMPTY_FORM);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState("");

  const [fundsGoal,     setFundsGoal]     = useState<GoalRow | null>(null);
  const [addAmount,     setAddAmount]     = useState("");
  const [fundsWalletId, setFundsWalletId] = useState("");
  const [addingFunds,   setAddingFunds]   = useState(false);
  const [fundsError,    setFundsError]    = useState("");

  const [coupon,   setCoupon]   = useState<Coupon | null>(null);
  const [copied,   setCopied]   = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => { fetchGoals(); }, []);

  async function fetchGoals() {
    setLoading(true);
    const [activeRes, doneRes, walletRes] = await Promise.all([
      supabase.from("goals").select("*").eq("status", "active").order("created_at"),
      supabase.from("goals").select("*").eq("status", "completed").order("updated_at", { ascending: false }),
      supabase.from("wallets").select("id, name").order("name"),
    ]);
    if (activeRes.data) setGoals(activeRes.data);
    if (doneRes.data)   setCompleted(doneRes.data);
    if (walletRes.data) { setWallets(walletRes.data); setFundsWalletId(walletRes.data[0]?.id ?? ""); }
    if (activeRes.error) setError(activeRes.error.message);
    setLoading(false);
  }

  async function handleAdd() {
    if (!form.name.trim() || !form.target) return;
    setSaving(true);
    setError("");
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) { setError("Not authenticated."); setSaving(false); return; }
    const { data, error } = await supabase.from("goals").insert({
      user_id:        userId,
      name:           form.name.trim(),
      target_amount:  parseFloat(form.target),
      current_amount: parseFloat(form.current) || 0,
      deadline:       form.deadline || null,
      category:       form.category,
      icon:           form.icon.trim() || "🎯",
      color:          form.color,
      status:         "active",
      coupon_type:    form.couponType,
    }).select().single();
    setSaving(false);
    if (error) { setError(error.message); return; }
    if (data) setGoals(prev => [...prev, data]);
    setForm(EMPTY_FORM);
    setShowModal(false);
  }

  async function handleAddFunds() {
    if (!fundsGoal || !addAmount || parseFloat(addAmount) <= 0 || !fundsWalletId) return;
    setAddingFunds(true);
    setFundsError("");

    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) { setFundsError("Not authenticated."); setAddingFunds(false); return; }

    const contributed = parseFloat(addAmount);
    const newAmount   = Number(fundsGoal.current_amount) + contributed;
    const isComplete  = newAmount >= Number(fundsGoal.target_amount);

    // 1. Update goal
    const { error: goalErr } = await supabase.from("goals").update({
      current_amount: newAmount,
      ...(isComplete ? { status: "completed" } : {}),
    }).eq("id", fundsGoal.id);

    if (goalErr) { setFundsError(goalErr.message); setAddingFunds(false); return; }

    // 2. Look up Savings category (optional, best-effort)
    const { data: catData } = await supabase
      .from("categories").select("id").eq("name", "Savings").maybeSingle();

    // 3. Record transaction so it appears in the Transactions page
    await supabase.from("transactions").insert({
      user_id:     userId,
      name:        `Goal Savings: ${fundsGoal.name}`,
      amount:      -Math.abs(contributed),
      type:        "expense",
      date:        new Date().toISOString().slice(0, 10),
      wallet_id:   fundsWalletId,
      category_id: catData?.id ?? null,
      notes:       `Contribution to "${fundsGoal.name}" goal`,
    });

    const updated: GoalRow = { ...fundsGoal, current_amount: newAmount, status: isComplete ? "completed" : "active" };
    if (isComplete) {
      setGoals(prev => prev.filter(g => g.id !== fundsGoal.id));
      setCompleted(prev => [updated, ...prev]);
      setCoupon(buildCoupon(updated));
    } else {
      setGoals(prev => prev.map(g => g.id === fundsGoal.id ? updated : g));
    }
    setFundsGoal(null);
    setAddAmount("");
    setAddingFunds(false);
  }

  async function handleRemove(id: string) {
    const { error } = await supabase.from("goals").update({ status: "paused" }).eq("id", id);
    if (!error) setGoals(prev => prev.filter(g => g.id !== id));
  }

  function copyCode(code: string, id?: string) {
    navigator.clipboard.writeText(code);
    if (id) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } else {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const totalSaved = goals.reduce((s, g) => s + Number(g.current_amount), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Financial Goals</h1>
          <p className="text-gray-400">Track your goals — earn a store coupon when you hit the target</p>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowModal(true)}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl px-6 py-3 font-semibold flex items-center gap-2 w-fit">
          <Plus className="w-5 h-5" /> Add Goal
        </motion.button>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3 text-red-400 text-sm">{error}</div>}

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Active Goals",   value: goals.length.toString(),           sub: "In progress",               border: "border-purple-500/20", Icon: Target     },
          { label: "Total Saved",    value: `$${totalSaved.toLocaleString()}`, sub: "Across all active goals",   border: "border-green-500/20",  Icon: TrendingUp },
          { label: "Goals Achieved", value: completed.length.toString(),       sub: `${completed.length} coupon${completed.length !== 1 ? "s" : ""} earned`, border: "border-yellow-500/20", Icon: Trophy },
        ].map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            className={`bg-gray-900/60 backdrop-blur-xl border ${s.border} rounded-3xl p-6`}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-400">{s.label}</p>
              <s.Icon className="w-5 h-5 text-gray-400" />
            </div>
            <p className="text-3xl font-bold">{s.value}</p>
            <p className="text-sm text-gray-400 mt-1">{s.sub}</p>
          </motion.div>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 text-purple-400 animate-spin" /></div>
      ) : goals.length === 0 && completed.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 bg-gray-900/40 rounded-3xl border border-dashed border-purple-500/30">
          <Target className="w-14 h-14 text-gray-700 mb-4" />
          <p className="text-gray-400 text-lg font-medium mb-2">No goals yet</p>
          <p className="text-gray-500 text-sm mb-6">Create a goal and pick your reward store — earn a coupon when done!</p>
          <button onClick={() => setShowModal(true)} className="text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add your first goal
          </button>
        </motion.div>
      ) : (
        <>
          {goals.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {goals.map((goal, index) => {
                const progress  = Math.min((Number(goal.current_amount) / Number(goal.target_amount)) * 100, 100);
                const remaining = Number(goal.target_amount) - Number(goal.current_amount);
                const isNear    = progress >= 80;
                const store     = STORES[goal.coupon_type ?? "Generic"] ?? STORES.Generic;
                return (
                  <motion.div key={goal.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
                    className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6 hover:border-purple-500/40 transition-all">
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className={`w-16 h-16 bg-gradient-to-br ${goal.color} rounded-2xl flex items-center justify-center`}>
                          <Emoji emoji={goal.icon} size={32} />
                        </div>
                        <div>
                          <h3 className="text-xl font-semibold mb-1">{goal.name}</h3>
                          <p className="text-sm text-gray-400">{goal.category}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isNear && (
                          <div className="bg-green-600/20 rounded-full px-3 py-1 flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4 text-green-400" />
                            <span className="text-xs text-green-400 font-semibold">Almost there!</span>
                          </div>
                        )}
                        <button onClick={() => handleRemove(goal.id)} className="text-gray-600 hover:text-red-400 transition-colors">
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3 mb-6">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-400">Progress</span>
                        <span className="text-sm font-semibold">{progress.toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-3 bg-gray-800 rounded-full overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1 }}
                          className={`h-full bg-gradient-to-r ${goal.color} rounded-full`} />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">${Number(goal.current_amount).toLocaleString()}</span>
                        <span className="text-sm text-gray-400">${Number(goal.target_amount).toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-5 pb-5 border-b border-gray-800">
                      <div>
                        <p className="text-sm text-gray-400 mb-1">Remaining</p>
                        <p className="text-lg font-semibold">${remaining.toLocaleString()}</p>
                      </div>
                      {goal.deadline && (
                        <div className="text-right">
                          <p className="text-sm text-gray-400 mb-1">Deadline</p>
                          <p className="text-sm font-semibold flex items-center gap-1 justify-end">
                            <Calendar className="w-4 h-4" /> {goal.deadline}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Store reward hint */}
                    <div className={`flex items-center gap-2 mb-4 px-3 py-2 border ${store.border} rounded-xl`}>
                      <span className="text-base">{store.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-gray-400">Complete to earn</p>
                        <p className={`text-xs font-semibold ${store.textColor} truncate`}>{store.reward}</p>
                      </div>
                      <div className={`bg-gradient-to-r ${store.gradient} rounded-md px-2 py-0.5 shrink-0`}>
                        <span className="text-[10px] font-bold text-white whitespace-nowrap">{store.name.toUpperCase()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        onClick={() => { setFundsGoal(goal); setAddAmount(""); setFundsError(""); }}
                        className={`flex-1 bg-gradient-to-r ${goal.color} hover:opacity-90 rounded-xl py-2.5 text-sm font-semibold transition-all`}>
                        Add Funds
                      </motion.button>
                      <button className="flex-1 bg-gray-800 hover:bg-gray-700 rounded-xl py-2.5 text-sm font-semibold transition-all">
                        View Details
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Completed goals with store coupons */}
          {completed.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-400" /> Achieved Goals & Coupons
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {completed.map((goal, i) => {
                  const c = buildCoupon(goal);
                  return (
                    <motion.div key={goal.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                      className={`bg-gray-900/60 backdrop-blur-xl border ${c.store.border} rounded-3xl p-6`}>
                      <div className="flex items-center gap-4 mb-5">
                        <div className={`w-14 h-14 bg-gradient-to-br ${goal.color} rounded-2xl flex items-center justify-center`}>
                          <Emoji emoji={goal.icon} size={28} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-semibold truncate">{goal.name}</h3>
                            <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
                          </div>
                          <p className="text-sm text-gray-400">{goal.category} · ${Number(goal.target_amount).toLocaleString()}</p>
                        </div>
                      </div>
                      <CouponCard c={c} onCopy={(code) => copyCode(code, goal.id)} copied={copiedId === goal.id} />
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Add Funds modal */}
      <AnimatePresence>
        {fundsGoal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setFundsGoal(null)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="bg-[#0A0A0A] border border-purple-500/30 rounded-3xl p-8 w-full max-w-sm shadow-2xl">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold">Add Funds</h2>
                  <button onClick={() => setFundsGoal(null)} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
                </div>

                <div className="flex items-center gap-3 mb-4 p-3 bg-gray-900/60 rounded-2xl">
                  <div className={`w-10 h-10 bg-gradient-to-br ${fundsGoal.color} rounded-xl flex items-center justify-center`}>
                    <Emoji emoji={fundsGoal.icon} size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{fundsGoal.name}</p>
                    <p className="text-xs text-gray-400">
                      ${Number(fundsGoal.current_amount).toLocaleString()} of ${Number(fundsGoal.target_amount).toLocaleString()}
                    </p>
                  </div>
                </div>

                {(() => {
                  const store = STORES[fundsGoal.coupon_type ?? "Generic"] ?? STORES.Generic;
                  return (
                    <div className={`flex items-center gap-2 mb-5 px-3 py-2 border ${store.border} rounded-xl`}>
                      <span>{store.emoji}</span>
                      <p className={`text-xs ${store.textColor} font-medium`}>
                        Complete → earn a <span className="font-bold">{store.name}</span> coupon
                      </p>
                    </div>
                  );
                })()}

                {/* Wallet selector */}
                {wallets.length > 0 && (
                  <div className="mb-4">
                    <label className="text-sm text-gray-400 mb-2 block">Deduct from Wallet</label>
                    <select value={fundsWalletId} onChange={e => setFundsWalletId(e.target.value)}
                      className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                      {wallets.map(w => <option key={w.id} value={w.id} className="bg-gray-900">{w.name}</option>)}
                    </select>
                  </div>
                )}

                {fundsError && (
                  <div className="mb-4 bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3 text-red-400 text-sm">{fundsError}</div>
                )}

                <div className="mb-6">
                  <label className="text-sm text-gray-400 mb-2 block">Amount to Add</label>
                  <input type="number" placeholder="0.00" min="0.01" step="0.01"
                    value={addAmount} onChange={e => setAddAmount(e.target.value)}
                    className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all text-lg font-semibold"
                    autoFocus />
                  {addAmount && parseFloat(addAmount) > 0 && (
                    <p className="text-xs text-gray-400 mt-2">
                      New total: <span className="text-white font-semibold">
                        ${(Number(fundsGoal.current_amount) + parseFloat(addAmount)).toLocaleString()}
                      </span>
                      {Number(fundsGoal.current_amount) + parseFloat(addAmount) >= Number(fundsGoal.target_amount) && (
                        <span className="text-yellow-400 ml-2">🎉 Goal completed!</span>
                      )}
                    </p>
                  )}
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setFundsGoal(null)}
                    className="flex-1 bg-gray-800 hover:bg-gray-700 rounded-2xl py-3 font-semibold transition-all">
                    Cancel
                  </button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                    onClick={handleAddFunds}
                    disabled={!addAmount || parseFloat(addAmount) <= 0 || !fundsWalletId || addingFunds}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-2xl py-3 font-semibold flex items-center justify-center gap-2 transition-all">
                    {addingFunds ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
                    {addingFunds ? "Adding…" : "Add Funds"}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Coupon celebration modal */}
      <AnimatePresence>
        {coupon && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50" />
            <motion.div initial={{ opacity: 0, scale: 0.8, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }} transition={{ type: "spring", damping: 20, stiffness: 300 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className={`bg-[#0A0A0A] border ${coupon.store.border} rounded-3xl p-8 w-full max-w-md shadow-2xl text-center`}>
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1, type: "spring", damping: 15 }}
                  className={`w-20 h-20 bg-gradient-to-br ${coupon.store.gradient} rounded-3xl flex items-center justify-center mx-auto mb-4 text-3xl`}>
                  {coupon.store.emoji}
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Sparkles className={`w-5 h-5 ${coupon.store.textColor}`} />
                    <h2 className={`text-2xl font-bold ${coupon.store.textColor}`}>Goal Achieved!</h2>
                    <Sparkles className={`w-5 h-5 ${coupon.store.textColor}`} />
                  </div>
                  <p className="text-gray-300 mb-1">You completed</p>
                  <p className="text-xl font-bold mb-2">
                    <Emoji emoji={coupon.goal.icon} size={20} className="inline mr-2" />{coupon.goal.name}
                  </p>
                  <p className={`text-sm ${coupon.store.textColor} font-semibold mb-6`}>
                    Here's your {coupon.store.name} coupon 🎁
                  </p>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mb-6">
                  <CouponCard c={coupon} onCopy={(code) => copyCode(code)} copied={copied} />
                </motion.div>

                <p className="text-xs text-gray-500 mb-6">Coupon also saved in "Achieved Goals" section</p>

                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  onClick={() => { setCoupon(null); setCopied(false); }}
                  className={`w-full bg-gradient-to-r ${coupon.store.gradient} rounded-2xl py-3 font-semibold text-white transition-all`}>
                  Awesome! Keep saving 🚀
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Add Goal modal */}
      <AnimatePresence>
        {showModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="bg-[#0A0A0A] border border-purple-500/30 rounded-3xl p-8 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold">Add Goal</h2>
                  <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white"><X className="w-6 h-6" /></button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Goal Name *</label>
                    <input type="text" placeholder="e.g. Buy iPhone 16 Pro" value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Target Amount *</label>
                      <input type="number" placeholder="0.00" min="0" value={form.target}
                        onChange={e => setForm(f => ({ ...f, target: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Already Saved</label>
                      <input type="number" placeholder="0.00" min="0" value={form.current}
                        onChange={e => setForm(f => ({ ...f, current: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                  </div>

                  {/* Reward Store picker */}
                  <div>
                    <label className="text-sm text-gray-400 mb-2 flex items-center gap-1">
                      <Gift className="w-4 h-4" /> Reward Store (earn this coupon on completion)
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {STORE_NAMES.map(key => {
                        const s = STORES[key];
                        const selected = form.couponType === key;
                        return (
                          <button key={key} type="button"
                            onClick={() => setForm(f => ({ ...f, couponType: key }))}
                            className={`flex flex-col items-center gap-1.5 px-2 py-3 rounded-2xl border text-center transition-all ${
                              selected
                                ? `border-current shadow-lg`
                                : "border-gray-700/50 hover:border-gray-600 bg-gray-900/40"
                            }`}
                            style={selected ? { borderColor: "currentColor" } : {}}
                          >
                            <span className="text-xl">{s.emoji}</span>
                            <span className={`text-[10px] font-semibold leading-tight ${selected ? s.textColor : "text-gray-400"}`}>
                              {s.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {form.couponType && (
                      <p className={`text-xs mt-2 ${STORES[form.couponType]?.textColor ?? "text-gray-400"}`}>
                        Reward: {STORES[form.couponType]?.reward}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Category</label>
                      <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                        {CATEGORIES.map(c => <option key={c} value={c} className="bg-gray-900">{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Deadline</label>
                      <input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Icon (emoji)</label>
                      <input type="text" placeholder="🎯" value={form.icon}
                        onChange={e => setForm(f => ({ ...f, icon: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Card Color</label>
                      <select value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                        {COLORS.map(c => <option key={c.value} value={c.value} className="bg-gray-900">{c.label}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button onClick={() => setShowModal(false)}
                    className="flex-1 bg-gray-800 hover:bg-gray-700 rounded-2xl py-3 font-semibold transition-all">
                    Cancel
                  </button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleAdd}
                    disabled={!form.name.trim() || !form.target || saving}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-2xl py-3 font-semibold transition-all flex items-center justify-center gap-2">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {saving ? "Saving…" : "Add Goal"}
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
