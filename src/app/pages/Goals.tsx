import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Target, Plus, Calendar, TrendingUp, CheckCircle2, X, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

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
}

const COLORS = [
  { label: "Purple", value: "from-purple-600 to-purple-400" },
  { label: "Blue",   value: "from-blue-600 to-blue-400" },
  { label: "Green",  value: "from-green-600 to-green-400" },
  { label: "Yellow", value: "from-yellow-600 to-yellow-400" },
  { label: "Pink",   value: "from-pink-600 to-pink-400" },
  { label: "Red",    value: "from-red-600 to-red-400" },
];
const CATEGORIES = ["Savings", "Travel", "Tech", "Auto", "Home", "Health", "Education", "Other"];
const EMPTY_FORM = { name: "", target: "", current: "0", deadline: "", category: "Savings", icon: "🎯", color: COLORS[0].value };

export default function Goals() {
  const [goals, setGoals] = useState<GoalRow[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { fetchGoals(); }, []);

  const fetchGoals = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("goals").select("*").eq("status", "active").order("created_at");
    if (data) setGoals(data);
    if (error) setError(error.message);
    setLoading(false);
  };

  const totalSaved  = goals.reduce((s, g) => s + Number(g.current_amount), 0);
  const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount), 0);

  const handleAdd = async () => {
    if (!form.name.trim() || !form.target) return;
    setSaving(true);
    setError("");
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) { setError("Not authenticated. Please sign in again."); setSaving(false); return; }
    const { data, error } = await supabase.from("goals").insert({
      user_id: userId,
      name: form.name.trim(),
      target_amount: parseFloat(form.target),
      current_amount: parseFloat(form.current) || 0,
      deadline: form.deadline || null,
      category: form.category,
      icon: form.icon.trim() || "🎯",
      color: form.color,
      status: "active",
    }).select().single();
    setSaving(false);
    if (error) { setError(error.message); return; }
    if (data) setGoals(prev => [...prev, data]);
    setForm(EMPTY_FORM);
    setShowModal(false);
  };

  const handleRemove = async (id: string) => {
    const { error } = await supabase.from("goals").update({ status: "paused" }).eq("id", id);
    if (!error) setGoals(prev => prev.filter(g => g.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Financial Goals</h1>
          <p className="text-gray-400">Track and achieve your savings goals</p>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowModal(true)}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl px-6 py-3 font-semibold flex items-center gap-2 w-fit">
          <Plus className="w-5 h-5" /> Add Goal
        </motion.button>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3 text-red-400 text-sm">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Total Goals",   value: goals.length.toString(),            sub: "Active goals",       border: "border-purple-500/20", textColor: "", icon: Target },
          { label: "Total Saved",   value: `$${totalSaved.toLocaleString()}`,  sub: "Across all goals",   border: "border-green-500/20",  textColor: "text-green-400", icon: TrendingUp },
          { label: "Target Amount", value: `$${totalTarget.toLocaleString()}`, sub: `$${(totalTarget - totalSaved).toLocaleString()} remaining`, border: "border-blue-500/20", textColor: "", icon: Target },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className={`bg-gray-900/60 backdrop-blur-xl border ${s.border} rounded-3xl p-6`}>
              <div className="flex items-center justify-between mb-2"><p className="text-gray-400">{s.label}</p><Icon className="w-5 h-5 text-gray-400" /></div>
              <p className={`text-3xl font-bold ${s.textColor}`}>{s.value}</p>
              <p className="text-sm text-gray-400 mt-1">{s.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 text-purple-400 animate-spin" /></div>
      ) : goals.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 bg-gray-900/40 rounded-3xl border border-dashed border-purple-500/30">
          <Target className="w-14 h-14 text-gray-700 mb-4" />
          <p className="text-gray-400 text-lg font-medium mb-2">No goals yet</p>
          <p className="text-gray-500 text-sm mb-6">Set a goal to start saving with purpose</p>
          <button onClick={() => setShowModal(true)} className="text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add your first goal
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {goals.map((goal, index) => {
            const progress = Math.min((Number(goal.current_amount) / Number(goal.target_amount)) * 100, 100);
            const remaining = Number(goal.target_amount) - Number(goal.current_amount);
            const isNearlyComplete = progress >= 80;
            return (
              <motion.div key={goal.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
                className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6 hover:border-purple-500/40 transition-all">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className={`w-16 h-16 bg-gradient-to-br ${goal.color} rounded-2xl flex items-center justify-center text-3xl`}>{goal.icon}</div>
                    <div>
                      <h3 className="text-xl font-semibold mb-1">{goal.name}</h3>
                      <p className="text-sm text-gray-400">{goal.category}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isNearlyComplete && (
                      <div className="bg-green-600/20 rounded-full px-3 py-1 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-green-400" />
                        <span className="text-xs text-green-400 font-semibold">Almost there!</span>
                      </div>
                    )}
                    <button onClick={() => handleRemove(goal.id)} className="text-gray-600 hover:text-red-400 transition-colors"><X className="w-5 h-5" /></button>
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

                <div className="flex items-center justify-between mb-6 pb-6 border-b border-gray-800">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Remaining</p>
                    <p className="text-lg font-semibold">${remaining.toLocaleString()}</p>
                  </div>
                  {goal.deadline && (
                    <div className="text-right">
                      <p className="text-sm text-gray-400 mb-1">Deadline</p>
                      <p className="text-sm font-semibold flex items-center gap-1"><Calendar className="w-4 h-4" /> {goal.deadline}</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button className={`flex-1 bg-gradient-to-r ${goal.color} hover:opacity-90 rounded-xl py-2.5 text-sm font-semibold transition-all`}>Add Funds</button>
                  <button className="flex-1 bg-gray-800 hover:bg-gray-700 rounded-xl py-2.5 text-sm font-semibold transition-all">View Details</button>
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
              <div className="bg-[#0A0A0A] border border-purple-500/30 rounded-3xl p-8 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold">Add Goal</h2>
                  <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white"><X className="w-6 h-6" /></button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Goal Name *</label>
                    <input type="text" placeholder="e.g. Emergency Fund" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Target Amount *</label>
                      <input type="number" placeholder="0.00" min="0" value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Already Saved</label>
                      <input type="number" placeholder="0.00" min="0" value={form.current} onChange={e => setForm(f => ({ ...f, current: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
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
                      <input type="text" placeholder="🎯" value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Color</label>
                      <select value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                        className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                        {COLORS.map(c => <option key={c.value} value={c.value} className="bg-gray-900">{c.label}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button onClick={() => setShowModal(false)} className="flex-1 bg-gray-800 hover:bg-gray-700 rounded-2xl py-3 font-semibold transition-all">Cancel</button>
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
