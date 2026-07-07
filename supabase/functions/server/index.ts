import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";

const app = new Hono().basePath("/server");

app.use("*", logger(console.log));
app.use("/*", cors({
  origin: "*",
  allowHeaders: ["Content-Type", "Authorization"],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  exposeHeaders: ["Content-Length", "Content-Disposition"],
  maxAge: 600,
}));

// ─── Supabase clients ────────────────────────────────────────────────────────
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const geminiKey = Deno.env.get("GEMINI_API_KEY") ?? "";

function serviceClient() {
  return createClient(supabaseUrl, supabaseServiceKey);
}

// Creates a user-scoped client that respects RLS using the caller's JWT
function userClient(jwt: string) {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
}

// Extract Bearer token and verify it; returns { client, userId } or null
async function authenticate(authHeader: string | undefined) {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  const client = userClient(token);
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return null;
  return { client, userId: user.id };
}

// ─── Health ──────────────────────────────────────────────────────────────────
app.get("/make-server-0b969bd6/health", (c) => c.json({ status: "ok" }));
app.get("/health", (c) => c.json({ status: "ok" }));

// ════════════════════════════════════════════════════════════════════════════
// AI ADVISOR
// ════════════════════════════════════════════════════════════════════════════

// GET /ai-advisor/summary  — live stats for the AI Advisor page header cards
app.get("/ai-advisor/summary", async (c) => {
  const auth = await authenticate(c.req.header("Authorization"));
  if (!auth) return c.json({ error: "Unauthorized" }, 401);
  const { client, userId } = auth;

  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString().split("T")[0];

  // Fetch in parallel
  const [txRes, walletRes, goalRes, profileRes] = await Promise.all([
    client.from("transactions")
      .select("amount, type, date")
      .gte("date", firstOfMonth),
    client.from("wallets").select("balance, type"),
    client.from("goals").select("current_amount, target_amount").eq("status", "active"),
    client.from("profiles").select("financial_score, risk_profile").eq("id", userId).maybeSingle(),
  ]);

  const txs = txRes.data ?? [];
  const wallets = walletRes.data ?? [];
  const goals = goalRes.data ?? [];

  let income = 0, expense = 0;
  for (const t of txs) {
    if (t.type === "income")  income  += Math.abs(Number(t.amount));
    if (t.type === "expense") expense += Math.abs(Number(t.amount));
  }

  const savingsRate = income > 0 ? ((income - expense) / income) * 100 : 0;

  const totalGoalTarget = goals.reduce((s, g) => s + Number(g.target_amount), 0);
  const totalGoalCurrent = goals.reduce((s, g) => s + Number(g.current_amount), 0);
  const goalProgress = totalGoalTarget > 0
    ? (totalGoalCurrent / totalGoalTarget) * 100
    : 0;

  const netWorth = wallets.reduce((s, w) => s + Number(w.balance), 0);
  const score = profileRes.data?.financial_score ?? 0;
  const riskProfile = profileRes.data?.risk_profile ?? "moderate";

  let healthLabel = "Needs Work";
  if (score >= 75) healthLabel = "Excellent";
  else if (score >= 55) healthLabel = "Good";
  else if (score >= 35) healthLabel = "Fair";

  return c.json({
    financialHealth: healthLabel,
    savingsRate: parseFloat(savingsRate.toFixed(1)),
    goalProgress: parseFloat(goalProgress.toFixed(1)),
    riskLevel: riskProfile.charAt(0).toUpperCase() + riskProfile.slice(1),
    financialScore: score,
    netWorth: parseFloat(netWorth.toFixed(2)),
    monthlyIncome: parseFloat(income.toFixed(2)),
    monthlyExpense: parseFloat(expense.toFixed(2)),
  });
});


// POST /ai-advisor/chat  — send a message, get an AI response
app.post("/ai-advisor/chat", async (c) => {
  if (!geminiKey) {
    return c.json({ error: "GEMINI_API_KEY not configured on the server." }, 503);
  }

  const auth = await authenticate(c.req.header("Authorization"));
  if (!auth) return c.json({ error: "Unauthorized" }, 401);
  const { client, userId } = auth;

  const body = await c.req.json().catch(() => ({}));
  const message: string = body.message ?? "";
  if (!message.trim()) return c.json({ error: "message is required" }, 400);

  // Build context from the user's real financial data
  const now = new Date();
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1)
    .toISOString().split("T")[0];
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString().split("T")[0];

  const [txRes, walletRes, goalRes, invRes, profileRes, prevMsgRes] = await Promise.all([
    client.from("transactions")
      .select("name, amount, type, date, categories(name)")
      .gte("date", threeMonthsAgo)
      .order("date", { ascending: false })
      .limit(60),
    client.from("wallets").select("name, type, balance, currency"),
    client.from("goals").select("name, target_amount, current_amount, deadline, status"),
    client.from("investments").select("name, asset_type, units, purchase_price, current_price, value"),
    client.from("profiles")
      .select("full_name, occupation, income_range, risk_profile, financial_score")
      .eq("id", userId).maybeSingle(),
    client.from("ai_conversations")
      .select("role, content")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const wallets = walletRes.data ?? [];
  const goals = goalRes.data ?? [];
  const investments = invRes.data ?? [];
  const txs = txRes.data ?? [];
  const profile = profileRes.data;
  const prevMsgs = (prevMsgRes.data ?? []).reverse();

  // Compute quick stats
  let monthIncome = 0, monthExpense = 0;
  const catSpend: Record<string, number> = {};
  for (const t of txs) {
    if (new Date(t.date) >= new Date(firstOfMonth)) {
      if (t.type === "income")  monthIncome  += Math.abs(Number(t.amount));
      if (t.type === "expense") monthExpense += Math.abs(Number(t.amount));
    }
    if (t.type === "expense") {
      const cat = (t.categories as any)?.name ?? "Other";
      catSpend[cat] = (catSpend[cat] ?? 0) + Math.abs(Number(t.amount));
    }
  }
  const topCategories = Object.entries(catSpend)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([cat, amt]) => `${cat}: $${amt.toFixed(0)}`)
    .join(", ");

  const netWorth = wallets.reduce((s, w) => s + Number(w.balance), 0);
  const portfolioValue = investments.reduce((s, i) => s + Number(i.value), 0);
  const portfolioGain = investments.reduce(
    (s, i) => s + (Number(i.current_price) - Number(i.purchase_price)) * Number(i.units), 0
  );

  const systemPrompt = `You are FutureWallet AI — a professional, empathetic, and highly knowledgeable personal finance advisor.
You have access to the user's real financial data as of ${now.toDateString()}.

USER PROFILE:
- Name: ${profile?.full_name ?? "User"}
- Occupation: ${profile?.occupation ?? "Unknown"}
- Income Range: ${profile?.income_range ?? "Unknown"}
- Risk Profile: ${profile?.risk_profile ?? "moderate"}
- Financial Score: ${profile?.financial_score ?? 0}/100

ACCOUNTS (${wallets.length} wallets):
${wallets.map(w => `  ${w.name} (${w.type}): $${Number(w.balance).toFixed(2)}`).join("\n")}

NET WORTH: $${netWorth.toFixed(2)} (liquid accounts) + $${portfolioValue.toFixed(2)} (investments) = $${(netWorth + portfolioValue).toFixed(2)} total

THIS MONTH:
  Income:  $${monthIncome.toFixed(2)}
  Expense: $${monthExpense.toFixed(2)}
  Savings: $${(monthIncome - monthExpense).toFixed(2)} (${monthIncome > 0 ? ((monthIncome - monthExpense) / monthIncome * 100).toFixed(1) : 0}% rate)

TOP SPENDING CATEGORIES (last 3 months): ${topCategories || "No data"}

INVESTMENTS (${investments.length} holdings):
${investments.map(i => `  ${i.name} (${i.asset_type}): ${i.units} units @ $${Number(i.current_price).toFixed(2)} = $${Number(i.value).toFixed(2)}`).join("\n")}
  Portfolio total gain/loss: ${portfolioGain >= 0 ? "+" : ""}$${portfolioGain.toFixed(2)}

GOALS (${goals.filter(g => g.status === "active").length} active):
${goals.map(g => {
  const pct = Number(g.target_amount) > 0
    ? (Number(g.current_amount) / Number(g.target_amount) * 100).toFixed(0)
    : "0";
  const deadline = g.deadline ? `  deadline: ${g.deadline}` : "";
  return `  ${g.name}: $${Number(g.current_amount).toFixed(0)} / $${Number(g.target_amount).toFixed(0)} (${pct}%)${deadline}`;
}).join("\n")}

INSTRUCTIONS:
- Give specific, actionable advice based on the user's ACTUAL numbers above.
- Be concise (3–5 sentences max unless a detailed breakdown is asked).
- Use dollar amounts and percentages from the real data.
- Never make up data or say "I don't have access to your data" — you have it above.
- Tone: warm, encouraging, and professional. Avoid generic finance clichés.`;

  // Build conversation history for Gemini (role: "user" | "model")
  const geminiContents = [
    ...prevMsgs.map((m: any) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  // Call Gemini API
  let aiResponse = "";
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: geminiContents,
          generationConfig: {
            maxOutputTokens: 600,
            temperature: 0.7,
          },
        }),
      }
    );

    if (!resp.ok) {
      const err = await resp.text();
      console.error("Gemini API error:", err);
      if (resp.status === 429) {
        return c.json({ error: "AI quota limit reached. Please try again in a few minutes." }, 503);
      }
      return c.json({ error: "AI service unavailable. Please try again." }, 502);
    }

    const data = await resp.json();
    aiResponse =
      data.candidates?.[0]?.content?.parts?.[0]?.text ??
      "Sorry, I couldn't generate a response.";
  } catch (e) {
    console.error("Fetch error:", e);
    return c.json({ error: "Network error calling AI service." }, 502);
  }

  // Persist both sides of the conversation
  const svc = serviceClient();
  await svc.from("ai_conversations").insert([
    { user_id: userId, role: "user",      content: message },
    { user_id: userId, role: "assistant", content: aiResponse },
  ]);

  return c.json({ response: aiResponse });
});


// ════════════════════════════════════════════════════════════════════════════
// REPORTS
// ════════════════════════════════════════════════════════════════════════════

// POST /reports/generate  — aggregate transactions and save a report
app.post("/reports/generate", async (c) => {
  const auth = await authenticate(c.req.header("Authorization"));
  if (!auth) return c.json({ error: "Unauthorized" }, 401);
  const { client, userId } = auth;

  const body = await c.req.json().catch(() => ({}));
  const type: string = body.type ?? "monthly";
  const periodStart: string = body.period_start;
  const periodEnd: string = body.period_end;

  if (!periodStart || !periodEnd) {
    return c.json({ error: "period_start and period_end are required (YYYY-MM-DD)" }, 400);
  }

  const [txRes, walletRes, invRes] = await Promise.all([
    client.from("transactions")
      .select("name, amount, type, date, categories(name, color)")
      .gte("date", periodStart)
      .lte("date", periodEnd)
      .order("date", { ascending: true }),
    client.from("wallets").select("name, type, balance"),
    client.from("investments").select("name, asset_type, value"),
  ]);

  const txs = txRes.data ?? [];
  const wallets = walletRes.data ?? [];
  const investments = invRes.data ?? [];

  let totalIncome = 0, totalExpense = 0;
  const byCategory: Record<string, { income: number; expense: number; color: string }> = {};
  const byMonth: Record<string, { income: number; expense: number }> = {};

  for (const t of txs) {
    const amt = Math.abs(Number(t.amount));
    const cat = (t.categories as any)?.name ?? "Uncategorized";
    const color = (t.categories as any)?.color ?? "#6B7280";
    const month = t.date.slice(0, 7);

    if (!byCategory[cat]) byCategory[cat] = { income: 0, expense: 0, color };
    if (!byMonth[month])   byMonth[month] = { income: 0, expense: 0 };

    if (t.type === "income") {
      totalIncome += amt;
      byCategory[cat].income += amt;
      byMonth[month].income += amt;
    } else if (t.type === "expense") {
      totalExpense += amt;
      byCategory[cat].expense += amt;
      byMonth[month].expense += amt;
    }
  }

  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? netSavings / totalIncome : 0;
  const portfolioValue = investments.reduce((s, i) => s + Number(i.value), 0);
  const netWorth = wallets.reduce((s, w) => s + Number(w.balance), 0) + portfolioValue;

  const reportData = {
    summary: {
      totalIncome: parseFloat(totalIncome.toFixed(2)),
      totalExpense: parseFloat(totalExpense.toFixed(2)),
      netSavings: parseFloat(netSavings.toFixed(2)),
      savingsRate: parseFloat((savingsRate * 100).toFixed(1)),
      netWorth: parseFloat(netWorth.toFixed(2)),
      transactionCount: txs.length,
    },
    byCategory: Object.fromEntries(
      Object.entries(byCategory).sort((a, b) => b[1].expense - a[1].expense)
    ),
    byMonth,
    topExpenses: txs
      .filter((t) => t.type === "expense")
      .sort((a, b) => Number(a.amount) - Number(b.amount))
      .slice(0, 10)
      .map((t) => ({ name: t.name, amount: Math.abs(Number(t.amount)), date: t.date })),
    walletSnapshot: wallets.map((w) => ({ name: w.name, type: w.type, balance: Number(w.balance) })),
    investmentSnapshot: investments.map((i) => ({ name: i.name, type: i.asset_type, value: Number(i.value) })),
  };

  // Save to reports table
  const title = type === "monthly"
    ? `Report — ${periodStart.slice(0, 7)}`
    : type === "quarterly"
    ? `Q Report — ${periodStart} to ${periodEnd}`
    : `Annual Report — ${periodStart.slice(0, 4)}`;

  const svc = serviceClient();
  const { data: saved, error } = await svc.from("reports").insert({
    user_id: userId,
    title,
    type,
    period_start: periodStart,
    period_end: periodEnd,
    data: reportData,
  }).select("id").maybeSingle();

  if (error) {
    console.error("Report insert error:", error);
    return c.json({ error: "Failed to save report" }, 500);
  }

  return c.json({ id: saved?.id, ...reportData });
});


// GET /reports/export?from=YYYY-MM-DD&to=YYYY-MM-DD  — CSV download
app.get("/reports/export", async (c) => {
  const auth = await authenticate(c.req.header("Authorization"));
  if (!auth) return c.json({ error: "Unauthorized" }, 401);
  const { client } = auth;

  const from = c.req.query("from") ?? new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0];
  const to   = c.req.query("to")   ?? new Date().toISOString().split("T")[0];

  const { data: txs } = await client
    .from("transactions")
    .select("date, name, type, amount, categories(name), wallets(name)")
    .gte("date", from)
    .lte("date", to)
    .order("date", { ascending: true });

  const rows = (txs ?? []).map((t: any) => [
    t.date,
    `"${(t.name ?? "").replace(/"/g, '""')}"`,
    t.type,
    Math.abs(Number(t.amount)).toFixed(2),
    `"${(t.categories?.name ?? "Uncategorized").replace(/"/g, '""')}"`,
    `"${(t.wallets?.name ?? "").replace(/"/g, '""')}"`,
  ]);

  const header = "Date,Description,Type,Amount (USD),Category,Wallet\n";
  const csv = header + rows.map((r) => r.join(",")).join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="transactions_${from}_${to}.csv"`,
    },
  });
});


// ════════════════════════════════════════════════════════════════════════════
// INVESTMENT SNAPSHOT  (capture current portfolio value for trend charts)
// ════════════════════════════════════════════════════════════════════════════
app.post("/investments/snapshot", async (c) => {
  const auth = await authenticate(c.req.header("Authorization"));
  if (!auth) return c.json({ error: "Unauthorized" }, 401);
  const { userId } = auth;

  const svc = serviceClient();
  const { error } = await svc.rpc("capture_monthly_snapshot", { p_user_id: userId });

  if (error) {
    console.error("Snapshot error:", error);
    return c.json({ error: error.message }, 500);
  }

  return c.json({ ok: true });
});


Deno.serve(app.fetch);
