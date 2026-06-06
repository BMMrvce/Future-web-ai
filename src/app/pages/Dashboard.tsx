import { motion } from "motion/react";
import { TrendingUp, TrendingDown, Wallet, Target, DollarSign, Sparkles, ArrowRight, PiggyBank } from "lucide-react";
import { AreaChart, Area, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Welcome back!</h1>
        <p className="text-gray-400">Here's your financial overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: "Net Worth", value: "$0", icon: Wallet, color: "purple", trend: null },
          { label: "Monthly Income", value: "$0", icon: TrendingUp, color: "blue", trend: null },
          { label: "Monthly Savings", value: "$0", icon: PiggyBank, color: "green", trend: null },
          { label: "Financial Score", value: "—", icon: Target, color: "yellow", trend: null },
        ].map((stat, i) => {
          const Icon = stat.icon;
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
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`bg-gray-900/60 backdrop-blur-xl border ${borderMap[stat.color]} rounded-3xl p-6 transition-all shadow-lg`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 ${iconMap[stat.color]} rounded-2xl flex items-center justify-center`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
              <h3 className="text-gray-400 text-sm mb-1">{stat.label}</h3>
              <p className="text-3xl font-bold">{stat.value}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Chart + AI */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-2 bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-semibold mb-1">Income vs Expense</h3>
              <p className="text-gray-400 text-sm">Last 6 months overview</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-600 rounded-full" />
                <span className="text-sm text-gray-400">Income</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-600 rounded-full" />
                <span className="text-sm text-gray-400">Expense</span>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center h-[300px]">
            <div className="text-center">
              <DollarSign className="w-12 h-12 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500">Add transactions to see your cash flow chart</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gradient-to-br from-purple-600/20 to-blue-600/20 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-purple-600 rounded-2xl flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">AI Advisor</h3>
              <p className="text-xs text-gray-300">Personalized insights</p>
            </div>
          </div>
          <div className="space-y-4 mb-6">
            <div className="bg-black/30 rounded-2xl p-4 border border-purple-500/20">
              <p className="text-sm text-gray-400">Add your wallets, transactions, and goals to unlock AI-powered financial insights tailored to you.</p>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl py-3 font-semibold flex items-center justify-center gap-2 transition-all"
          >
            Ask AI Advisor
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </motion.div>
      </div>

      {/* Breakdown + Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6"
        >
          <h3 className="text-xl font-semibold mb-6">Expense Breakdown</h3>
          <div className="flex items-center justify-center h-[200px]">
            <div className="text-center">
              <TrendingDown className="w-10 h-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No expense data yet</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6"
        >
          <h3 className="text-xl font-semibold mb-6">Goal Progress</h3>
          <div className="flex items-center justify-center h-[200px]">
            <div className="text-center">
              <Target className="w-10 h-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No goals yet — add one on the Goals page</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent Transactions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold">Recent Transactions</h3>
          <button className="text-purple-400 hover:text-purple-300 text-sm font-semibold flex items-center gap-1">
            View All
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Wallet className="w-10 h-10 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500">No transactions yet — add one on the Transactions page</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
