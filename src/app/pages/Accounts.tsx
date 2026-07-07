import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Wallet, CreditCard, PiggyBank, Bitcoin, TrendingUp, LineChart, Coins, Landmark, Layers, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type WalletKind = "checking" | "savings" | "credit" | "crypto" | "investment" | "other";
type AssetType = "stocks" | "mutual_funds" | "gold" | "crypto" | "fixed_deposits" | "other";

interface WalletRow {
  id: string;
  name: string;
  type: WalletKind;
  balance: number;
  currency: string | null;
}

interface InvestmentRow {
  id: string;
  name: string;
  symbol: string | null;
  asset_type: AssetType;
  value: number;
}

const WALLET_META: Record<WalletKind, { icon: any; label: string; textColor: string; bgColor: string; borderColor: string }> = {
  checking:   { icon: Wallet,     label: "Checking",   textColor: "text-purple-400", bgColor: "bg-purple-600/20", borderColor: "border-purple-500/30" },
  savings:    { icon: PiggyBank,  label: "Savings",    textColor: "text-blue-400",   bgColor: "bg-blue-600/20",   borderColor: "border-blue-500/30" },
  credit:     { icon: CreditCard, label: "Credit Card",textColor: "text-red-400",    bgColor: "bg-red-600/20",    borderColor: "border-red-500/30" },
  crypto:     { icon: Bitcoin,    label: "Crypto Wallet", textColor: "text-yellow-400", bgColor: "bg-yellow-600/20", borderColor: "border-yellow-500/30" },
  investment: { icon: TrendingUp, label: "Investment Account", textColor: "text-green-400", bgColor: "bg-green-600/20", borderColor: "border-green-500/30" },
  other:      { icon: Landmark,   label: "Other",      textColor: "text-gray-400",   bgColor: "bg-gray-600/20",   borderColor: "border-gray-500/30" },
};

const ASSET_META: Record<AssetType, { icon: any; label: string; textColor: string; bgColor: string; borderColor: string }> = {
  stocks:         { icon: LineChart, label: "Stocks",        textColor: "text-purple-400", bgColor: "bg-purple-600/20", borderColor: "border-purple-500/30" },
  mutual_funds:   { icon: Layers,    label: "Mutual Fund",   textColor: "text-blue-400",   bgColor: "bg-blue-600/20",   borderColor: "border-blue-500/30" },
  gold:           { icon: Coins,     label: "Gold",          textColor: "text-amber-400",  bgColor: "bg-amber-600/20",  borderColor: "border-amber-500/30" },
  crypto:         { icon: Bitcoin,   label: "Crypto",        textColor: "text-yellow-400", bgColor: "bg-yellow-600/20", borderColor: "border-yellow-500/30" },
  fixed_deposits: { icon: Landmark,  label: "Fixed Deposit", textColor: "text-green-400",  bgColor: "bg-green-600/20",  borderColor: "border-green-500/30" },
  other:          { icon: Wallet,    label: "Other",         textColor: "text-gray-400",   bgColor: "bg-gray-600/20",   borderColor: "border-gray-500/30" },
};

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$", EUR: "€", GBP: "£", INR: "₹", JPY: "¥", CNY: "¥",
  AUD: "A$", CAD: "C$", CHF: "CHF ", SGD: "S$", AED: "د.إ", BTC: "₿", ETH: "Ξ",
};

function formatAmount(amount: number, currency: string) {
  const symbol = CURRENCY_SYMBOLS[currency] ?? `${currency} `;
  return `${amount < 0 ? "-" : ""}${symbol}${Math.abs(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function Accounts() {
  const [wallets, setWallets] = useState<WalletRow[]>([]);
  const [investments, setInvestments] = useState<InvestmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    setLoading(true);
    setError("");
    const [walletsRes, investmentsRes] = await Promise.all([
      supabase.from("wallets").select("id, name, type, balance, currency").order("created_at"),
      supabase.from("investments").select("id, name, symbol, asset_type, value").order("created_at"),
    ]);
    if (walletsRes.error) setError(walletsRes.error.message);
    else if (investmentsRes.error) setError(investmentsRes.error.message);
    if (walletsRes.data) setWallets(walletsRes.data);
    if (investmentsRes.data) setInvestments(investmentsRes.data);
    setLoading(false);
  };

  const byCurrency = Object.entries(
    wallets.reduce<Record<string, number>>((acc, w) => {
      const currency = w.currency || "USD";
      acc[currency] = (acc[currency] || 0) + Number(w.balance);
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  const totalAccounts = wallets.length + investments.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Accounts</h1>
        <p className="text-gray-400">Every bank account, crypto wallet and investment — across every currency</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3 text-red-400 text-sm">{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 text-purple-400 animate-spin" /></div>
      ) : totalAccounts === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 bg-gray-900/40 rounded-3xl border border-dashed border-purple-500/30">
          <Wallet className="w-14 h-14 text-gray-700 mb-4" />
          <p className="text-gray-400 text-lg font-medium mb-2">No accounts found</p>
          <p className="text-gray-500 text-sm">Add wallets and investments to see them all here</p>
        </motion.div>
      ) : (
        <>
          <div>
            <h2 className="text-lg font-semibold mb-4">Balances by Currency</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {byCurrency.map(([currency, total], i) => (
                <motion.div key={currency} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-gray-400">{currency}</p>
                    <span className="text-xs px-2 py-1 rounded-full bg-purple-600/20 text-purple-300 border border-purple-500/30">
                      {wallets.filter(w => (w.currency || "USD") === currency).length} account{wallets.filter(w => (w.currency || "USD") === currency).length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <p className={`text-3xl font-bold ${total < 0 ? "text-red-400" : ""}`}>{formatAmount(total, currency)}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {wallets.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Bank &amp; Crypto Accounts</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {wallets.map((wallet, i) => {
                  const meta = WALLET_META[wallet.type] ?? WALLET_META.other;
                  const Icon = meta.icon;
                  const currency = wallet.currency || "USD";
                  return (
                    <motion.div key={wallet.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                      className={`bg-gray-900/60 backdrop-blur-xl border ${meta.borderColor} rounded-3xl p-6`}>
                      <div className="flex items-center gap-4 mb-4">
                        <div className={`w-12 h-12 ${meta.bgColor} rounded-2xl flex items-center justify-center`}>
                          <Icon className={`w-6 h-6 ${meta.textColor}`} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold truncate">{wallet.name}</h3>
                          <p className="text-sm text-gray-400">{meta.label}</p>
                        </div>
                      </div>
                      <div className="flex items-end justify-between">
                        <p className={`text-2xl font-bold ${Number(wallet.balance) < 0 ? "text-red-400" : ""}`}>
                          {formatAmount(Number(wallet.balance), currency)}
                        </p>
                        <span className="text-xs px-2 py-1 rounded-full bg-gray-800 text-gray-400 border border-gray-700">{currency}</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {investments.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Stocks &amp; Other Investments</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {investments.map((inv, i) => {
                  const meta = ASSET_META[inv.asset_type] ?? ASSET_META.other;
                  const Icon = meta.icon;
                  return (
                    <motion.div key={inv.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                      className={`bg-gray-900/60 backdrop-blur-xl border ${meta.borderColor} rounded-3xl p-6`}>
                      <div className="flex items-center gap-4 mb-4">
                        <div className={`w-12 h-12 ${meta.bgColor} rounded-2xl flex items-center justify-center`}>
                          <Icon className={`w-6 h-6 ${meta.textColor}`} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold truncate">{inv.name}</h3>
                          <p className="text-sm text-gray-400">{meta.label}{inv.symbol ? ` • ${inv.symbol}` : ""}</p>
                        </div>
                      </div>
                      <div className="flex items-end justify-between">
                        <p className="text-2xl font-bold">{formatAmount(Number(inv.value), "USD")}</p>
                        <span className="text-xs px-2 py-1 rounded-full bg-gray-800 text-gray-400 border border-gray-700">USD</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
