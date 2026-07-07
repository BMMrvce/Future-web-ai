# FutureWallet AI — Supabase Database Schema

## Project Info

| Key | Value |
|---|---|
| Project ID | `kzooqzhzvwiuscojfaih` |
| Region | Set during project creation |
| Auth | Supabase Auth (built-in) |

---

## Step 1 — Enable Extensions

Run once in the **SQL Editor**:

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
```

---

## Step 2 — Create Tables

Paste each block in the **SQL Editor** and run in order.

---

### profiles

Extends `auth.users`. Created automatically on sign-up via trigger.

```sql
CREATE TABLE public.profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name       TEXT,
  phone           TEXT,
  occupation      TEXT,
  avatar_url      TEXT,
  income_range    TEXT,
  risk_profile    TEXT CHECK (risk_profile IN ('conservative', 'moderate', 'aggressive')) DEFAULT 'moderate',
  financial_score INTEGER DEFAULT 0,
  membership_tier TEXT CHECK (membership_tier IN ('free', 'premium')) DEFAULT 'free',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);
```

---

### categories

Shared lookup table for transaction categories (seeded below).

```sql
CREATE TABLE public.categories (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name       TEXT NOT NULL,
  type       TEXT CHECK (type IN ('income', 'expense', 'both')) DEFAULT 'expense',
  color      TEXT DEFAULT '#8B5CF6',
  icon       TEXT,
  is_default BOOLEAN DEFAULT TRUE,
  user_id    UUID REFERENCES public.profiles(id) ON DELETE CASCADE
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view default or own categories"
  ON public.categories FOR SELECT
  USING (is_default = TRUE OR auth.uid() = user_id);

CREATE POLICY "Users can insert own categories"
  ON public.categories FOR INSERT
  WITH CHECK (auth.uid() = user_id AND is_default = FALSE);

CREATE POLICY "Users can update own categories"
  ON public.categories FOR UPDATE
  USING (auth.uid() = user_id AND is_default = FALSE);

CREATE POLICY "Users can delete own categories"
  ON public.categories FOR DELETE
  USING (auth.uid() = user_id AND is_default = FALSE);
```

---

### wallets

```sql
CREATE TABLE public.wallets (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  type         TEXT CHECK (type IN ('checking', 'savings', 'credit', 'crypto', 'investment', 'other')) NOT NULL,
  balance      NUMERIC(15, 2) DEFAULT 0,
  credit_limit NUMERIC(15, 2),
  currency     TEXT DEFAULT 'USD',
  color        TEXT DEFAULT 'from-purple-600 to-purple-400',
  is_active    BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own wallets"
  ON public.wallets FOR ALL
  USING (auth.uid() = user_id);
```

---

### transactions

```sql
CREATE TABLE public.transactions (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  wallet_id   UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id),
  name        TEXT NOT NULL,
  amount      NUMERIC(15, 2) NOT NULL,
  type        TEXT CHECK (type IN ('income', 'expense', 'transfer')) NOT NULL,
  date        DATE NOT NULL DEFAULT CURRENT_DATE,
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX idx_transactions_wallet_id ON public.transactions(wallet_id);
CREATE INDEX idx_transactions_date ON public.transactions(date DESC);

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own transactions"
  ON public.transactions FOR ALL
  USING (auth.uid() = user_id);
```

---

### goals

```sql
CREATE TABLE public.goals (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  target_amount  NUMERIC(15, 2) NOT NULL,
  current_amount NUMERIC(15, 2) DEFAULT 0,
  deadline       DATE,
  category       TEXT,
  icon           TEXT DEFAULT '🎯',
  color          TEXT DEFAULT 'from-purple-600 to-purple-400',
  status         TEXT CHECK (status IN ('active', 'completed', 'paused')) DEFAULT 'active',
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own goals"
  ON public.goals FOR ALL
  USING (auth.uid() = user_id);
```

---

### investments

```sql
CREATE TABLE public.investments (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id               UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  asset_type            TEXT CHECK (asset_type IN ('stocks', 'mutual_funds', 'gold', 'crypto', 'fixed_deposits', 'other')) NOT NULL,
  name                  TEXT NOT NULL,
  symbol                TEXT,
  units                 NUMERIC(18, 6) DEFAULT 0,
  purchase_price        NUMERIC(15, 2) DEFAULT 0,
  current_price         NUMERIC(15, 2) DEFAULT 0,
  value                 NUMERIC(15, 2) GENERATED ALWAYS AS (units * current_price) STORED,
  allocation_percentage NUMERIC(5, 2) DEFAULT 0,
  color                 TEXT DEFAULT '#8B5CF6',
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own investments"
  ON public.investments FOR ALL
  USING (auth.uid() = user_id);
```

---

### investment_snapshots

Monthly portfolio value history for the performance chart.

```sql
CREATE TABLE public.investment_snapshots (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  portfolio_value NUMERIC(15, 2) NOT NULL,
  snapshot_month  DATE NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_snapshot_user_month
  ON public.investment_snapshots(user_id, snapshot_month);

ALTER TABLE public.investment_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own snapshots"
  ON public.investment_snapshots FOR ALL
  USING (auth.uid() = user_id);
```

---

### ai_conversations

Persists AI Advisor chat history per user.

```sql
CREATE TABLE public.ai_conversations (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role       TEXT CHECK (role IN ('user', 'assistant')) NOT NULL,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_conversations_user_id ON public.ai_conversations(user_id);

ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own conversations"
  ON public.ai_conversations FOR ALL
  USING (auth.uid() = user_id);
```

---

### notifications

```sql
CREATE TABLE public.notifications (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  message    TEXT NOT NULL,
  type       TEXT CHECK (type IN ('info', 'success', 'warning', 'error')) DEFAULT 'info',
  is_read    BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread
  ON public.notifications(user_id, is_read);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own notifications"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id);
```

---

### reports

```sql
CREATE TABLE public.reports (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  type         TEXT CHECK (type IN ('monthly', 'quarterly', 'annual', 'custom')) DEFAULT 'monthly',
  period_start DATE NOT NULL,
  period_end   DATE NOT NULL,
  data         JSONB DEFAULT '{}',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own reports"
  ON public.reports FOR ALL
  USING (auth.uid() = user_id);
```

---

## Step 3 — Triggers

### Auto-update `updated_at` on every table

```sql
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.wallets
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.goals
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.investments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
```

### Auto-create profile row on sign-up

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### Auto-update wallet balance after each transaction

```sql
CREATE OR REPLACE FUNCTION public.sync_wallet_balance()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.wallets
    SET balance = balance + NEW.amount
    WHERE id = NEW.wallet_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.wallets
    SET balance = balance - OLD.amount
    WHERE id = OLD.wallet_id;
  ELSIF TG_OP = 'UPDATE' THEN
    UPDATE public.wallets
    SET balance = balance - OLD.amount + NEW.amount
    WHERE id = NEW.wallet_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sync_wallet_balance
  AFTER INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.sync_wallet_balance();
```

---

## Step 4 — Seed Default Categories

```sql
INSERT INTO public.categories (name, type, color, icon, is_default, user_id)
VALUES
  ('Income',        'income',   '#10B981', '💰', TRUE, NULL),
  ('Salary',        'income',   '#10B981', '💼', TRUE, NULL),
  ('Freelance',     'income',   '#6EE7B7', '💻', TRUE, NULL),
  ('Investment',    'income',   '#3B82F6', '📈', TRUE, NULL),
  ('Housing',       'expense',  '#8B5CF6', '🏠', TRUE, NULL),
  ('Food',          'expense',  '#3B82F6', '🍔', TRUE, NULL),
  ('Transport',     'expense',  '#10B981', '🚗', TRUE, NULL),
  ('Utilities',     'expense',  '#F59E0B', '⚡', TRUE, NULL),
  ('Entertainment', 'expense',  '#EF4444', '🎬', TRUE, NULL),
  ('Healthcare',    'expense',  '#EC4899', '🏥', TRUE, NULL),
  ('Education',     'expense',  '#6366F1', '📚', TRUE, NULL),
  ('Shopping',      'expense',  '#F97316', '🛍️', TRUE, NULL),
  ('Travel',        'expense',  '#14B8A6', '✈️', TRUE, NULL),
  ('Transfer',      'both',     '#9CA3AF', '🔄', TRUE, NULL);
```

---

## Step 4.5 — Admin Module Additions

Run these blocks in order in the **SQL Editor** to add an admin panel on top of the existing schema.

### Add `is_admin` and `email` to `profiles`

The anon-key client can't read `auth.users`, so `email` is mirrored onto `profiles` for the admin user list, and `is_admin` gates access to the admin panel.

```sql
ALTER TABLE public.profiles ADD COLUMN is_admin BOOLEAN DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN email TEXT;

-- Backfill existing rows from auth.users
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id;
```

Update the sign-up trigger so new accounts get `email` populated automatically (replaces the function from Step 3):

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, email)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url',
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### `is_admin()` helper

`SECURITY DEFINER` lets it read `profiles.is_admin` without recursing through the RLS policies it's used inside of.

```sql
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid()), FALSE);
$$;
```

### `activity_logs` — minimal login / page-view log

Written directly by the client on login and on every page navigation.

```sql
CREATE TABLE public.activity_logs (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action     TEXT NOT NULL,        -- 'login' | 'page_view'
  path       TEXT,                 -- route path for page_view events
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_user_id ON public.activity_logs(user_id);
CREATE INDEX idx_activity_logs_created ON public.activity_logs(created_at DESC);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own activity"
  ON public.activity_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all activity"
  ON public.activity_logs FOR SELECT
  USING (public.is_admin());
```

### Admin read-all policies

These add *additional* permissive `SELECT` policies — Postgres OR's multiple permissive policies together for the same command, so regular users keep their existing "own rows only" access via the policies from Steps 2–3, and admins additionally see every row.

```sql
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can view all wallets"
  ON public.wallets FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can view all transactions"
  ON public.transactions FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can view all investments"
  ON public.investments FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can view all ai_conversations"
  ON public.ai_conversations FOR SELECT USING (public.is_admin());
```

### Make yourself an admin

One-time manual step — run this for your own account once everything above is applied:

```sql
UPDATE public.profiles SET is_admin = true WHERE email = 'your@email.com';
```

---

## Step 5 — Connect Supabase to the App

### Install the client

```bash
npm install @supabase/supabase-js
```

### Create the client singleton

Create `src/lib/supabase.ts`:

```ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://kzooqzhzvwiuscojfaih.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt6b29xemh6dndpdXNjb2pmYWloIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3MjMyNjMsImV4cCI6MjA5NjI5OTI2M30.2EBV6Lrawg8ALO5NvGVT0oA6c_E9fmMZ5Ya8UHbyB14'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

### Auth — sign in example

```ts
import { supabase } from '@/lib/supabase'

// Sign up
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'password123',
  options: { data: { full_name: 'Alex Johnson' } }
})

// Sign in
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123'
})

// Sign out
await supabase.auth.signOut()

// Get current user
const { data: { user } } = await supabase.auth.getUser()
```

### Data — query examples

```ts
// Fetch all wallets for current user
const { data: wallets } = await supabase
  .from('wallets')
  .select('*')
  .order('created_at', { ascending: false })

// Fetch recent transactions with category join
const { data: transactions } = await supabase
  .from('transactions')
  .select('*, categories(name, color, icon), wallets(name)')
  .order('date', { ascending: false })
  .limit(20)

// Fetch active goals
const { data: goals } = await supabase
  .from('goals')
  .select('*')
  .eq('status', 'active')
  .order('deadline', { ascending: true })

// Fetch investments with portfolio total
const { data: investments } = await supabase
  .from('investments')
  .select('*')

// Add a transaction
const { data, error } = await supabase
  .from('transactions')
  .insert({
    wallet_id: '<wallet-uuid>',
    category_id: '<category-uuid>',
    name: 'Grocery Store',
    amount: -250,
    type: 'expense',
    date: '2026-06-05'
  })
  .select()
  .single()

// Real-time wallet balance updates
const channel = supabase
  .channel('wallets')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'wallets' }, payload => {
    console.log('Wallet changed:', payload)
  })
  .subscribe()
```

---

## Table Relationship Diagram

```
auth.users
    │
    └── profiles (1:1)
            │
            ├── wallets (1:N)
            │       │
            │       └── transactions (1:N)
            │               │
            │               └── categories (N:1)
            │
            ├── goals (1:N)
            │
            ├── investments (1:N)
            │       │
            │       └── investment_snapshots (1:N)
            │
            ├── ai_conversations (1:N)
            ├── notifications (1:N)
            └── reports (1:N)
```

---

## Supabase Dashboard Checklist

- [ ] Run all SQL blocks in order (Step 1 → 5)
- [ ] Verify RLS is **enabled** on every table (Authentication → Policies)
- [ ] Enable **Email** provider (Authentication → Providers)
- [ ] Optionally enable Google / Apple OAuth (Authentication → Providers)
- [ ] Set **Site URL** to `http://localhost:5173` for local dev (Authentication → URL Configuration)
- [ ] Add production URL to **Redirect URLs** before deploying
