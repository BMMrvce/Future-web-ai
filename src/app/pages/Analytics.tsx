import { motion } from "motion/react";
import { TrendingUp, BarChart3, Download } from "lucide-react";
import { Emoji } from "@/app/components/Emoji";

export default function Analytics() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Analytics</h1>
          <p className="text-gray-400">Deep insights into your financial health</p>
        </div>
        <div className="flex items-center gap-3">
          <select className="bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
            <option>Last 6 Months</option>
            <option>Last Year</option>
            <option>All Time</option>
          </select>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-2.5 font-semibold flex items-center gap-2 hover:bg-gray-900 transition-all">
            <Download className="w-5 h-5" /> Export
          </motion.button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Avg. Monthly Income",  value: "—", border: "border-purple-500/20" },
          { label: "Avg. Monthly Expense", value: "—", border: "border-red-500/20" },
          { label: "Savings Rate",         value: "—", border: "border-green-500/20" },
          { label: "Financial Score",      value: "—", border: "border-blue-500/20" },
        ].map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            className={`bg-gray-900/60 backdrop-blur-xl border ${s.border} rounded-3xl p-6`}>
            <p className="text-gray-400 text-sm mb-2">{s.label}</p>
            <p className="text-2xl font-bold mb-1">{s.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Monthly Cash Flow — empty */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold">Monthly Cash Flow</h3>
          <div className="flex items-center gap-4">
            {[["bg-purple-600", "Income"], ["bg-red-600", "Expense"], ["bg-green-600", "Savings"]].map(([color, label]) => (
              <div key={label} className="flex items-center gap-2">
                <div className={`w-3 h-3 ${color} rounded-full`} />
                <span className="text-sm text-gray-400">{label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-center justify-center h-[350px]">
          <BarChart3 className="w-14 h-14 text-gray-700 mb-4" />
          <p className="text-gray-400 font-medium mb-1">No data yet</p>
          <p className="text-gray-500 text-sm">Add transactions to see your monthly cash flow</p>
        </div>
      </motion.div>

      {/* Category Breakdown + Score — empty */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
          <h3 className="text-xl font-semibold mb-6">Category Breakdown</h3>
          <div className="flex flex-col items-center justify-center h-[250px]">
            <BarChart3 className="w-10 h-10 text-gray-700 mb-3" />
            <p className="text-gray-500 text-sm">No expense data yet</p>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
          <h3 className="text-xl font-semibold mb-6">Financial Score Trend</h3>
          <div className="flex flex-col items-center justify-center h-[250px]">
            <TrendingUp className="w-10 h-10 text-gray-700 mb-3" />
            <p className="text-gray-500 text-sm">Score will appear once you add financial data</p>
          </div>
        </motion.div>
      </div>

      {/* Key Insights */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
        className="bg-gradient-to-br from-purple-600/20 to-blue-600/20 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2"><Emoji emoji="📊" size={22} /> Key Insights</h3>
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-gray-400 text-center">Insights will appear here once you add wallets, transactions, and goals.</p>
        </div>
      </motion.div>
    </div>
  );
}
