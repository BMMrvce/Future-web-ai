import { useState, useEffect } from "react";
import { Navigate } from "react-router";
import { motion } from "motion/react";
import { Users, Wallet, ArrowLeftRight, Brain, Activity, Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  membership_tier: string | null;
  risk_profile: string | null;
  financial_score: number | null;
  created_at: string;
}

interface ActivityRow {
  id: string;
  action: string;
  path: string | null;
  created_at: string;
  profiles: { full_name: string | null; email: string | null } | null;
}

const fmt = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString(); };

export default function Admin() {
  const { isAdmin, loading: authLoading } = useAuth();
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactionCount, setTransactionCount] = useState(0);
  const [aiUserIds, setAiUserIds] = useState<string[]>([]);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [activeToday, setActiveToday] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAdmin) fetchData();
  }, [isAdmin]);

  const fetchData = async () => {
    setLoading(true);
    const [profilesRes, walletsRes, txRes, aiRes, activityRes, todayRes] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email, membership_tier, risk_profile, financial_score, created_at").order("created_at", { ascending: false }),
      supabase.from("wallets").select("balance"),
      supabase.from("transactions").select("id", { count: "exact", head: true }),
      supabase.from("ai_conversations").select("user_id"),
      supabase.from("activity_logs").select("id, action, path, created_at, profiles(full_name, email)").order("created_at", { ascending: false }).limit(50),
      supabase.from("activity_logs").select("user_id").gte("created_at", startOfToday()),
    ]);
    if (profilesRes.data) setProfiles(profilesRes.data);
    if (walletsRes.data) setWalletBalance(walletsRes.data.reduce((s, w) => s + Number(w.balance), 0));
    setTransactionCount(txRes.count ?? 0);
    if (aiRes.data) setAiUserIds(aiRes.data.map((r) => r.user_id));
    if (activityRes.data) setActivity(activityRes.data as unknown as ActivityRow[]);
    if (todayRes.data) setActiveToday(new Set(todayRes.data.map((r) => r.user_id)).size);
    setLoading(false);
  };

  if (!authLoading && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  if (authLoading || loading) {
    return <div className="flex items-center justify-center py-32"><Loader2 className="w-8 h-8 text-purple-400 animate-spin" /></div>;
  }

  const stats = [
    { label: "Total Users", value: profiles.length.toLocaleString(), icon: Users, color: "purple" },
    { label: "Active Today", value: activeToday.toLocaleString(), icon: Activity, color: "green" },
    { label: "Total Wallet Balance", value: fmt(walletBalance), icon: Wallet, color: "blue" },
    { label: "Transactions", value: transactionCount.toLocaleString(), icon: ArrowLeftRight, color: "yellow" },
    { label: "AI Conversations", value: aiUserIds.length.toLocaleString(), icon: Brain, color: "purple", sub: `${new Set(aiUserIds).size} unique users` },
  ];

  const borderMap: Record<string, string> = {
    purple: "border-purple-500/20 hover:border-purple-500/40 hover:shadow-purple-500/20",
    blue: "border-blue-500/20 hover:border-blue-500/40 hover:shadow-blue-500/20",
    green: "border-green-500/20 hover:border-green-500/40 hover:shadow-green-500/20",
    yellow: "border-yellow-500/20 hover:border-yellow-500/40 hover:shadow-yellow-500/20",
  };
  const iconMap: Record<string, string> = {
    purple: "bg-purple-600/20 text-purple-400",
    blue: "bg-blue-600/20 text-blue-400",
    green: "bg-green-600/20 text-green-400",
    yellow: "bg-yellow-600/20 text-yellow-400",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-purple-400" /> Admin
        </h1>
        <p className="text-gray-400">A live look at who's using FutureWallet AI and how</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className={`bg-gray-900/60 backdrop-blur-xl border ${borderMap[stat.color]} rounded-3xl p-6 transition-all shadow-lg`}>
              <div className={`w-12 h-12 ${iconMap[stat.color]} rounded-2xl flex items-center justify-center mb-4`}>
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="text-gray-400 text-sm mb-1">{stat.label}</h3>
              <p className="text-2xl font-bold">{stat.value}</p>
              {"sub" in stat && stat.sub && <p className="text-xs text-gray-500 mt-1">{stat.sub}</p>}
            </motion.div>
          );
        })}
      </div>

      {/* Users */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
        <h2 className="text-xl font-semibold mb-1">Users</h2>
        <p className="text-gray-400 text-sm mb-6">{profiles.length} registered account{profiles.length !== 1 ? "s" : ""}</p>
        {profiles.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No users yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Name</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Email</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Tier</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Risk Profile</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Score</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map((p) => (
                  <tr key={p.id} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/30 transition-all">
                    <td className="py-4 font-medium">{p.full_name ?? "—"}</td>
                    <td className="text-gray-400 text-sm">{p.email ?? "—"}</td>
                    <td>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${p.membership_tier === "premium" ? "bg-purple-500/10 text-purple-400" : "bg-gray-700/40 text-gray-400"}`}>
                        {p.membership_tier ?? "free"}
                      </span>
                    </td>
                    <td className="text-gray-400 text-sm capitalize">{p.risk_profile ?? "—"}</td>
                    <td className="text-gray-400 text-sm">{p.financial_score ?? 0}</td>
                    <td className="text-gray-400 text-sm">{new Date(p.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Recent activity */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
        <h2 className="text-xl font-semibold mb-1">Recent Activity</h2>
        <p className="text-gray-400 text-sm mb-6">Logins and page views across all users</p>
        {activity.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No activity recorded yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">User</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Action</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">Path</th>
                  <th className="text-left text-sm font-medium text-gray-400 pb-3">When</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((a) => (
                  <tr key={a.id} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/30 transition-all">
                    <td className="py-4 font-medium">{a.profiles?.full_name ?? a.profiles?.email ?? "Unknown"}</td>
                    <td>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${a.action === "login" ? "bg-green-500/10 text-green-400" : "bg-blue-500/10 text-blue-400"}`}>
                        {a.action === "login" ? "Login" : "Page view"}
                      </span>
                    </td>
                    <td className="text-gray-400 text-sm">{a.path ?? "—"}</td>
                    <td className="text-gray-400 text-sm">{new Date(a.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
}
