import { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Send, Sparkles, TrendingUp, PiggyBank, Target, DollarSign, Loader2, Bot } from "lucide-react";
import { supabase } from "@/lib/supabase";

const EDGE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/server`;

const suggestedPrompts = [
  { icon: PiggyBank,  text: "How can I improve my savings rate?" },
  { icon: Target,     text: "Am I on track to reach my goals?" },
  { icon: DollarSign, text: "Where am I overspending this month?" },
  { icon: TrendingUp, text: "Review my investment portfolio" },
];

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Summary {
  financialHealth: string;
  savingsRate: number;
  goalProgress: number;
  riskLevel: string;
  financialScore: number;
  netWorth: number;
  monthlyIncome: number;
  monthlyExpense: number;
}

async function getAuthHeader() {
  const { data: { session } } = await supabase.auth.getSession();
  return session ? `Bearer ${session.access_token}` : "";
}

export default function AIAdvisor() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hello! I'm your AI Financial Advisor. I've analyzed your real financial data and I'm ready to give you personalized advice. What would you like to know?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [showPrompts, setShowPrompts] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadSummary();
    loadHistory();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadSummary = async () => {
    setSummaryLoading(true);
    try {
      const auth = await getAuthHeader();
      const res = await fetch(`${EDGE_URL}/ai-advisor/summary`, {
        headers: { Authorization: auth },
      });
      if (res.ok) setSummary(await res.json());
    } catch (e) {
      console.error("Summary load error:", e);
    } finally {
      setSummaryLoading(false);
    }
  };

  const loadHistory = async () => {
    const { data } = await supabase
      .from("ai_conversations")
      .select("role, content")
      .order("created_at", { ascending: true })
      .limit(20);

    if (data && data.length > 0) {
      setMessages(data as Message[]);
      setShowPrompts(false);
    }
  };

  const handleSend = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;

    setInput("");
    setShowPrompts(false);
    setMessages((prev) => [...prev, { role: "user", content: msg }]);
    setLoading(true);

    try {
      const auth = await getAuthHeader();
      const res = await fetch(`${EDGE_URL}/ai-advisor/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: auth,
        },
        body: JSON.stringify({ message: msg }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessages((prev) => [...prev, { role: "assistant", content: data.response }]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: `Error: ${data.error ?? "Something went wrong. Please try again."}` },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Network error. Please check your connection and try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const statCards = summaryLoading
    ? [
        { label: "Financial Health", value: "—", color: "purple" },
        { label: "Savings Rate",     value: "—", color: "blue" },
        { label: "Goal Progress",    value: "—", color: "green" },
        { label: "Risk Level",       value: "—", color: "yellow" },
      ]
    : [
        { label: "Financial Health", value: summary?.financialHealth ?? "—", color: "purple" },
        { label: "Savings Rate",     value: summary ? `${summary.savingsRate}%` : "—", color: "blue" },
        { label: "Goal Progress",    value: summary ? `${summary.goalProgress}%` : "—", color: "green" },
        { label: "Risk Level",       value: summary?.riskLevel ?? "—", color: "yellow" },
      ];

  const colorMap: Record<string, string> = {
    purple: "from-purple-600/20 to-purple-600/10 border-purple-500/30",
    blue:   "from-blue-600/20 to-blue-600/10 border-blue-500/30",
    green:  "from-green-600/20 to-green-600/10 border-green-500/30",
    yellow: "from-yellow-600/20 to-yellow-600/10 border-yellow-500/30",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            AI Financial Advisor
          </h1>
          <p className="text-gray-400">Personalized advice powered by your real financial data</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {statCards.map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`bg-gradient-to-br ${colorMap[s.color]} border rounded-3xl p-4`}
          >
            <p className="text-sm text-gray-300 mb-1">{s.label}</p>
            {summaryLoading ? (
              <Loader2 className="w-6 h-6 animate-spin text-gray-400 mt-1" />
            ) : (
              <p className="text-2xl font-bold">{s.value}</p>
            )}
          </motion.div>
        ))}
      </div>

      {/* Chat */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl overflow-hidden flex flex-col"
        style={{ height: "600px" }}
      >
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl p-4 ${
                  message.role === "user"
                    ? "bg-gradient-to-r from-purple-600 to-blue-600"
                    : "bg-gray-800 border border-purple-500/20"
                }`}
              >
                {message.role === "assistant" && (
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    <span className="text-xs font-semibold text-purple-400">AI Advisor</span>
                  </div>
                )}
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
              </div>
            </motion.div>
          ))}

          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="bg-gray-800 border border-purple-500/20 rounded-2xl p-4 flex items-center gap-3">
                <Bot className="w-4 h-4 text-purple-400" />
                <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />
                <span className="text-sm text-gray-400">Analyzing your finances…</span>
              </div>
            </motion.div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Suggested prompts */}
        {showPrompts && (
          <div className="px-6 pb-4">
            <p className="text-sm text-gray-400 mb-3">Suggested questions:</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {suggestedPrompts.map((prompt, index) => {
                const Icon = prompt.icon;
                return (
                  <motion.button
                    key={index}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSend(prompt.text)}
                    disabled={loading}
                    className="flex items-center gap-3 p-3 bg-gray-800 hover:bg-gray-700 border border-purple-500/20 rounded-xl text-left transition-all disabled:opacity-50"
                  >
                    <Icon className="w-5 h-5 text-purple-400 shrink-0" />
                    <span className="text-sm">{prompt.text}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="border-t border-gray-800 p-4">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
              placeholder="Ask me anything about your finances…"
              disabled={loading}
              className="flex-1 bg-gray-800 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all disabled:opacity-60"
            />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleSend()}
              disabled={loading || !input.trim()}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-50 rounded-2xl p-3 transition-all"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Feature cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: TrendingUp,
            color: "purple",
            title: "Budget Planning",
            desc: "Get personalized budget recommendations based on your actual spending patterns",
          },
          {
            icon: DollarSign,
            color: "blue",
            title: "Investment Advice",
            desc: "Receive tailored investment suggestions aligned with your risk profile and goals",
          },
          {
            icon: Target,
            color: "green",
            title: "Goal Planning",
            desc: "Create realistic timelines and monthly savings targets to reach every goal",
          },
        ].map(({ icon: Icon, color, title, desc }, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + i * 0.1 }}
            className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6"
          >
            <div className={`w-12 h-12 bg-${color}-600/20 rounded-2xl flex items-center justify-center mb-4`}>
              <Icon className={`w-6 h-6 text-${color}-400`} />
            </div>
            <h3 className="font-semibold mb-2">{title}</h3>
            <p className="text-sm text-gray-400">{desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
