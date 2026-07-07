import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { motion } from "motion/react";
import { Lock, Mail, Eye, EyeOff, Shield } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { logActivity } from "@/lib/activity";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.95 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.36 0-2.39-1.25-3.36-2.59-1.85-2.6-3.265-7.39-1.36-10.61.94-1.59 2.625-2.6 4.447-2.62 1.39-.03 2.7.94 3.55.94.85 0 2.44-1.16 4.122-.99.7.03 2.67.28 3.93 2.12-.1.06-2.345 1.37-2.32 4.08.03 3.24 2.84 4.32 2.876 4.336z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5">
      <rect x="2" y="2" width="9" height="9" fill="#F25022" />
      <rect x="13" y="2" width="9" height="9" fill="#7FBA00" />
      <rect x="2" y="13" width="9" height="9" fill="#00A4EF" />
      <rect x="13" y="13" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "apple" | "azure" | null>(null);
  const [error, setError] = useState("");

  // If already authenticated, skip login and go straight to dashboard
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) navigate("/dashboard", { replace: true });
    });
  }, [navigate]);

  const handleOAuthLogin = async (provider: "google" | "apple" | "azure") => {
    setError("");
    setOauthLoading(provider);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setOauthLoading(null);
      setError(
        error.message === "Failed to fetch"
          ? "Cannot reach Supabase. Your project may be paused — go to supabase.com/dashboard and click Restore Project, then try again."
          : error.message
      );
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setError(
        error.message === "Failed to fetch"
          ? "Cannot reach Supabase. Your project may be paused — go to supabase.com/dashboard and click Restore Project, then try again."
          : error.message
      );
    } else {
      await logActivity("login");
      navigate("/dashboard", { replace: true });
    }
  };

  return (
    <div className="min-h-screen w-full bg-black relative overflow-hidden flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden">
        <motion.div className="absolute top-1/4 -left-20 w-96 h-96 bg-purple-600/30 rounded-full blur-3xl"
          animate={{ x: [0, 100, 0], y: [0, 50, 0], scale: [1, 1.2, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }} />
        <motion.div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-blue-600/30 rounded-full blur-3xl"
          animate={{ x: [0, -100, 0], y: [0, -50, 0], scale: [1, 1.3, 1] }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }} />
        {[...Array(20)].map((_, i) => (
          <motion.div key={i} className="absolute w-1 h-1 bg-purple-400 rounded-full"
            style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }}
            animate={{ y: [-20, 20, -20], opacity: [0.2, 0.8, 0.2] }}
            transition={{ duration: 3 + Math.random() * 2, repeat: Infinity, delay: Math.random() * 2 }} />
        ))}
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ duration: 0.5 }} className="inline-block mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-purple-500/50">
              <Lock className="w-8 h-8 text-white" />
            </div>
          </motion.div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent mb-2">FutureWallet AI</h1>
          <p className="text-gray-400">Welcome back to your financial future</p>
        </div>

        <div className="flex items-center justify-center gap-2 mb-6">
          <Shield className="w-4 h-4 text-green-400" />
          <span className="text-xs text-gray-400">Bank-Level Security • 256-bit Encryption</span>
        </div>

        <motion.div className="backdrop-blur-xl bg-gray-900/40 border border-purple-500/20 rounded-3xl p-8 shadow-2xl"
          style={{ boxShadow: "0 0 80px rgba(139, 92, 246, 0.15)" }}>
          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm text-gray-300">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}
                  className="w-full bg-gray-900/60 border border-purple-500/30 rounded-2xl pl-12 pr-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                  required />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-gray-300">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)}
                  className="w-full bg-gray-900/60 border border-purple-500/30 rounded-2xl pl-12 pr-12 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                  required />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <div className="text-right">
                <Link to="/forgot-password" className="text-sm text-purple-400 hover:text-purple-300 transition-colors">Forgot password?</Link>
              </div>
            </div>

            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-60 text-white rounded-2xl py-3 font-semibold shadow-lg shadow-purple-500/30 transition-all">
              {loading ? "Signing in…" : "Sign In"}
            </motion.button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-purple-500/20" />
            <span className="text-xs text-gray-500">Or continue with</span>
            <div className="flex-1 h-px bg-purple-500/20" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} type="button"
              onClick={() => handleOAuthLogin("google")} disabled={oauthLoading !== null}
              className="flex items-center justify-center gap-2 bg-gray-900/60 border border-purple-500/30 hover:border-purple-500/60 disabled:opacity-60 text-white rounded-2xl py-3 transition-all">
              <GoogleIcon />
              <span className="text-sm hidden sm:inline">Google</span>
            </motion.button>
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} type="button"
              onClick={() => handleOAuthLogin("apple")} disabled={oauthLoading !== null}
              className="flex items-center justify-center gap-2 bg-gray-900/60 border border-purple-500/30 hover:border-purple-500/60 disabled:opacity-60 text-white rounded-2xl py-3 transition-all">
              <AppleIcon />
              <span className="text-sm hidden sm:inline">Apple</span>
            </motion.button>
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} type="button"
              onClick={() => handleOAuthLogin("azure")} disabled={oauthLoading !== null}
              className="flex items-center justify-center gap-2 bg-gray-900/60 border border-purple-500/30 hover:border-purple-500/60 disabled:opacity-60 text-white rounded-2xl py-3 transition-all">
              <MicrosoftIcon />
              <span className="text-sm hidden sm:inline">Microsoft</span>
            </motion.button>
          </div>

          <div className="text-center mt-6">
            <span className="text-gray-400">Don't have an account? </span>
            <Link to="/register" className="text-purple-400 hover:text-purple-300 font-semibold transition-colors">Sign Up</Link>
          </div>
        </motion.div>

        <div className="text-center mt-6">
          <p className="text-xs text-gray-500">Protected by 256-bit encryption • SOC 2 Compliant</p>
        </div>
      </motion.div>
    </div>
  );
}
