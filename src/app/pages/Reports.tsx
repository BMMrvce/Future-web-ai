import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FileText, Download, Calendar, TrendingUp, DollarSign,
  Wallet, Loader2, Trash2, X, ArrowUpRight, ArrowDownRight,
  BarChart3, ListOrdered, Printer, AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, Legend,
} from "recharts";

const EDGE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/server`;
const CHART_COLORS = ["#8B5CF6", "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#6366F1", "#14B8A6"];

async function getAuthHeader() {
  const { data: { session } } = await supabase.auth.getSession();
  return session ? `Bearer ${session.access_token}` : "";
}

function deriveTitle(type: string, start: string, end: string) {
  if (type === "monthly")   return `Report — ${start.slice(0, 7)}`;
  if (type === "quarterly") return `Q Report — ${start} to ${end}`;
  if (type === "annual")    return `Annual Report — ${start.slice(0, 4)}`;
  return `Custom Report — ${start} to ${end}`;
}

function getDateRange(period: string, customStart?: string, customEnd?: string) {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().split("T")[0];
  switch (period) {
    case "This Month":
      return { start: fmt(new Date(now.getFullYear(), now.getMonth(), 1)), end: fmt(now), type: "monthly" as const };
    case "Last Month": {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const e = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: fmt(s), end: fmt(e), type: "monthly" as const };
    }
    case "This Quarter": {
      const qs = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
      return { start: fmt(qs), end: fmt(now), type: "quarterly" as const };
    }
    case "Last Quarter": {
      const tqs = Math.floor(now.getMonth() / 3) * 3;
      const s = new Date(now.getFullYear(), tqs - 3, 1);
      const e = new Date(now.getFullYear(), tqs, 0);
      return { start: fmt(s), end: fmt(e), type: "quarterly" as const };
    }
    case "This Year":
      return { start: fmt(new Date(now.getFullYear(), 0, 1)), end: fmt(now), type: "annual" as const };
    case "Custom Range":
      return {
        start: customStart || fmt(new Date(now.getFullYear(), now.getMonth(), 1)),
        end:   customEnd   || fmt(now),
        type: "custom" as const,
      };
    default:
      return { start: fmt(new Date(now.getFullYear(), now.getMonth(), 1)), end: fmt(now), type: "monthly" as const };
  }
}

interface Report {
  id: string;
  title: string;
  type: string;
  period_start: string;
  period_end: string;
  created_at: string;
  data: {
    summary: { totalIncome: number; totalExpense: number; netSavings: number; savingsRate: number; netWorth: number; transactionCount: number };
    byCategory: Record<string, { income: number; expense: number; color: string }>;
    byMonth: Record<string, { income: number; expense: number }>;
    topExpenses: { name: string; amount: number; date: string }[];
    walletSnapshot: { name: string; type: string; balance: number }[];
    investmentSnapshot: { name: string; type: string; value: number }[];
  };
}

type Tab = "overview" | "categories" | "monthly" | "top";

const TYPE_COLORS: Record<string, string> = {
  monthly:   "bg-blue-500/20 text-blue-300",
  quarterly: "bg-purple-500/20 text-purple-300",
  annual:    "bg-green-500/20 text-green-300",
  custom:    "bg-orange-500/20 text-orange-300",
};

export default function Reports() {
  const [reports, setReports]               = useState<Report[]>([]);
  const [loading, setLoading]               = useState(true);
  const [generating, setGenerating]         = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [activeTab, setActiveTab]           = useState<Tab>("overview");
  const [deleting, setDeleting]             = useState<string | null>(null);
  const [statusMsg, setStatusMsg]           = useState<{ text: string; isError: boolean } | null>(null);

  const [reportType, setReportType] = useState("Monthly Financial");
  const [timePeriod, setTimePeriod] = useState("This Month");
  const [format, setFormat]         = useState("View in App");
  const [customStart, setCustomStart] = useState("");
  const [customEnd,   setCustomEnd]   = useState("");

  useEffect(() => { loadReports(); }, []);

  function showStatus(text: string, isError = false) {
    setStatusMsg({ text, isError });
    setTimeout(() => setStatusMsg(null), 5000);
  }

  async function loadReports() {
    setLoading(true);
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error) setReports((data ?? []) as Report[]);
    setLoading(false);
  }

  async function generateReport() {
    if (!await getAuthHeader()) { showStatus("Not authenticated — please sign in.", true); return; }
    setGenerating(true);
    setStatusMsg(null);
    try {
      const auth = await getAuthHeader();
      const { start, end, type } = getDateRange(timePeriod, customStart, customEnd);

      const res = await fetch(`${EDGE_URL}/reports/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: auth },
        body: JSON.stringify({ type, period_start: start, period_end: end }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? `Server error ${res.status}`);

      // Download CSV immediately if requested
      if (format === "CSV" || format === "CSV + View") {
        await downloadCSV(start, end, auth);
      }

      // Reload the list (background — doesn't block auto-open)
      loadReports();

      // Build report object directly from the Edge Function response
      // This avoids a second round-trip and works even before state re-renders
      if (json.summary) {
        setSelectedReport({
          id:           json.id ?? "",
          title:        deriveTitle(type, start, end),
          type,
          period_start: start,
          period_end:   end,
          created_at:   new Date().toISOString(),
          data: {
            summary:             json.summary,
            byCategory:          json.byCategory          ?? {},
            byMonth:             json.byMonth             ?? {},
            topExpenses:         json.topExpenses         ?? [],
            walletSnapshot:      json.walletSnapshot      ?? [],
            investmentSnapshot:  json.investmentSnapshot  ?? [],
          },
        });
        setActiveTab("overview");
      }

      showStatus("Report generated successfully!");
    } catch (err: any) {
      showStatus(err.message ?? "Failed to generate report.", true);
    } finally {
      setGenerating(false);
    }
  }

  async function downloadCSV(from: string, to: string, auth?: string) {
    const token = auth ?? (await getAuthHeader());
    const res = await fetch(`${EDGE_URL}/reports/export?from=${from}&to=${to}`, {
      headers: { Authorization: token },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transactions_${from}_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function printReport(report: Report) {
    const s = report.data.summary;
    const fmt = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

    const categoryRows = Object.entries(report.data.byCategory)
      .filter(([, v]) => v.expense > 0)
      .sort((a, b) => b[1].expense - a[1].expense)
      .map(([cat, v]) => `<tr><td>${cat}</td><td style="color:#16a34a">${v.income > 0 ? fmt(v.income) : "—"}</td><td style="color:#dc2626">${fmt(v.expense)}</td></tr>`)
      .join("");

    const expenseRows = report.data.topExpenses
      .map((e, i) => `<tr><td>${i + 1}</td><td>${e.name}</td><td>${e.date}</td><td style="color:#dc2626">-${fmt(e.amount)}</td></tr>`)
      .join("");

    const html = `<!DOCTYPE html><html><head><title>${report.title}</title><style>
      body{font-family:Arial,sans-serif;padding:40px;color:#111;max-width:900px;margin:0 auto}
      h1{font-size:22px;margin-bottom:4px} .sub{color:#666;font-size:13px;margin-bottom:32px}
      .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:32px}
      .card{border:1px solid #ddd;border-radius:8px;padding:16px}
      .label{color:#666;font-size:11px;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px}
      .val{font-size:20px;font-weight:700} .green{color:#16a34a} .red{color:#dc2626}
      h2{font-size:15px;font-weight:600;margin:28px 0 10px;border-bottom:1px solid #eee;padding-bottom:6px}
      table{width:100%;border-collapse:collapse} th{text-align:left;padding:8px 12px;background:#f8f8f8;font-size:12px;color:#666;font-weight:600}
      td{padding:8px 12px;border-bottom:1px solid #f0f0f0;font-size:13px}
      @media print{body{margin:0}}
    </style></head><body>
      <h1>${report.title}</h1>
      <p class="sub">Period: ${report.period_start} → ${report.period_end} &nbsp;|&nbsp; Generated: ${new Date(report.created_at).toLocaleDateString()}</p>
      <div class="grid">
        <div class="card"><div class="label">Total Income</div><div class="val green">${fmt(s.totalIncome)}</div></div>
        <div class="card"><div class="label">Total Expenses</div><div class="val red">${fmt(s.totalExpense)}</div></div>
        <div class="card"><div class="label">Net Savings</div><div class="val ${s.netSavings >= 0 ? "green" : "red"}">${fmt(s.netSavings)}</div></div>
        <div class="card"><div class="label">Savings Rate</div><div class="val">${s.savingsRate.toFixed(1)}%</div></div>
        <div class="card"><div class="label">Net Worth</div><div class="val">${fmt(s.netWorth)}</div></div>
        <div class="card"><div class="label">Transactions</div><div class="val">${s.transactionCount}</div></div>
      </div>
      ${expenseRows ? `<h2>Top Expenses</h2><table><thead><tr><th>#</th><th>Description</th><th>Date</th><th>Amount</th></tr></thead><tbody>${expenseRows}</tbody></table>` : ""}
      ${categoryRows ? `<h2>Spending by Category</h2><table><thead><tr><th>Category</th><th>Income</th><th>Expense</th></tr></thead><tbody>${categoryRows}</tbody></table>` : ""}
      <script>window.onload=()=>{window.print();window.onafterprint=()=>window.close();}<\/script>
    </body></html>`;

    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); }
  }

  async function deleteReport(id: string) {
    setDeleting(id);
    await supabase.from("reports").delete().eq("id", id);
    if (selectedReport?.id === id) setSelectedReport(null);
    await loadReports();
    setDeleting(null);
  }

  const typeCounts = {
    monthly:   reports.filter(r => r.type === "monthly").length,
    quarterly: reports.filter(r => r.type === "quarterly").length,
    annual:    reports.filter(r => r.type === "annual").length,
    custom:    reports.filter(r => r.type === "custom").length,
  };

  const summaryCards = [
    { label: "Monthly Reports",   count: typeCounts.monthly,   icon: Calendar,   color: "blue"   },
    { label: "Quarterly Reports", count: typeCounts.quarterly, icon: TrendingUp, color: "purple" },
    { label: "Annual Reports",    count: typeCounts.annual,    icon: BarChart3,  color: "green"  },
    { label: "Custom Reports",    count: typeCounts.custom,    icon: FileText,   color: "orange" },
  ];

  const cardColor: Record<string, string> = {
    blue:   "from-blue-600/20 to-blue-600/10 border-blue-500/30",
    purple: "from-purple-600/20 to-purple-600/10 border-purple-500/30",
    green:  "from-green-600/20 to-green-600/10 border-green-500/30",
    orange: "from-orange-600/20 to-orange-600/10 border-orange-500/30",
  };
  const iconColor: Record<string, string> = {
    blue: "text-blue-400", purple: "text-purple-400", green: "text-green-400", orange: "text-orange-400",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Reports</h1>
          <p className="text-gray-400">Generate and download your financial reports</p>
        </div>
        <AnimatePresence>
          {statusMsg && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className={`flex items-center gap-2 text-sm px-4 py-2 rounded-xl border ${
                statusMsg.isError
                  ? "bg-red-500/20 text-red-300 border-red-500/30"
                  : "bg-green-500/20 text-green-300 border-green-500/30"
              }`}>
              {statusMsg.isError && <AlertCircle className="w-4 h-4 shrink-0" />}
              {statusMsg.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {summaryCards.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className={`bg-gradient-to-br ${cardColor[s.color]} border rounded-3xl p-5`}>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center">
                  <Icon className={`w-5 h-5 ${iconColor[s.color]}`} />
                </div>
                {loading
                  ? <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
                  : <span className="text-2xl font-bold">{s.count}</span>
                }
              </div>
              <p className="text-sm text-gray-300">{s.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Generate form */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
        className="bg-gradient-to-br from-purple-600/20 to-blue-600/20 backdrop-blur-xl border border-purple-500/30 rounded-3xl p-6">
        <h3 className="text-xl font-semibold mb-4">Generate Report</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <select value={reportType} onChange={e => setReportType(e.target.value)}
            className="bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all">
            <option>Monthly Financial</option>
            <option>Savings Analysis</option>
            <option>Expense Breakdown</option>
            <option>Investment Performance</option>
          </select>
          <select value={timePeriod} onChange={e => setTimePeriod(e.target.value)}
            className="bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all">
            <option>This Month</option>
            <option>Last Month</option>
            <option>This Quarter</option>
            <option>Last Quarter</option>
            <option>This Year</option>
            <option>Custom Range</option>
          </select>
          <select value={format} onChange={e => setFormat(e.target.value)}
            className="bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all">
            <option>View in App</option>
            <option>CSV</option>
            <option>CSV + View</option>
            <option>PDF</option>
          </select>
        </div>

        {timePeriod === "Custom Range" && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
            className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Start Date</label>
              <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)}
                className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">End Date</label>
              <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)}
                className="w-full bg-gray-900/60 border border-purple-500/20 rounded-2xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
            </div>
          </motion.div>
        )}

        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={generateReport} disabled={generating}
          className="w-full md:w-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-60 rounded-2xl px-8 py-3 font-semibold flex items-center justify-center gap-2 transition-all">
          {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
          {generating ? "Generating…" : "Generate Report"}
        </motion.button>
      </motion.div>

      {/* Recent reports */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
        <h3 className="text-xl font-semibold mb-6">Recent Reports</h3>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <FileText className="w-12 h-12 text-gray-700 mb-4" />
            <p className="text-gray-400 font-medium mb-1">No reports yet</p>
            <p className="text-gray-500 text-sm">Generate your first report using the form above</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((r, i) => (
              <motion.div key={r.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer ${
                  selectedReport?.id === r.id
                    ? "bg-purple-600/20 border-purple-500/50"
                    : "bg-gray-800/50 border-gray-700/50 hover:border-purple-500/30"
                }`}
                onClick={() => { setSelectedReport(r); setActiveTab("overview"); }}>
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 bg-purple-600/20 rounded-xl flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-purple-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{r.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {r.period_start} → {r.period_end} &nbsp;·&nbsp;
                      {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <span className={`text-xs px-2.5 py-1 rounded-lg font-medium ${TYPE_COLORS[r.type] ?? "bg-gray-700 text-gray-300"}`}>
                    {r.type}
                  </span>
                  <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                    onClick={e => { e.stopPropagation(); printReport(r); }}
                    title="Print / Save PDF"
                    className="p-2 rounded-xl text-gray-400 hover:text-purple-400 hover:bg-purple-500/10 transition-all">
                    <Printer className="w-4 h-4" />
                  </motion.button>
                  <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                    onClick={e => { e.stopPropagation(); downloadCSV(r.period_start, r.period_end); }}
                    title="Download CSV"
                    className="p-2 rounded-xl text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 transition-all">
                    <Download className="w-4 h-4" />
                  </motion.button>
                  <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                    onClick={e => { e.stopPropagation(); deleteReport(r.id); }}
                    disabled={deleting === r.id}
                    title="Delete"
                    className="p-2 rounded-xl text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-50">
                    {deleting === r.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Report detail panel */}
      <AnimatePresence>
        {selectedReport && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}
            className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">

            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-semibold">{selectedReport.title}</h3>
                <p className="text-sm text-gray-400 mt-1">
                  {selectedReport.period_start} → {selectedReport.period_end}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => printReport(selectedReport)}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 rounded-xl text-sm font-medium transition-all">
                  <Printer className="w-4 h-4" /> Print / PDF
                </motion.button>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => downloadCSV(selectedReport.period_start, selectedReport.period_end)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 rounded-xl text-sm font-medium transition-all">
                  <Download className="w-4 h-4" /> Export CSV
                </motion.button>
                <button onClick={() => setSelectedReport(null)}
                  className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-gray-700 transition-all">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6 border-b border-gray-800 pb-3 overflow-x-auto">
              {([
                { key: "overview",   label: "Overview",      icon: BarChart3 },
                { key: "categories", label: "By Category",   icon: DollarSign },
                { key: "monthly",    label: "Monthly Trend", icon: TrendingUp },
                { key: "top",        label: "Top Expenses",  icon: ListOrdered },
              ] as { key: Tab; label: string; icon: any }[]).map(t => (
                <button key={t.key} onClick={() => setActiveTab(t.key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    activeTab === t.key
                      ? "bg-purple-600/30 text-purple-300 border border-purple-500/40"
                      : "text-gray-400 hover:text-white hover:bg-gray-800"
                  }`}>
                  <t.icon className="w-4 h-4" />
                  {t.label}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {activeTab === "overview"   && <OverviewTab    key="overview"   data={selectedReport.data} />}
              {activeTab === "categories" && <CategoriesTab  key="categories" data={selectedReport.data} />}
              {activeTab === "monthly"    && <MonthlyTab     key="monthly"    data={selectedReport.data} />}
              {activeTab === "top"        && <TopExpensesTab key="top"        data={selectedReport.data} />}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Tab components ─────────────────────────────────────────────────────────────

function OverviewTab({ data }: { data: Report["data"] }) {
  const s = data.summary;
  const cards = [
    { label: "Total Income",   value: `$${s.totalIncome.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,  icon: ArrowUpRight,   cls: "text-green-400 bg-green-500/10" },
    { label: "Total Expenses", value: `$${s.totalExpense.toLocaleString("en-US", { minimumFractionDigits: 2 })}`, icon: ArrowDownRight, cls: "text-red-400 bg-red-500/10" },
    { label: "Net Savings",    value: `$${s.netSavings.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,   icon: TrendingUp,     cls: s.netSavings >= 0 ? "text-green-400 bg-green-500/10" : "text-red-400 bg-red-500/10" },
    { label: "Savings Rate",   value: `${s.savingsRate.toFixed(1)}%`,                                             icon: DollarSign,     cls: "text-blue-400 bg-blue-500/10" },
    { label: "Net Worth",      value: `$${s.netWorth.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,     icon: Wallet,         cls: "text-purple-400 bg-purple-500/10" },
    { label: "Transactions",   value: s.transactionCount.toString(),                                              icon: FileText,       cls: "text-orange-400 bg-orange-500/10" },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="bg-gray-800/60 rounded-2xl p-5 border border-gray-700/50">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${c.cls}`}>
              <Icon className="w-4 h-4" />
            </div>
            <p className="text-lg font-bold">{c.value}</p>
            <p className="text-xs text-gray-400 mt-1">{c.label}</p>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

function CategoriesTab({ data }: { data: Report["data"] }) {
  const chartData = Object.entries(data.byCategory)
    .map(([name, v]) => ({ name, expense: parseFloat(v.expense.toFixed(2)), income: parseFloat(v.income.toFixed(2)), color: v.color }))
    .filter(d => d.expense > 0)
    .sort((a, b) => b.expense - a.expense)
    .slice(0, 10);

  if (chartData.length === 0) return <EmptyChart message="No category data for this period" />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <ResponsiveContainer width="100%" height={340}>
        <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 30, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={false} />
          <XAxis type="number" tick={{ fill: "#9CA3AF", fontSize: 12 }} tickFormatter={v => `$${v}`} />
          <YAxis type="category" dataKey="name" tick={{ fill: "#D1D5DB", fontSize: 12 }} width={110} />
          <Tooltip
            contentStyle={{ background: "#1F2937", border: "1px solid #374151", borderRadius: 12 }}
            formatter={(v: number) => [`$${v.toLocaleString()}`, "Expense"]}
          />
          <Bar dataKey="expense" radius={[0, 6, 6, 0]}>
            {chartData.map((entry, i) => (
              <Cell key={i} fill={entry.color || CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

function MonthlyTab({ data }: { data: Report["data"] }) {
  const chartData = Object.entries(data.byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({
      month: new Date(month + "-01").toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
      income:  parseFloat(v.income.toFixed(2)),
      expense: parseFloat(v.expense.toFixed(2)),
    }));

  if (chartData.length === 0) return <EmptyChart message="No monthly data for this period" />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={chartData} margin={{ left: 10, right: 10, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="month" tick={{ fill: "#9CA3AF", fontSize: 12 }} />
          <YAxis tick={{ fill: "#9CA3AF", fontSize: 12 }} tickFormatter={v => `$${v}`} />
          <Tooltip
            contentStyle={{ background: "#1F2937", border: "1px solid #374151", borderRadius: 12 }}
            formatter={(v: number, name: string) => [`$${v.toLocaleString()}`, name === "income" ? "Income" : "Expense"]}
          />
          <Legend formatter={v => v === "income" ? "Income" : "Expense"} />
          <Bar dataKey="income"  fill="#10B981" radius={[6, 6, 0, 0]} />
          <Bar dataKey="expense" fill="#EF4444" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

function TopExpensesTab({ data }: { data: Report["data"] }) {
  const expenses = data.topExpenses ?? [];
  if (expenses.length === 0) return <EmptyChart message="No expense data for this period" />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
      {expenses.map((e, i) => (
        <motion.div key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.04 }}
          className="flex items-center justify-between p-4 bg-gray-800/50 rounded-2xl border border-gray-700/50">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-lg bg-purple-600/20 text-purple-400 text-xs font-bold flex items-center justify-center">
              {i + 1}
            </span>
            <div>
              <p className="text-sm font-medium">{e.name}</p>
              <p className="text-xs text-gray-400">{e.date}</p>
            </div>
          </div>
          <span className="text-red-400 font-semibold text-sm">
            -${e.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </span>
        </motion.div>
      ))}
    </motion.div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-gray-500">
      <BarChart3 className="w-10 h-10 mb-3 opacity-40" />
      <p className="text-sm">{message}</p>
    </div>
  );
}
