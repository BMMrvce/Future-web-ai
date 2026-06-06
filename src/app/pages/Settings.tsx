import { useState } from "react";
import { motion } from "motion/react";
import {
  User, Lock, Bell, Shield, Wallet, Brain, Smartphone,
  Mail, CreditCard, Trash2, Download, Eye, EyeOff,
} from "lucide-react";

export default function Settings() {
  const [fullName,            setFullName]            = useState("");
  const [email,               setEmail]               = useState("");
  const [phone,               setPhone]               = useState("");
  const [twoFactorEnabled,    setTwoFactorEnabled]    = useState(false);
  const [biometricEnabled,    setBiometricEnabled]    = useState(false);
  const [emailNotifications,  setEmailNotifications]  = useState(false);
  const [pushNotifications,   setPushNotifications]   = useState(false);
  const [transactionAlerts,   setTransactionAlerts]   = useState(false);
  const [budgetAlerts,        setBudgetAlerts]        = useState(false);
  const [aiInsights,          setAiInsights]          = useState(false);
  const [autoSaving,          setAutoSaving]          = useState(false);
  const [showPassword,        setShowPassword]        = useState(false);
  const [aiStyle,             setAiStyle]             = useState("balanced");
  const [aiFocus,             setAiFocus]             = useState("all");

  const Toggle = ({ value, onChange, color = "purple" }: { value: boolean; onChange: () => void; color?: string }) => {
    const colorMap: Record<string, string> = { purple: "bg-purple-600", green: "bg-green-600", blue: "bg-blue-600", yellow: "bg-yellow-600" };
    return (
      <button onClick={onChange} className={`w-12 h-6 rounded-full transition-all ${value ? colorMap[color] : "bg-gray-700"}`}>
        <div className={`w-5 h-5 bg-white rounded-full transition-transform ${value ? "translate-x-6" : "translate-x-0.5"}`} />
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-gray-400">Manage your account preferences and security</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Account */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-purple-600/20 rounded-2xl flex items-center justify-center"><User className="w-6 h-6 text-purple-400" /></div>
            <h2 className="text-xl font-semibold">Account</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Full Name</label>
              <input type="text" placeholder="Enter your name" value={fullName} onChange={e => setFullName(e.target.value)}
                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Email Address</label>
              <input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}
                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Phone Number</label>
              <input type="tel" placeholder="+1 (555) 000-0000" value={phone} onChange={e => setPhone(e.target.value)}
                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
            </div>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-xl py-3 font-semibold transition-all">
              Update Account
            </motion.button>
          </div>
        </motion.div>

        {/* Security */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-green-600/20 rounded-2xl flex items-center justify-center"><Lock className="w-6 h-6 text-green-400" /></div>
            <h2 className="text-xl font-semibold">Security</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Current Password</label>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} placeholder="••••••••"
                  className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 pr-12 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                <button onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">New Password</label>
              <input type="password" placeholder="••••••••"
                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
            </div>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="w-full bg-gray-800 hover:bg-gray-700 rounded-xl py-3 font-semibold transition-all">
              Change Password
            </motion.button>
            <div className="pt-4 space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-800/50 rounded-xl">
                <div className="flex items-center gap-3"><Shield className="w-5 h-5 text-green-400" /><span className="text-sm font-medium">Two-Factor Auth</span></div>
                <Toggle value={twoFactorEnabled} onChange={() => setTwoFactorEnabled(v => !v)} color="green" />
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-800/50 rounded-xl">
                <div className="flex items-center gap-3"><Smartphone className="w-5 h-5 text-blue-400" /><span className="text-sm font-medium">Biometric Login</span></div>
                <Toggle value={biometricEnabled} onChange={() => setBiometricEnabled(v => !v)} color="blue" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Notifications */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-blue-600/20 rounded-2xl flex items-center justify-center"><Bell className="w-6 h-6 text-blue-400" /></div>
            <h2 className="text-xl font-semibold">Notifications</h2>
          </div>
          <div className="space-y-3">
            {[
              { label: "Email Notifications", icon: Mail,        color: "purple" as const, value: emailNotifications, toggle: () => setEmailNotifications(v => !v) },
              { label: "Push Notifications",  icon: Smartphone,  color: "blue"   as const, value: pushNotifications,  toggle: () => setPushNotifications(v => !v) },
              { label: "Transaction Alerts",  icon: CreditCard,  color: "green"  as const, value: transactionAlerts,  toggle: () => setTransactionAlerts(v => !v) },
              { label: "Budget Alerts",       icon: Brain,       color: "yellow" as const, value: budgetAlerts,       toggle: () => setBudgetAlerts(v => !v) },
            ].map(({ label, icon: Icon, color, value, toggle }) => (
              <div key={label} className="flex items-center justify-between p-3 bg-gray-800/50 rounded-xl">
                <div className="flex items-center gap-3"><Icon className={`w-5 h-5 text-${color}-400`} /><span className="text-sm font-medium">{label}</span></div>
                <Toggle value={value} onChange={toggle} color={color} />
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Connected Accounts */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-yellow-600/20 rounded-2xl flex items-center justify-center"><Wallet className="w-6 h-6 text-yellow-400" /></div>
            <h2 className="text-xl font-semibold">Connected Accounts</h2>
          </div>
          <div className="flex flex-col items-center justify-center py-8 mb-3">
            <Wallet className="w-10 h-10 text-gray-700 mb-3" />
            <p className="text-gray-500 text-sm">No accounts connected yet</p>
          </div>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="w-full bg-gray-800 hover:bg-gray-700 rounded-xl py-3 font-semibold transition-all">
            + Connect New Account
          </motion.button>
        </motion.div>

        {/* AI Preferences */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-purple-600/20 rounded-2xl flex items-center justify-center"><Brain className="w-6 h-6 text-purple-400" /></div>
            <h2 className="text-xl font-semibold">AI Preferences</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-800/50 rounded-xl">
              <div className="flex items-center gap-3"><Brain className="w-5 h-5 text-purple-400" /><span className="text-sm font-medium">AI Insights</span></div>
              <Toggle value={aiInsights} onChange={() => setAiInsights(v => !v)} color="purple" />
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-800/50 rounded-xl">
              <div className="flex items-center gap-3"><Download className="w-5 h-5 text-blue-400" /><span className="text-sm font-medium">Auto-Saving Tips</span></div>
              <Toggle value={autoSaving} onChange={() => setAutoSaving(v => !v)} color="blue" />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">AI Response Style</label>
              <select value={aiStyle} onChange={e => setAiStyle(e.target.value)}
                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                <option value="detailed">Detailed</option>
                <option value="concise">Concise</option>
                <option value="balanced">Balanced</option>
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Focus Areas</label>
              <select value={aiFocus} onChange={e => setAiFocus(e.target.value)}
                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
                <option value="all">All Categories</option>
                <option value="savings">Savings</option>
                <option value="investments">Investments</option>
                <option value="budgeting">Budgeting</option>
              </select>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Danger Zone */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
        className="bg-red-900/20 backdrop-blur-xl border border-red-500/30 rounded-3xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-red-600/20 rounded-2xl flex items-center justify-center"><Trash2 className="w-6 h-6 text-red-400" /></div>
          <div>
            <h2 className="text-xl font-semibold text-red-400">Danger Zone</h2>
            <p className="text-sm text-gray-400">Irreversible actions — proceed with caution</p>
          </div>
        </div>
        <div className="flex flex-col md:flex-row gap-4">
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="flex-1 bg-red-600/20 hover:bg-red-600/30 border border-red-500/50 rounded-xl py-3 font-semibold text-red-400 transition-all">
            Export All Data
          </motion.button>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="flex-1 bg-red-600/20 hover:bg-red-600/30 border border-red-500/50 rounded-xl py-3 font-semibold text-red-400 transition-all">
            Delete Account
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
