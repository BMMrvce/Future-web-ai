-- =============================================================================
-- FutureWallet AI  –  Notification Triggers + Financial Score
-- =============================================================================
-- Run this in the Supabase SQL Editor AFTER applying schema.sql.
-- Safe to run multiple times (uses CREATE OR REPLACE / IF NOT EXISTS).
-- =============================================================================


-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Helper: insert a notification without duplicating within a short window
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.notify_user(
  p_user_id UUID,
  p_title   TEXT,
  p_message TEXT,
  p_type    TEXT DEFAULT 'info'
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- Deduplicate: skip if the same title was already sent in the last 60 minutes
  IF EXISTS (
    SELECT 1 FROM public.notifications
    WHERE user_id = p_user_id
      AND title = p_title
      AND created_at > NOW() - INTERVAL '60 minutes'
  ) THEN
    RETURN;
  END IF;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (p_user_id, p_title, p_message, p_type);
END;
$$;


-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Goal completion / milestone notifications
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.trg_goal_milestone()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  old_pct NUMERIC;
  new_pct NUMERIC;
BEGIN
  IF NEW.target_amount = 0 THEN RETURN NEW; END IF;

  old_pct := COALESCE(OLD.current_amount, 0) / NEW.target_amount * 100;
  new_pct := NEW.current_amount           / NEW.target_amount * 100;

  -- 100 % — goal reached
  IF new_pct >= 100 AND old_pct < 100 THEN
    UPDATE public.goals SET status = 'completed' WHERE id = NEW.id;
    PERFORM public.notify_user(
      NEW.user_id,
      '🎉 Goal Reached: ' || NEW.name,
      'Congratulations! You''ve fully funded your "' || NEW.name || '" goal of $' ||
        TO_CHAR(NEW.target_amount, 'FM999,999,990.00') || '. Amazing work!',
      'success'
    );
  -- 75 % milestone
  ELSIF new_pct >= 75 AND old_pct < 75 THEN
    PERFORM public.notify_user(
      NEW.user_id,
      '🚀 75% there: ' || NEW.name,
      'You''re 75% of the way to your "' || NEW.name || '" goal. Keep going!',
      'info'
    );
  -- 50 % milestone
  ELSIF new_pct >= 50 AND old_pct < 50 THEN
    PERFORM public.notify_user(
      NEW.user_id,
      '⚡ Halfway there: ' || NEW.name,
      'You''ve crossed the 50% mark on your "' || NEW.name || '" goal. Momentum is building!',
      'info'
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS goal_milestone_trg ON public.goals;
CREATE TRIGGER goal_milestone_trg
  AFTER INSERT OR UPDATE OF current_amount ON public.goals
  FOR EACH ROW EXECUTE FUNCTION public.trg_goal_milestone();


-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Large-transaction alert  (absolute value > $500 for an expense)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.trg_large_transaction()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NEW.type = 'expense' AND ABS(NEW.amount) > 500 THEN
    PERFORM public.notify_user(
      NEW.user_id,
      '⚠️ Large Expense Detected',
      'A transaction of $' || TO_CHAR(ABS(NEW.amount), 'FM999,999,990.00') ||
        ' was recorded for "' || NEW.name || '". Please verify this charge.',
      'warning'
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS large_transaction_trg ON public.transactions;
CREATE TRIGGER large_transaction_trg
  AFTER INSERT ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.trg_large_transaction();


-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Low wallet balance alert  (balance drops below $200 for checking/savings)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.trg_low_balance()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NEW.type IN ('checking', 'savings')
    AND NEW.balance < 200
    AND NEW.balance >= 0
    AND (OLD.balance IS NULL OR OLD.balance >= 200)
  THEN
    PERFORM public.notify_user(
      NEW.user_id,
      '🔴 Low Balance: ' || NEW.name,
      'Your "' || NEW.name || '" account balance has dropped to $' ||
        TO_CHAR(NEW.balance, 'FM999,999,990.00') || '. Consider topping it up.',
      'warning'
    );
  END IF;

  -- Overdraft alert
  IF NEW.type IN ('checking', 'savings') AND NEW.balance < 0 THEN
    PERFORM public.notify_user(
      NEW.user_id,
      '🚨 Overdraft: ' || NEW.name,
      'Your "' || NEW.name || '" account is overdrawn by $' ||
        TO_CHAR(ABS(NEW.balance), 'FM999,999,990.00') || '. Take action immediately.',
      'error'
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS low_balance_trg ON public.wallets;
CREATE TRIGGER low_balance_trg
  AFTER UPDATE OF balance ON public.wallets
  FOR EACH ROW EXECUTE FUNCTION public.trg_low_balance();


-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Financial Score auto-update
--    Recalculates and persists financial_score on profiles whenever
--    transactions change, based on the last 90 days of data.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.recalculate_financial_score(p_user_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_income  NUMERIC := 0;
  v_expense NUMERIC := 0;
  v_savings_rate NUMERIC := 0;
  v_goal_avg_pct NUMERIC := 0;
  v_has_emergency BOOLEAN := FALSE;
  v_score   INTEGER;
BEGIN
  -- Income & expense over last 90 days
  SELECT
    COALESCE(SUM(CASE WHEN type = 'income'  THEN  amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN type = 'expense' THEN -amount ELSE 0 END), 0)
  INTO v_income, v_expense
  FROM public.transactions
  WHERE user_id = p_user_id
    AND date >= CURRENT_DATE - INTERVAL '90 days';

  -- Savings rate (0–1)
  IF v_income > 0 THEN
    v_savings_rate := GREATEST(0, (v_income - v_expense) / v_income);
  END IF;

  -- Average goal progress
  SELECT COALESCE(AVG(
    CASE WHEN target_amount > 0
         THEN LEAST(current_amount / target_amount, 1)
         ELSE 0 END
  ), 0)
  INTO v_goal_avg_pct
  FROM public.goals
  WHERE user_id = p_user_id AND status = 'active';

  -- Emergency fund check (any savings wallet with balance > $1000)
  SELECT EXISTS(
    SELECT 1 FROM public.wallets
    WHERE user_id = p_user_id AND type = 'savings' AND balance > 1000
  ) INTO v_has_emergency;

  -- Score formula (0–100)
  --   40 pts  savings rate contribution  (rate * 40)
  --   30 pts  expense control            (1 - expense/income) * 30, floor 0
  --   20 pts  goal progress
  --   10 pts  emergency fund present
  v_score := ROUND(
    LEAST(v_savings_rate, 1) * 40
    + CASE WHEN v_income > 0 THEN GREATEST(0, (1 - v_expense / v_income)) * 30 ELSE 0 END
    + v_goal_avg_pct * 20
    + CASE WHEN v_has_emergency THEN 10 ELSE 0 END
  );

  UPDATE public.profiles
  SET financial_score = GREATEST(0, LEAST(100, v_score))
  WHERE id = p_user_id;
END;
$$;

-- Trigger: recalculate score after each transaction change
CREATE OR REPLACE FUNCTION public.trg_update_financial_score()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  PERFORM public.recalculate_financial_score(
    CASE TG_OP WHEN 'DELETE' THEN OLD.user_id ELSE NEW.user_id END
  );
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS update_financial_score_trg ON public.transactions;
CREATE TRIGGER update_financial_score_trg
  AFTER INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.trg_update_financial_score();


-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Fix sync_wallet_balance for TRANSFER type
--    The original trigger always used NEW.wallet_id on UPDATE, which breaks
--    transfers between wallets. This replacement also handles wallet changes.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.sync_wallet_balance()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.wallets SET balance = balance + NEW.amount WHERE id = NEW.wallet_id;

  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.wallets SET balance = balance - OLD.amount WHERE id = OLD.wallet_id;

  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.wallet_id = OLD.wallet_id THEN
      -- Same wallet: reverse old, apply new
      UPDATE public.wallets
      SET balance = balance - OLD.amount + NEW.amount
      WHERE id = NEW.wallet_id;
    ELSE
      -- Wallet changed: debit old wallet, credit new wallet
      UPDATE public.wallets SET balance = balance - OLD.amount WHERE id = OLD.wallet_id;
      UPDATE public.wallets SET balance = balance + NEW.amount WHERE id = NEW.wallet_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

-- The trigger itself already exists from schema.sql; replace the function is enough.
-- If it doesn't exist yet, create it:
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'sync_wallet_balance'
      AND tgrelid = 'public.transactions'::regclass
  ) THEN
    EXECUTE '
      CREATE TRIGGER sync_wallet_balance
        AFTER INSERT OR UPDATE OR DELETE ON public.transactions
        FOR EACH ROW EXECUTE FUNCTION public.sync_wallet_balance()
    ';
  END IF;
END $$;


-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Investment snapshot helper
--    Call manually or via a scheduled Postgres cron job (pg_cron extension).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.capture_monthly_snapshot(p_user_id UUID DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_uid UUID;
  v_total NUMERIC;
  v_month DATE := DATE_TRUNC('month', CURRENT_DATE);
BEGIN
  FOR v_uid IN
    SELECT DISTINCT user_id FROM public.investments
    WHERE (p_user_id IS NULL OR user_id = p_user_id)
  LOOP
    SELECT COALESCE(SUM(value), 0)
    INTO v_total
    FROM public.investments
    WHERE user_id = v_uid;

    INSERT INTO public.investment_snapshots (user_id, portfolio_value, snapshot_month)
    VALUES (v_uid, v_total, v_month)
    ON CONFLICT (user_id, snapshot_month)
    DO UPDATE SET portfolio_value = EXCLUDED.portfolio_value;
  END LOOP;
END;
$$;
