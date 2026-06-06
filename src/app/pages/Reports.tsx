import { useState } from "react";
import { motion } from "motion/react";
import { FileText, Download, Calendar, TrendingUp, DollarSign, Target, Wallet } from "lucide-react";

const REPORT_TYPES = [
  { name: "Monthly Reports",    count: 0, icon: Calendar },
  { name: "Savings Reports",    count: 0, icon: TrendingUp },
  { name: "Expense Reports",    count: 0, icon: DollarSign },
  { name: "Investment Reports", count: 0, icon: Wallet },
];

export default function Reports() {
  const [reportType, setReportType] = useState("Report Type");
  const [timePeriod, setTimePeriod] = useState("Time Period");
  const [format, setFormat] = useState("Format");

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Reports</h1>
          <p className="text-gray-400">Download and manage your financial reports</p>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl px-6 py-3 font-semibold flex items-center gap-2 w-fit">
          <FileText className="w-5 h-5" /> Generate Report
        </motion.button>
      </div>

      {/* Type summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {REPORT_TYPES.map((type, index) => {
          const Icon = type.icon;
          return (
            <motion.div key={index} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}
              className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6 hover:border-purple-500/40 transition-all cursor-pointer">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-600/20 rounded-2xl flex items-center justify-center">
                  <Icon className="w-6 h-6 text-purple-400" />
                </div>
                <span className="text-2xl font-bold">{type.count}</span>
              </div>
              <p className="text-sm text-gray-300">{type.name}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Generate custom report */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
        className="bg-gradient-to-br from-purple-600/20 to-blue-600/20 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6">
        <h3 className="text-xl font-semibold mb-4">Generate Custom Report</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <select value={reportType} onChange={e => setReportType(e.target.value)}
            className="bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
            <option>Report Type</option>
            <option>Monthly Financial</option>
            <option>Savings Analysis</option>
            <option>Expense Breakdown</option>
            <option>Investment Performance</option>
          </select>
          <select value={timePeriod} onChange={e => setTimePeriod(e.target.value)}
            className="bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
            <option>Time Period</option>
            <option>This Month</option>
            <option>Last Month</option>
            <option>This Quarter</option>
            <option>Last Quarter</option>
            <option>This Year</option>
            <option>Custom Range</option>
          </select>
          <select value={format} onChange={e => setFormat(e.target.value)}
            className="bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer">
            <option>Format</option>
            <option>PDF</option>
            <option>Excel</option>
            <option>CSV</option>
          </select>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          className="w-full md:w-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl px-8 py-3 font-semibold flex items-center justify-center gap-2 transition-all">
          <FileText className="w-5 h-5" /> Generate Report
        </motion.button>
      </motion.div>

      {/* Recent Reports — empty state */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
        <h3 className="text-xl font-semibold mb-6">Recent Reports</h3>
        <div className="flex flex-col items-center justify-center py-16">
          <FileText className="w-12 h-12 text-gray-700 mb-4" />
          <p className="text-gray-400 font-medium mb-1">No reports yet</p>
          <p className="text-gray-500 text-sm">Generate your first report using the form above</p>
        </div>
      </motion.div>
    </div>
  );
}
