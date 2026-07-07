import { useEffect, useState } from "react";
import { Outlet, Link, useLocation, Navigate } from "react-router";
import { useAuth } from "@/lib/useAuth";
import { logActivity } from "@/lib/activity";
import { Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutDashboard,
  Wallet,
  Layers,
  ArrowLeftRight,
  Target,
  TrendingUp,
  Brain,
  FileText,
  User,
  Menu,
  X,
  Bell,
  Search,
  LogOut,
  ShieldCheck,
} from "lucide-react";

const navItems = [
  { path: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { path: "/wallets", icon: Wallet, label: "Wallets" },
  { path: "/accounts", icon: Layers, label: "Accounts" },
  { path: "/transactions", icon: ArrowLeftRight, label: "Transactions" },
  { path: "/goals", icon: Target, label: "Goals" },
  { path: "/investments", icon: TrendingUp, label: "Investments" },
  { path: "/ai-advisor", icon: Brain, label: "AI Advisor" },
  { path: "/reports", icon: FileText, label: "Reports" },
  { path: "/profile", icon: User, label: "Profile" },
];

const adminNavItem = { path: "/admin", icon: ShieldCheck, label: "Admin" };

export default function DashboardLayout() {
  const location = useLocation();
  const { user, loading, isAdmin } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const items = isAdmin ? [...navItems, adminNavItem] : navItems;

  useEffect(() => {
    if (user) logActivity("page_view", location.pathname);
  }, [user, location.pathname]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-purple-400 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Sidebar - Desktop */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 280 : 80 }}
        className="fixed left-0 top-0 h-full bg-[#0A0A0A] border-r border-purple-500/20 z-30 hidden lg:block"
      >
        <div className="flex flex-col h-full">
          <div className="h-20 flex items-center justify-between px-6 border-b border-purple-500/20">
            <AnimatePresence mode="wait">
              {sidebarOpen ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <span className="font-bold text-lg bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                    FutureWallet
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center mx-auto"
                >
                  <Wallet className="w-5 h-5" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <nav className="flex-1 overflow-y-auto py-6 px-3">
            <div className="space-y-2">
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <Link key={item.path} to={item.path}>
                    <motion.div
                      whileHover={{ x: 4 }}
                      className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${
                        isActive
                          ? "bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/30 text-white shadow-lg shadow-purple-500/20"
                          : "text-gray-400 hover:text-white hover:bg-gray-900/50"
                      }`}
                    >
                      <Icon className="w-5 h-5 flex-shrink-0" />
                      <AnimatePresence>
                        {sidebarOpen && (
                          <motion.span
                            initial={{ opacity: 0, width: 0 }}
                            animate={{ opacity: 1, width: "auto" }}
                            exit={{ opacity: 0, width: 0 }}
                            className="whitespace-nowrap overflow-hidden"
                          >
                            {item.label}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="p-4 border-t border-purple-500/20">
            <Link to="/login">
              <motion.button
                whileHover={{ scale: 1.02 }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-gray-900/50 hover:bg-gray-900 text-gray-400 hover:text-white transition-all"
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && <span>Logout</span>}
              </motion.button>
            </Link>
          </div>
        </div>

        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute -right-3 top-24 w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center shadow-lg hover:bg-purple-500 transition-colors"
        >
          <motion.div animate={{ rotate: sidebarOpen ? 0 : 180 }}>
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </motion.div>
        </button>
      </motion.aside>

      {/* Mobile Menu Button */}
      <button
        onClick={() => setMobileMenuOpen(true)}
        className="fixed top-6 left-4 z-50 lg:hidden w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              className="fixed left-0 top-0 h-full w-72 bg-[#0A0A0A] border-r border-purple-500/20 z-50 lg:hidden"
            >
              <div className="flex flex-col h-full">
                <div className="h-20 flex items-center justify-between px-6 border-b border-purple-500/20">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <span className="font-bold text-lg">FutureWallet</span>
                  </div>
                  <button onClick={() => setMobileMenuOpen(false)}>
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <nav className="flex-1 overflow-y-auto py-6 px-3">
                  <div className="space-y-2">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const isActive = location.pathname === item.path;

                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <div
                            className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${
                              isActive
                                ? "bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/30 text-white"
                                : "text-gray-400 hover:text-white hover:bg-gray-900/50"
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                            <span>{item.label}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </nav>

                <div className="p-4 border-t border-purple-500/20">
                  <Link to="/login">
                    <button className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-gray-900/50 hover:bg-gray-900 text-gray-400 hover:text-white transition-all">
                      <LogOut className="w-5 h-5" />
                      <span>Logout</span>
                    </button>
                  </Link>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div
        className="transition-all lg:pl-20"
        style={{ paddingLeft: sidebarOpen ? "280px" : "80px" }}
      >
        <header className="h-20 bg-[#0A0A0A]/50 backdrop-blur-xl border-b border-purple-500/20 sticky top-0 z-20">
          <div className="h-full px-4 lg:px-8 flex items-center justify-between">
            <div className="flex-1 max-w-xl ml-12 lg:ml-0">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search transactions, goals..."
                  className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl pl-12 pr-4 py-2.5 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="relative w-10 h-10 bg-gray-900/60 border border-purple-500/20 rounded-xl flex items-center justify-center hover:bg-gray-900 transition-all"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center">
                  3
                </span>
              </motion.button>

              <Link to="/profile">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center cursor-pointer"
                >
                  <User className="w-5 h-5" />
                </motion.div>
              </Link>
            </div>
          </div>
        </header>

        <main className="p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
