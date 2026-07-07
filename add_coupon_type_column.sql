-- Run this once in Supabase SQL Editor to add the coupon_type column to goals
ALTER TABLE public.goals ADD COLUMN IF NOT EXISTS coupon_type TEXT DEFAULT 'Amazon';
