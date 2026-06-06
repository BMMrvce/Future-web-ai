import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { User, Mail, Phone, Briefcase, DollarSign, Shield, Edit2, Camera, Loader2, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function Profile() {
  const [fullName,    setFullName]    = useState("");
  const [email,       setEmail]       = useState("");
  const [phone,       setPhone]       = useState("");
  const [occupation,  setOccupation]  = useState("");
  const [incomeRange, setIncomeRange] = useState("");
  const [riskProfile, setRiskProfile] = useState("moderate");
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);
  const [saved,       setSaved]       = useState(false);
  const [error,       setError]       = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setEmail(user.email ?? "");
      const { data } = await supabase.from("profiles").select("*").eq("id", user?.id).single();
      if (data) {
        setFullName(data.full_name ?? "");
        setPhone(data.phone ?? "");
        setOccupation(data.occupation ?? "");
        setIncomeRange(data.income_range ?? "");
        setRiskProfile(data.risk_profile ?? "moderate");
      }
      setLoading(false);
    };
    loadProfile();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("profiles").update({
      full_name: fullName,
      phone,
      occupation,
      income_range: incomeRange,
      risk_profile: riskProfile,
    }).eq("id", user?.id);
    setSaving(false);
    if (error) { setError(error.message); return; }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (loading) {
    return <div className="flex items-center justify-center py-40"><Loader2 className="w-10 h-10 text-purple-400 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Profile</h1>
        <p className="text-gray-400">Manage your account information</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3 text-red-400 text-sm">{error}</div>}

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-purple-600/20 to-blue-600/20 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-8">
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="relative">
            <div className="w-32 h-32 bg-gradient-to-br from-purple-600 to-blue-600 rounded-3xl flex items-center justify-center text-5xl">
              {fullName ? fullName[0].toUpperCase() : "👤"}
            </div>
            <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
              className="absolute -bottom-2 -right-2 w-10 h-10 bg-purple-600 hover:bg-purple-500 rounded-xl flex items-center justify-center shadow-lg transition-all">
              <Camera className="w-5 h-5" />
            </motion.button>
          </div>
          <div className="flex-1 text-center md:text-left">
            <h2 className="text-3xl font-bold mb-2">{fullName || "Your Name"}</h2>
            <p className="text-gray-300 mb-4">{email}</p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <div className="bg-black/30 rounded-xl px-4 py-2 border border-purple-500/20">
                <span className="text-sm text-gray-300">Risk Profile</span>
                <span className="ml-2 font-semibold capitalize">{riskProfile}</span>
              </div>
              <div className="bg-black/30 rounded-xl px-4 py-2 border border-green-500/20">
                <span className="text-sm text-gray-300">Status</span>
                <span className="ml-2 font-semibold text-green-400">Active</span>
              </div>
            </div>
          </div>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl px-6 py-3 font-semibold flex items-center gap-2">
            <Edit2 className="w-5 h-5" /> Edit Profile
          </motion.button>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
        <h3 className="text-xl font-semibold mb-6">Personal Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm text-gray-400 flex items-center gap-2"><User className="w-4 h-4" /> Full Name</label>
            <input type="text" placeholder="Enter your full name" value={fullName} onChange={e => setFullName(e.target.value)}
              className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-gray-400 flex items-center gap-2"><Mail className="w-4 h-4" /> Email Address</label>
            <input type="email" value={email} disabled
              className="w-full bg-gray-800/30 border border-gray-700 rounded-2xl px-4 py-3 text-gray-400 cursor-not-allowed" />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-gray-400 flex items-center gap-2"><Phone className="w-4 h-4" /> Phone Number</label>
            <input type="tel" placeholder="+1 (555) 000-0000" value={phone} onChange={e => setPhone(e.target.value)}
              className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-gray-400 flex items-center gap-2"><Briefcase className="w-4 h-4" /> Occupation</label>
            <input type="text" placeholder="e.g. Software Engineer" value={occupation} onChange={e => setOccupation(e.target.value)}
              className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
        <h3 className="text-xl font-semibold mb-6">Financial Profile</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm text-gray-400 flex items-center gap-2"><DollarSign className="w-4 h-4" /> Income Range</label>
            <select value={incomeRange} onChange={e => setIncomeRange(e.target.value)}
              className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
              <option value="">Select income range</option>
              <option>Under $25,000</option>
              <option>$25,000 - $50,000</option>
              <option>$50,000 - $75,000</option>
              <option>$75,000 - $100,000</option>
              <option>$100,000 - $150,000</option>
              <option>$150,000+</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-gray-400 flex items-center gap-2"><Shield className="w-4 h-4" /> Risk Profile</label>
            <select value={riskProfile} onChange={e => setRiskProfile(e.target.value)}
              className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
              <option value="conservative">Conservative</option>
              <option value="moderate">Moderate</option>
              <option value="aggressive">Aggressive</option>
            </select>
          </div>
        </div>
      </motion.div>

      <div className="flex flex-wrap gap-4">
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleSave} disabled={saving}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-60 rounded-2xl px-8 py-3 font-semibold transition-all flex items-center gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle2 className="w-4 h-4" /> : null}
          {saving ? "Saving…" : saved ? "Saved!" : "Save Changes"}
        </motion.button>
      </div>
    </div>
  );
}
