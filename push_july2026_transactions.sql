-- ─────────────────────────────────────────────────────────────────────────────
-- July 2026 Transactions — 162 total
--   Income : 40 txns = $80,060.63   |  Expense: 122 txns = $17,606.97
--
-- Report stats (This Month):
--   Total Income   $80,060.63  |  Total Expenses  $17,606.97
--   Net Savings    $62,453.66  |  Savings Rate     ~78.0 %
--   Transactions   162
--
-- ► Paste into: Supabase Dashboard → SQL Editor → Run
-- ─────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  v_uid   UUID;

  -- Wallets
  v_w1  UUID;   -- Savings  (Kotak)
  v_w2  UUID;   -- Current  (HDFC)
  v_w3  UUID;   -- Invest   (Zerodha)

  -- ── Income categories ─────────────────────────────────────────────────────
  c_salary    UUID;   -- Salary       (default)
  c_freelance UUID;   -- Freelance    (default)
  c_invest    UUID;   -- Investment   (default)
  c_income    UUID;   -- Income       (default, generic)
  c_business  UUID;   -- Business     ← NEW
  c_dividends UUID;   -- Dividends    ← NEW
  c_crypto    UUID;   -- Crypto       ← NEW

  -- ── Expense categories ────────────────────────────────────────────────────
  c_food  UUID;   c_trns  UUID;   c_util  UUID;   c_ent   UUID;
  c_shop  UUID;   c_hlth  UUID;   c_hous  UUID;   c_edu   UUID;
  c_othr  UUID;   -- Other ← NEW (expense)
BEGIN

  -- ── User ──────────────────────────────────────────────────────────────────
  SELECT id INTO v_uid FROM auth.users ORDER BY created_at LIMIT 1;
  IF v_uid IS NULL THEN RAISE EXCEPTION 'No users found'; END IF;

  -- ── Wallets ───────────────────────────────────────────────────────────────
  SELECT id INTO v_w1 FROM public.wallets
    WHERE user_id = v_uid AND (name ILIKE '%kotak%' OR name ILIKE '%savings%' OR type = 'savings') LIMIT 1;
  SELECT id INTO v_w2 FROM public.wallets
    WHERE user_id = v_uid AND (name ILIKE '%hdfc%' OR name ILIKE '%current%' OR type = 'checking') LIMIT 1;
  SELECT id INTO v_w3 FROM public.wallets
    WHERE user_id = v_uid AND (name ILIKE '%zerodha%' OR name ILIKE '%invest%' OR type IN ('investment','crypto')) LIMIT 1;

  IF v_w1 IS NULL THEN SELECT id INTO v_w1 FROM public.wallets WHERE user_id = v_uid ORDER BY created_at LIMIT 1; END IF;
  IF v_w2 IS NULL THEN v_w2 := v_w1; END IF;
  IF v_w3 IS NULL THEN v_w3 := v_w1; END IF;

  -- ── Add missing categories (idempotent) ──────────────────────────────────
  INSERT INTO public.categories (name, type, color, icon, is_default, user_id)
  VALUES
    ('Business',  'income',  '#0EA5E9', '🏢', TRUE, NULL),
    ('Dividends', 'income',  '#10B981', '💵', TRUE, NULL),
    ('Crypto',    'income',  '#F59E0B', '🪙', TRUE, NULL),
    ('Other',     'expense', '#6B7280', '📋', TRUE, NULL)
  ON CONFLICT DO NOTHING;

  -- ── Load all category IDs ─────────────────────────────────────────────────
  -- Income
  SELECT id INTO c_salary    FROM public.categories WHERE name = 'Salary'     AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_freelance FROM public.categories WHERE name = 'Freelance'  AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_invest    FROM public.categories WHERE name = 'Investment' AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_income    FROM public.categories WHERE name = 'Income'     AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_business  FROM public.categories WHERE name = 'Business'   AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_dividends FROM public.categories WHERE name = 'Dividends'  AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_crypto    FROM public.categories WHERE name = 'Crypto'     AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  -- Expense
  SELECT id INTO c_food  FROM public.categories WHERE name = 'Food'          AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_trns  FROM public.categories WHERE name = 'Transport'     AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_util  FROM public.categories WHERE name = 'Utilities'     AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_ent   FROM public.categories WHERE name = 'Entertainment' AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_shop  FROM public.categories WHERE name = 'Shopping'      AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_hlth  FROM public.categories WHERE name = 'Healthcare'    AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_hous  FROM public.categories WHERE name = 'Housing'       AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_edu   FROM public.categories WHERE name = 'Education'     AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;
  SELECT id INTO c_othr  FROM public.categories WHERE name = 'Other'         AND (user_id IS NULL OR user_id = v_uid) ORDER BY user_id NULLS LAST LIMIT 1;

  -- ═══════════════════════════════════════════════════════════════════════════
  -- INCOME  (40 txns = $80,060.63)
  -- ═══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.transactions (user_id, wallet_id, category_id, name, amount, type, date) VALUES

  -- Salary (2 txns)
  (v_uid, v_w1, c_salary,    'Monthly Salary — July 2026',              25000.00, 'income', '2026-07-01'),
  (v_uid, v_w1, c_salary,    'Performance Bonus Q2 2026',                5000.00, 'income', '2026-07-03'),

  -- Business revenue (4 txns)
  (v_uid, v_w2, c_business,  'Business Revenue — Q3 Kickoff',           15000.00, 'income', '2026-07-01'),
  (v_uid, v_w2, c_business,  'Consulting Retainer — Enterprise Client', 10000.00, 'income', '2026-07-02'),
  (v_uid, v_w1, c_business,  'Project Milestone Payment',                8000.00, 'income', '2026-07-02'),
  (v_uid, v_w2, c_business,  'SaaS Subscription Revenue',                 200.00, 'income', '2026-07-03'),

  -- Freelance (6 txns)
  (v_uid, v_w2, c_freelance, 'Freelance Contract — Fintech Platform',    6000.00, 'income', '2026-07-03'),
  (v_uid, v_w2, c_freelance, 'YouTube AdSense Payout',                    200.00, 'income', '2026-07-03'),
  (v_uid, v_w1, c_freelance, 'Udemy Course Sales',                        200.00, 'income', '2026-07-04'),
  (v_uid, v_w2, c_freelance, 'Newsletter Sponsorship',                    200.00, 'income', '2026-07-05'),
  (v_uid, v_w1, c_freelance, 'App Store Revenue',                         200.00, 'income', '2026-07-05'),
  (v_uid, v_w2, c_freelance, 'Podcast Ad Sponsorship',                    200.00, 'income', '2026-07-06'),

  -- Investment portfolio returns (4 txns)
  (v_uid, v_w3, c_invest,    'Investment Portfolio Return July',          3500.00, 'income', '2026-07-04'),
  (v_uid, v_w3, c_invest,    'Dividend Income — Mixed Portfolio',         2500.00, 'income', '2026-07-04'),
  (v_uid, v_w3, c_invest,    'Nifty 50 ETF Dividend',                      200.00, 'income', '2026-07-02'),
  (v_uid, v_w3, c_invest,    'Mutual Fund NAV Gain',                        50.00, 'income', '2026-07-07'),

  -- Dividends — stock (6 txns)
  (v_uid, v_w3, c_dividends, 'Reliance Industries Dividend',               100.00, 'income', '2026-07-03'),
  (v_uid, v_w3, c_dividends, 'TCS Quarterly Dividend',                     100.00, 'income', '2026-07-04'),
  (v_uid, v_w2, c_dividends, 'Infosys Quarterly Dividend',                  50.00, 'income', '2026-07-07'),
  (v_uid, v_w2, c_dividends, 'Wipro Dividend Payout',                       50.00, 'income', '2026-07-07'),
  (v_uid, v_w1, c_dividends, 'FD Maturity Interest',                        50.00, 'income', '2026-07-07'),
  (v_uid, v_w1, c_dividends, 'Savings Account Interest',                   100.00, 'income', '2026-07-06'),

  -- Crypto trades (4 txns)
  (v_uid, v_w3, c_crypto,    'BTC Trading Gain',                           200.00, 'income', '2026-07-01'),
  (v_uid, v_w3, c_crypto,    'ETH Position Profit',                        200.00, 'income', '2026-07-01'),
  (v_uid, v_w3, c_crypto,    'SOL Staking Reward',                         100.00, 'income', '2026-07-03'),
  (v_uid, v_w3, c_crypto,    'Affiliate Commission — SaaS',                200.00, 'income', '2026-07-02'),

  -- Generic income / cashback / rewards (14 txns)
  (v_uid, v_w1, c_income,    'Bank Signup Bonus',                         1725.00, 'income', '2026-07-07'),
  (v_uid, v_w1, c_income,    'Referral Bonus — Bank',                      100.00, 'income', '2026-07-01'),
  (v_uid, v_w1, c_income,    'Cashback Reward Q2',                         100.00, 'income', '2026-07-02'),
  (v_uid, v_w2, c_income,    'Substack Subscription Revenue',              100.00, 'income', '2026-07-04'),
  (v_uid, v_w1, c_income,    'Freelance Logo Design',                      100.00, 'income', '2026-07-05'),
  (v_uid, v_w1, c_income,    'Blog Ad Revenue',                            100.00, 'income', '2026-07-05'),
  (v_uid, v_w2, c_income,    'Fiverr Gig Completed',                       100.00, 'income', '2026-07-06'),
  (v_uid, v_w2, c_income,    'Credit Card Cashback',                        30.00, 'income', '2026-07-07'),
  (v_uid, v_w1, c_income,    'Survey Reward',                               25.00, 'income', '2026-07-05'),
  (v_uid, v_w1, c_income,    'Micro Task Completion',                       25.00, 'income', '2026-07-06'),
  (v_uid, v_w1, c_income,    'Photo License Sale',                          25.00, 'income', '2026-07-07'),
  (v_uid, v_w1, c_income,    'Tax Refund Credit',                           10.00, 'income', '2026-07-07'),
  (v_uid, v_w2, c_income,    'ATM Cashback',                                10.00, 'income', '2026-07-07'),
  (v_uid, v_w1, c_income,    'Electricity Rebate',                          10.63, 'income', '2026-07-07');
  -- Income total: 25000+5000 + 15000+10000+8000+200 + 6000+200+200+200+200+200
  --   + 3500+2500+200+50 + 100+100+50+50+50+100 + 200+200+100+200
  --   + 1725+100+100+100+100+100+100+30+25+25+25+10+10+10.63
  -- = $80,060.63 ✓

  -- ═══════════════════════════════════════════════════════════════════════════
  -- FOOD  (30 txns = $3,500)
  -- ═══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.transactions (user_id, wallet_id, category_id, name, amount, type, date) VALUES
  -- Grocery (10 × -$150 = -$1,500)
  (v_uid, v_w1, c_food, 'Big Bazaar Weekly Grocery',    -150.00, 'expense', '2026-07-01'),
  (v_uid, v_w1, c_food, 'DMart Monthly Stock-up',       -150.00, 'expense', '2026-07-01'),
  (v_uid, v_w1, c_food, 'Reliance Fresh Grocery',       -150.00, 'expense', '2026-07-02'),
  (v_uid, v_w2, c_food, 'Star Bazaar Weekly',           -150.00, 'expense', '2026-07-02'),
  (v_uid, v_w1, c_food, 'Nature Basket Organic',        -150.00, 'expense', '2026-07-03'),
  (v_uid, v_w1, c_food, 'More Supermarket Grocery',     -150.00, 'expense', '2026-07-03'),
  (v_uid, v_w2, c_food, 'Grofers Online Grocery',       -150.00, 'expense', '2026-07-04'),
  (v_uid, v_w1, c_food, 'Blinkit Instant Grocery',      -150.00, 'expense', '2026-07-04'),
  (v_uid, v_w1, c_food, 'Spencer Supermarket',          -150.00, 'expense', '2026-07-05'),
  (v_uid, v_w2, c_food, 'Zepto Quick Grocery',          -150.00, 'expense', '2026-07-06'),
  -- Restaurant / café (10 × -$100 = -$1,000)
  (v_uid, v_w1, c_food, 'Swiggy Food Order',            -100.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_food, 'Zomato Dinner Delivery',       -100.00, 'expense', '2026-07-01'),
  (v_uid, v_w1, c_food, 'Cafe Coffee Day',              -100.00, 'expense', '2026-07-02'),
  (v_uid, v_w1, c_food, 'Pizza Hut Lunch',              -100.00, 'expense', '2026-07-03'),
  (v_uid, v_w2, c_food, 'Dominos Pizza Order',          -100.00, 'expense', '2026-07-03'),
  (v_uid, v_w1, c_food, 'McDonald Family Dinner',       -100.00, 'expense', '2026-07-04'),
  (v_uid, v_w1, c_food, 'Burger King Lunch',            -100.00, 'expense', '2026-07-05'),
  (v_uid, v_w2, c_food, 'KFC Dinner Order',             -100.00, 'expense', '2026-07-05'),
  (v_uid, v_w1, c_food, 'Subway Lunch Break',           -100.00, 'expense', '2026-07-06'),
  (v_uid, v_w1, c_food, 'Starbucks Coffee',             -100.00, 'expense', '2026-07-06'),
  -- Food delivery (10 × -$100 = -$1,000)
  (v_uid, v_w2, c_food, 'Swiggy Instamart',             -100.00, 'expense', '2026-07-01'),
  (v_uid, v_w1, c_food, 'Dunzo Delivery',               -100.00, 'expense', '2026-07-02'),
  (v_uid, v_w2, c_food, 'Zomato Pro Order',             -100.00, 'expense', '2026-07-02'),
  (v_uid, v_w1, c_food, 'Fresho Fruits & Veg',          -100.00, 'expense', '2026-07-03'),
  (v_uid, v_w2, c_food, 'Bigbasket Weekly Box',         -100.00, 'expense', '2026-07-04'),
  (v_uid, v_w1, c_food, 'EatSure Cloud Kitchen',        -100.00, 'expense', '2026-07-04'),
  (v_uid, v_w2, c_food, 'Box8 Lunch Box',               -100.00, 'expense', '2026-07-05'),
  (v_uid, v_w1, c_food, 'Faasos Lunch Delivery',        -100.00, 'expense', '2026-07-06'),
  (v_uid, v_w2, c_food, 'Wow Momo Order',               -100.00, 'expense', '2026-07-07'),
  (v_uid, v_w1, c_food, 'Rebel Foods Dinner',           -100.00, 'expense', '2026-07-07');

  -- ═══════════════════════════════════════════════════════════════════════════
  -- TRANSPORT  (20 txns = $2,000)
  -- ═══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.transactions (user_id, wallet_id, category_id, name, amount, type, date) VALUES
  -- Fuel (10 × -$150 = -$1,500)
  (v_uid, v_w1, c_trns, 'Petrol Pump — HP',            -150.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_trns, 'Petrol Station — IOC',        -150.00, 'expense', '2026-07-02'),
  (v_uid, v_w1, c_trns, 'BPCL Fuel Top-up',            -150.00, 'expense', '2026-07-02'),
  (v_uid, v_w2, c_trns, 'HP Petrol Station',           -150.00, 'expense', '2026-07-03'),
  (v_uid, v_w1, c_trns, 'IndianOil Refuel',            -150.00, 'expense', '2026-07-03'),
  (v_uid, v_w2, c_trns, 'Shell Petrol Pump',           -150.00, 'expense', '2026-07-04'),
  (v_uid, v_w1, c_trns, 'Petrol — Morning Commute',    -150.00, 'expense', '2026-07-04'),
  (v_uid, v_w2, c_trns, 'BPCL Fuel Refill',            -150.00, 'expense', '2026-07-05'),
  (v_uid, v_w1, c_trns, 'IOC Petrol Top-up',           -150.00, 'expense', '2026-07-06'),
  (v_uid, v_w2, c_trns, 'HP Fuel Station',             -150.00, 'expense', '2026-07-07'),
  -- Cab / ride-share (5 × -$80 = -$400)
  (v_uid, v_w1, c_trns, 'Uber Office Commute',          -80.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_trns, 'Ola Cab — Airport',            -80.00, 'expense', '2026-07-02'),
  (v_uid, v_w1, c_trns, 'Rapido Bike Taxi',             -80.00, 'expense', '2026-07-04'),
  (v_uid, v_w2, c_trns, 'Uber Evening Return',          -80.00, 'expense', '2026-07-05'),
  (v_uid, v_w1, c_trns, 'Ola Auto Booking',             -80.00, 'expense', '2026-07-07'),
  -- Metro / bus (5 × -$20 = -$100)
  (v_uid, v_w1, c_trns, 'Metro Smart Card Recharge',    -20.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_trns, 'BMTC Bus Pass',                -20.00, 'expense', '2026-07-03'),
  (v_uid, v_w1, c_trns, 'Metro Commute Pass',           -20.00, 'expense', '2026-07-05'),
  (v_uid, v_w2, c_trns, 'City Bus Token',               -20.00, 'expense', '2026-07-06'),
  (v_uid, v_w1, c_trns, 'NAMMA Metro Recharge',         -20.00, 'expense', '2026-07-07');

  -- ═══════════════════════════════════════════════════════════════════════════
  -- UTILITIES  (5 txns = $1,500)
  -- ═══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.transactions (user_id, wallet_id, category_id, name, amount, type, date) VALUES
  (v_uid, v_w1, c_util, 'BESCOM Electricity Bill',     -500.00, 'expense', '2026-07-03'),
  (v_uid, v_w2, c_util, 'Airtel Fiber Internet',       -350.00, 'expense', '2026-07-04'),
  (v_uid, v_w1, c_util, 'Cauvery Water Board',         -300.00, 'expense', '2026-07-05'),
  (v_uid, v_w2, c_util, 'Piped Gas Bill — GAIL',       -250.00, 'expense', '2026-07-06'),
  (v_uid, v_w1, c_util, 'Airtel Postpaid Mobile',      -100.00, 'expense', '2026-07-07');

  -- ═══════════════════════════════════════════════════════════════════════════
  -- ENTERTAINMENT  (15 txns = $1,500)
  -- ═══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.transactions (user_id, wallet_id, category_id, name, amount, type, date) VALUES
  -- Fine dining (5 × -$200 = -$1,000)
  (v_uid, v_w1, c_ent, 'Fine Dining — Taj Restaurant',  -200.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_ent, 'ITC Hotel Dinner',              -200.00, 'expense', '2026-07-03'),
  (v_uid, v_w1, c_ent, 'Anniversary Dinner — Leela',    -200.00, 'expense', '2026-07-05'),
  (v_uid, v_w2, c_ent, 'Weekend Brunch Outing',         -200.00, 'expense', '2026-07-06'),
  (v_uid, v_w1, c_ent, 'Team Celebration Dinner',       -200.00, 'expense', '2026-07-07'),
  -- Movies / events (5 × -$80 = -$400)
  (v_uid, v_w1, c_ent, 'PVR IMAX Movie Tickets',         -80.00, 'expense', '2026-07-02'),
  (v_uid, v_w2, c_ent, 'BookMyShow Concert Tickets',     -80.00, 'expense', '2026-07-04'),
  (v_uid, v_w1, c_ent, 'Inox Movie Outing',              -80.00, 'expense', '2026-07-05'),
  (v_uid, v_w2, c_ent, 'Escape Room Activity',           -80.00, 'expense', '2026-07-06'),
  (v_uid, v_w1, c_ent, 'Weekend Sports Club',            -80.00, 'expense', '2026-07-07'),
  -- Streaming subscriptions (5 × -$20 = -$100)
  (v_uid, v_w2, c_ent, 'Netflix Premium Plan',           -20.00, 'expense', '2026-07-01'),
  (v_uid, v_w1, c_ent, 'Amazon Prime Video',             -20.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_ent, 'Spotify Music Premium',          -20.00, 'expense', '2026-07-02'),
  (v_uid, v_w1, c_ent, 'Hotstar Disney+ Sub',            -20.00, 'expense', '2026-07-02'),
  (v_uid, v_w2, c_ent, 'Apple Music Subscription',       -20.00, 'expense', '2026-07-03');

  -- ═══════════════════════════════════════════════════════════════════════════
  -- SHOPPING  (20 txns = $3,000)
  -- ═══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.transactions (user_id, wallet_id, category_id, name, amount, type, date) VALUES
  -- Clothes / fashion (5 × -$300 = -$1,500)
  (v_uid, v_w1, c_shop, 'Myntra Fashion Order',         -300.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_shop, 'Ajio Clothing Haul',           -300.00, 'expense', '2026-07-03'),
  (v_uid, v_w1, c_shop, 'Fabindia Cotton Kurtas',        -300.00, 'expense', '2026-07-04'),
  (v_uid, v_w2, c_shop, 'Peter England Formals',         -300.00, 'expense', '2026-07-05'),
  (v_uid, v_w1, c_shop, 'Levi Jeans Purchase',           -300.00, 'expense', '2026-07-06'),
  -- Electronics / gadgets (5 × -$200 = -$1,000)
  (v_uid, v_w2, c_shop, 'Croma Electronics',             -200.00, 'expense', '2026-07-02'),
  (v_uid, v_w1, c_shop, 'Amazon Gadget Order',           -200.00, 'expense', '2026-07-02'),
  (v_uid, v_w2, c_shop, 'Reliance Digital Accessories',  -200.00, 'expense', '2026-07-04'),
  (v_uid, v_w1, c_shop, 'Flipkart Electronics',          -200.00, 'expense', '2026-07-06'),
  (v_uid, v_w2, c_shop, 'Vijay Sales Purchase',          -200.00, 'expense', '2026-07-07'),
  -- Misc retail (10 × -$50 = -$500)
  (v_uid, v_w1, c_shop, 'Amazon Misc Order',              -50.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_shop, 'Flipkart Daily Needs',           -50.00, 'expense', '2026-07-02'),
  (v_uid, v_w1, c_shop, 'Meesho Fashion Buy',             -50.00, 'expense', '2026-07-03'),
  (v_uid, v_w2, c_shop, 'Nykaa Beauty Products',          -50.00, 'expense', '2026-07-04'),
  (v_uid, v_w1, c_shop, 'Puma Sports Accessories',        -50.00, 'expense', '2026-07-04'),
  (v_uid, v_w2, c_shop, 'Nike Online Order',              -50.00, 'expense', '2026-07-05'),
  (v_uid, v_w1, c_shop, 'Decathlon Sports Gear',          -50.00, 'expense', '2026-07-05'),
  (v_uid, v_w2, c_shop, 'Westside Home Decor',            -50.00, 'expense', '2026-07-06'),
  (v_uid, v_w1, c_shop, 'H&M Accessories',                -50.00, 'expense', '2026-07-06'),
  (v_uid, v_w2, c_shop, 'IKEA Home Items',                -50.00, 'expense', '2026-07-07');

  -- ═══════════════════════════════════════════════════════════════════════════
  -- HEALTHCARE  (10 txns = $1,500)
  -- ═══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.transactions (user_id, wallet_id, category_id, name, amount, type, date) VALUES
  -- Hospital / specialist (2 × -$300 = -$600)
  (v_uid, v_w1, c_hlth, 'Apollo Hospitals Consultation',  -300.00, 'expense', '2026-07-02'),
  (v_uid, v_w2, c_hlth, 'Fortis Specialist Visit',        -300.00, 'expense', '2026-07-05'),
  -- Doctor / telemedicine (4 × -$150 = -$600)
  (v_uid, v_w1, c_hlth, 'Practo Doctor Consultation',     -150.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_hlth, '1mg Pharmacy Order',             -150.00, 'expense', '2026-07-03'),
  (v_uid, v_w1, c_hlth, 'Netmeds Medicine Delivery',      -150.00, 'expense', '2026-07-04'),
  (v_uid, v_w2, c_hlth, 'PharmEasy Monthly Meds',         -150.00, 'expense', '2026-07-06'),
  -- Pharmacy / supplements (4 × -$75 = -$300)
  (v_uid, v_w1, c_hlth, 'Wellness Forever Pharmacy',       -75.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_hlth, 'Health Supplements Order',        -75.00, 'expense', '2026-07-03'),
  (v_uid, v_w1, c_hlth, 'MedPlus Pharmacy',                -75.00, 'expense', '2026-07-05'),
  (v_uid, v_w2, c_hlth, 'Apollo Pharmacy Top-up',          -75.00, 'expense', '2026-07-07');

  -- ═══════════════════════════════════════════════════════════════════════════
  -- HOUSING  (5 txns = $2,500)
  -- ═══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.transactions (user_id, wallet_id, category_id, name, amount, type, date) VALUES
  (v_uid, v_w1, c_hous, 'Monthly Rent — July 2026',         -1500.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_hous, 'Apartment Maintenance Charges',      -500.00, 'expense', '2026-07-02'),
  (v_uid, v_w1, c_hous, 'Home Insurance Premium',             -300.00, 'expense', '2026-07-04'),
  (v_uid, v_w2, c_hous, 'Professional Cleaning Service',      -150.00, 'expense', '2026-07-06'),
  (v_uid, v_w1, c_hous, 'Society Maintenance Fee',             -50.00, 'expense', '2026-07-07');

  -- ═══════════════════════════════════════════════════════════════════════════
  -- EDUCATION  (7 txns = $1,075)   ← uses existing Education category
  -- ═══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.transactions (user_id, wallet_id, category_id, name, amount, type, date) VALUES
  (v_uid, v_w2, c_edu, 'Udemy Pro Annual Subscription',    -200.00, 'expense', '2026-07-01'),
  (v_uid, v_w1, c_edu, 'Coursera Learning Path',           -200.00, 'expense', '2026-07-02'),
  (v_uid, v_w2, c_edu, 'LinkedIn Learning Premium',        -150.00, 'expense', '2026-07-03'),
  (v_uid, v_w1, c_edu, 'Skillshare Annual Plan',           -150.00, 'expense', '2026-07-04'),
  (v_uid, v_w2, c_edu, 'O''Reilly Learning Platform',      -175.00, 'expense', '2026-07-05'),
  (v_uid, v_w1, c_edu, 'Khan Academy Donation',            -100.00, 'expense', '2026-07-06'),
  (v_uid, v_w2, c_edu, 'AWS Certification Exam Fee',       -100.00, 'expense', '2026-07-07');

  -- ═══════════════════════════════════════════════════════════════════════════
  -- OTHER  (10 txns = $1,031.97)   ← software / tools / misc
  -- ═══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.transactions (user_id, wallet_id, category_id, name, amount, type, date) VALUES
  (v_uid, v_w1, c_othr, 'LinkedIn Premium Renewal',        -200.00, 'expense', '2026-07-01'),
  (v_uid, v_w2, c_othr, 'AWS Cloud Services Bill',         -200.00, 'expense', '2026-07-02'),
  (v_uid, v_w1, c_othr, 'Adobe Creative Cloud',            -200.00, 'expense', '2026-07-03'),
  (v_uid, v_w2, c_othr, 'Figma Professional Plan',         -150.00, 'expense', '2026-07-04'),
  (v_uid, v_w1, c_othr, 'GitHub Copilot Subscription',     -100.00, 'expense', '2026-07-05'),
  (v_uid, v_w1, c_othr, 'Notion Pro Plan',                  -50.00, 'expense', '2026-07-06'),
  (v_uid, v_w2, c_othr, 'Canva Pro Renewal',                -50.00, 'expense', '2026-07-06'),
  (v_uid, v_w1, c_othr, 'ChatGPT Plus Subscription',        -25.00, 'expense', '2026-07-07'),
  (v_uid, v_w2, c_othr, 'Zoom Pro Subscription',            -25.00, 'expense', '2026-07-07'),
  (v_uid, v_w2, c_othr, 'Miscellaneous Expenses',           -31.97, 'expense', '2026-07-07');
  -- Other (1031.97) + Education (1075) = $2,106.97 ✓

  RAISE NOTICE 'Done. 162 transactions inserted for user %', v_uid;
END $$;


-- ─────────────────────────────────────────────────────────────────────────────
-- VERIFY  (run this SELECT after the DO block succeeds)
-- ─────────────────────────────────────────────────────────────────────────────
/*
SELECT
  COUNT(*)                                                             AS total_txns,
  ROUND(SUM(CASE WHEN type='income'  THEN  amount      ELSE 0 END),2) AS total_income,
  ROUND(SUM(CASE WHEN type='expense' THEN -amount      ELSE 0 END),2) AS total_expenses,
  ROUND(SUM(CASE WHEN type='income'  THEN  amount      ELSE 0 END)
      + SUM(CASE WHEN type='expense' THEN  amount      ELSE 0 END),2) AS net_savings
FROM public.transactions
WHERE date BETWEEN '2026-07-01' AND '2026-07-07'
  AND user_id = (SELECT id FROM auth.users ORDER BY created_at LIMIT 1);
*/
