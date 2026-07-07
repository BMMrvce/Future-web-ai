CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";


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

CREATE INDEX idx_transactions_user_id   ON public.transactions(user_id);
CREATE INDEX idx_transactions_wallet_id ON public.transactions(wallet_id);
CREATE INDEX idx_transactions_date      ON public.transactions(date DESC);

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own transactions"
  ON public.transactions FOR ALL
  USING (auth.uid() = user_id);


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


CREATE OR REPLACE FUNCTION public.sync_wallet_balance()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.wallets SET balance = balance + NEW.amount WHERE id = NEW.wallet_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.wallets SET balance = balance - OLD.amount WHERE id = OLD.wallet_id;
  ELSIF TG_OP = 'UPDATE' THEN
    UPDATE public.wallets SET balance = balance - OLD.amount + NEW.amount WHERE id = NEW.wallet_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sync_wallet_balance
  AFTER INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.sync_wallet_balance();


INSERT INTO public.categories (name, type, color, icon, is_default, user_id) VALUES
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


-- ============================================================================
-- Admin module additions — run these blocks in order in the Supabase SQL Editor
-- ============================================================================

-- 1. Admin flag + email on profiles (anon client can't read auth.users, so we
--    mirror the email onto profiles for the admin user list)
ALTER TABLE public.profiles ADD COLUMN is_admin BOOLEAN DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN email TEXT;

-- Backfill existing rows from auth.users
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id;

-- Keep new signups in sync (replaces the original handle_new_user)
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


-- 2. is_admin() helper — SECURITY DEFINER so it can read profiles.is_admin
--    without recursing through the RLS policies it's used inside of
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid()), FALSE);
$$;


-- 3. activity_logs — minimal login / page-view log written by the client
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


-- 4. Admin read-all policies — additional permissive SELECT policies, so
--    regular users keep their existing "own rows only" access via the
--    policies defined above and admins additionally see every row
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


-- 5. One-time step — run manually for your own account once the above is applied:
-- UPDATE public.profiles SET is_admin = true WHERE email = 'your@email.com';
