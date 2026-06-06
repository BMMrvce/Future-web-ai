import { useState } from "react";
import { motion } from "motion/react";
import { Send, Sparkles, TrendingUp, PiggyBank, Target, DollarSign } from "lucide-react";

const suggestedPrompts = [
  { icon: PiggyBank, text: "How should I save $10,000 monthly?" },
  { icon: Target, text: "Can I buy a car next year?" },
  { icon: DollarSign, text: "How much should I invest?" },
  { icon: TrendingUp, text: "Analyze my spending patterns" },
];

const sampleMessages = [
  {
    role: "assistant",
    content: "Hello! I'm your AI Financial Advisor. I've analyzed your financial data and I'm here to help you make smarter money decisions. What would you like to know?",
  },
];

export default function AIAdvisor() {
  const [messages, setMessages] = useState(sampleMessages);
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage = { role: "user", content: input };
    setMessages([...messages, userMessage]);
    setInput("");

    setTimeout(() => {
      const aiResponse = {
        role: "assistant",
        content: "Based on your current financial situation, here's my recommendation: You're doing great with your savings rate of 37.6%! To optimize further, consider allocating more to your emergency fund and reducing discretionary spending by 10%. This could help you reach your financial goals 3 months earlier.",
      };
      setMessages((prev) => [...prev, aiResponse]);
    }, 1000);
  };

  const handlePromptClick = (prompt: string) => {
    setInput(prompt);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            AI Financial Advisor
          </h1>
          <p className="text-gray-400">Get personalized financial advice powered by AI</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-purple-600/20 to-purple-600/10 border border-purple-500/30 rounded-3xl p-4"
        >
          <p className="text-sm text-gray-300 mb-1">Financial Health</p>
          <p className="text-2xl font-bold">Excellent</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-blue-600/20 to-blue-600/10 border border-blue-500/30 rounded-3xl p-4"
        >
          <p className="text-sm text-gray-300 mb-1">Savings Rate</p>
          <p className="text-2xl font-bold">37.6%</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-green-600/20 to-green-600/10 border border-green-500/30 rounded-3xl p-4"
        >
          <p className="text-sm text-gray-300 mb-1">Goal Progress</p>
          <p className="text-2xl font-bold">52.6%</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-yellow-600/20 to-yellow-600/10 border border-yellow-500/30 rounded-3xl p-4"
        >
          <p className="text-sm text-gray-300 mb-1">Risk Level</p>
          <p className="text-2xl font-bold">Moderate</p>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl overflow-hidden flex flex-col"
        style={{ height: "600px" }}
      >
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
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
                <p className="text-sm leading-relaxed">{message.content}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {messages.length === 1 && (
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
                    onClick={() => handlePromptClick(prompt.text)}
                    className="flex items-center gap-3 p-3 bg-gray-800 hover:bg-gray-700 border border-purple-500/20 rounded-xl text-left transition-all"
                  >
                    <Icon className="w-5 h-5 text-purple-400 flex-shrink-0" />
                    <span className="text-sm">{prompt.text}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        <div className="border-t border-gray-800 p-4">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSend()}
              placeholder="Ask me anything about your finances..."
              className="flex-1 bg-gray-800 border border-purple-500/20 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
            />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSend}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl p-3 transition-all"
            >
              <Send className="w-5 h-5" />
            </motion.button>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6"
        >
          <div className="w-12 h-12 bg-purple-600/20 rounded-2xl flex items-center justify-center mb-4">
            <TrendingUp className="w-6 h-6 text-purple-400" />
          </div>
          <h3 className="font-semibold mb-2">Budget Planning</h3>
          <p className="text-sm text-gray-400">Get personalized budget recommendations based on your spending patterns</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6"
        >
          <div className="w-12 h-12 bg-blue-600/20 rounded-2xl flex items-center justify-center mb-4">
            <DollarSign className="w-6 h-6 text-blue-400" />
          </div>
          <h3 className="font-semibold mb-2">Investment Advice</h3>
          <p className="text-sm text-gray-400">Receive tailored investment suggestions aligned with your risk profile</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-gray-900/60 backdrop-blur-xl border border-purple-500/20 rounded-3xl p-6"
        >
          <div className="w-12 h-12 bg-green-600/20 rounded-2xl flex items-center justify-center mb-4">
            <Target className="w-6 h-6 text-green-400" />
          </div>
          <h3 className="font-semibold mb-2">Goal Planning</h3>
          <p className="text-sm text-gray-400">Create realistic timelines and strategies to achieve your financial goals</p>
        </motion.div>
      </div>
    </div>
  );
}
