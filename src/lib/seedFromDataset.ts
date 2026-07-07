/**
 * Seeds the app with real-looking data derived from the provided
 * credit-card / user dataset (client_id 825 from users_data.csv +
 * their 4 cards from cards_data.csv).
 *
 * User profile (client 825):
 *   Age 53 | Female | Yearly income $59,696 | Credit score 787
 *   Total debt $127,613 | 5 cards issued
 *
 * Card mapping:
 *   Card 4524  Visa Debit       $24,295 limit  → Wells Fargo Savings
 *   Card 2731  Visa Debit       $21,968 limit  → Bank of America Checking
 *   Card 3701  Visa Debit       $46,414 limit  → Chase High-Yield Savings
 *   Card 42    Visa Credit      $12,400 limit  → Visa Platinum CC
 */

import { supabase } from './supabase'

export async function seedFromDataset(): Promise<{ ok: boolean; error?: string }> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Not authenticated' }
  const uid = user.id

  // ── fetch default category IDs ────────────────────────────────────────────
  const { data: cats } = await supabase
    .from('categories')
    .select('id, name')
    .eq('is_default', true)

  const cat = (name: string) => cats?.find(c => c.name === name)?.id ?? null
  const catSalary    = cat('Salary')
  const catHousing   = cat('Housing')
  const catFood      = cat('Food')
  const catTransport = cat('Transport')
  const catUtils     = cat('Utilities')
  const catEntertain = cat('Entertainment')
  const catShopping  = cat('Shopping')
  const catHealth    = cat('Healthcare')
  const catTransfer  = cat('Transfer')
  const catInvest    = cat('Investment')
  const catEducation = cat('Education')

  // ── update profile with dataset demographics ───────────────────────────────
  await supabase.from('profiles').update({
    full_name:        'Sarah Mitchell',
    occupation:       'Senior Financial Analyst',
    income_range:     '$40k–$60k',
    risk_profile:     'conservative',
    financial_score:  72,
    membership_tier:  'standard',
  }).eq('id', uid)

  // ── wallets (from cards_data.csv, client_id 825) ──────────────────────────
  const { data: walletRows, error: wErr } = await supabase
    .from('wallets')
    .insert([
      // Card 4524 — Visa Debit, acct_open 09/2002
      {
        user_id: uid, name: 'Wells Fargo — Savings ••0444',
        type: 'savings', balance: 0, credit_limit: null,
        currency: 'USD', color: 'from-red-600 to-red-400',
      },
      // Card 2731 — Visa Debit, acct_open 04/2014
      {
        user_id: uid, name: 'Bank of America — Checking ••9986',
        type: 'checking', balance: 0, credit_limit: null,
        currency: 'USD', color: 'from-blue-600 to-blue-400',
      },
      // Card 3701 — Visa Debit, acct_open 07/2003
      {
        user_id: uid, name: 'Chase — High-Yield Savings ••5491',
        type: 'savings', balance: 0, credit_limit: null,
        currency: 'USD', color: 'from-indigo-600 to-indigo-400',
      },
      // Card 42 — Visa Credit, credit_limit $12,400
      {
        user_id: uid, name: 'Visa Platinum — Credit ••9057',
        type: 'credit', balance: 0, credit_limit: 12400,
        currency: 'USD', color: 'from-purple-600 to-purple-400',
      },
    ])
    .select('id, name')

  if (wErr) return { ok: false, error: wErr.message }

  const wId = (n: string) => walletRows?.find(w => w.name.startsWith(n))?.id!
  const wfSav  = wId('Wells Fargo')
  const boaChk = wId('Bank of America')
  const chaseSav = wId('Chase')
  const visaCC   = wId('Visa Platinum')

  // ── batch-insert helper ───────────────────────────────────────────────────
  const insertTx = async (rows: object[]) => {
    for (let i = 0; i < rows.length; i += 40) {
      const { error } = await supabase.from('transactions').insert(rows.slice(i, i + 40))
      if (error) return error
    }
    return null
  }

  // Income profile (users_data.csv, client 825):
  //   yearly_income $59,696  → monthly gross ~$4,975
  //   estimated net ~$3,750 after taxes (~25 %)
  //   total_debt $127,613    → likely mortgage + car loan
  //
  // Monthly budget:
  //   Salary      +3,750
  //   Mortgage    −1,100
  //   Car loan    −  420
  //   Groceries   −  320
  //   Utilities   −  160
  //   Phone       −   80
  //   Gas         −  130
  //   Dining      −  200
  //   CC payment  −  400
  //   Healthcare  −   60
  //   Savings tx  −  500  (transfer to chase savings)

  const tx = (
    wallet_id: string,
    category_id: string | null,
    name: string,
    amount: number,
    type: 'income' | 'expense' | 'transfer',
    date: string,
    notes?: string
  ) => ({ user_id: uid, wallet_id, category_id, name, amount, type, date, notes: notes ?? null })

  // ── opening balances (Dec 31 2025) ────────────────────────────────────────
  const openErr = await insertTx([
    tx(wfSav,   catInvest,  'Opening Balance', 14800,  'income',  '2025-12-31'),
    tx(boaChk,  catInvest,  'Opening Balance', 5200,   'income',  '2025-12-31'),
    tx(chaseSav,catInvest,  'Opening Balance', 9600,   'income',  '2025-12-31'),
    tx(visaCC,  catTransfer,'Prior Statement Balance', -3840, 'expense', '2025-12-31'),
  ])
  if (openErr) return { ok: false, error: openErr.message }

  // ── January 2026 ──────────────────────────────────────────────────────────
  const janErr = await insertTx([
    tx(boaChk,  catSalary,   'Direct Deposit — Pinnacle Analytics', 3748,   'income',   '2026-01-01'),
    tx(boaChk,  catHousing,  'Mortgage — SunTrust Home Loans',     -1098,   'expense',  '2026-01-03'),
    tx(boaChk,  catTransport,'Auto Loan — Honda Financial',         -418,   'expense',  '2026-01-05'),
    tx(visaCC,  catUtils,    'Duke Energy — Electric',              -138.40, 'expense',  '2026-01-06'),
    tx(visaCC,  catUtils,    'AT&T — Fiber Internet',               -79.99,  'expense',  '2026-01-07'),
    tx(visaCC,  catUtils,    'T-Mobile — Phone Plan',               -82.00,  'expense',  '2026-01-08'),
    tx(visaCC,  catFood,     'Harris Teeter — Groceries',           -187.34, 'expense',  '2026-01-09'),
    tx(visaCC,  catFood,     'Costco Wholesale',                    -143.72, 'expense',  '2026-01-14'),
    tx(visaCC,  catFood,     'Panera Bread',                        -23.45,  'expense',  '2026-01-11'),
    tx(visaCC,  catFood,     'Starbucks',                           -8.75,   'expense',  '2026-01-13'),
    tx(visaCC,  catFood,     'DoorDash — Thai Garden',              -38.90,  'expense',  '2026-01-20'),
    tx(visaCC,  catTransport,'Shell Gas Station',                   -67.20,  'expense',  '2026-01-07'),
    tx(visaCC,  catTransport,'BP Gas Station',                      -63.40,  'expense',  '2026-01-21'),
    tx(visaCC,  catEntertain,'Netflix',                             -22.99,  'expense',  '2026-01-03'),
    tx(visaCC,  catEntertain,'Spotify Premium',                     -11.99,  'expense',  '2026-01-03'),
    tx(visaCC,  catHealth,   'CVS Pharmacy — Prescription',         -58.20,  'expense',  '2026-01-18'),
    tx(visaCC,  catShopping, 'Amazon.com — Home Supplies',          -67.34,  'expense',  '2026-01-22'),
    tx(boaChk,  catTransfer, 'Visa Platinum — Payment',            -420,    'transfer', '2026-01-27'),
    tx(visaCC,  catTransfer, 'Visa Platinum — Payment',             420,    'transfer', '2026-01-27'),
    tx(boaChk,  catTransfer, 'Transfer to Chase Savings',          -500,    'transfer', '2026-01-31'),
    tx(chaseSav,catTransfer, 'Transfer from BofA Checking',         500,    'transfer', '2026-01-31'),
  ])
  if (janErr) return { ok: false, error: janErr.message }

  // ── February 2026 ────────────────────────────────────────────────────────
  const febErr = await insertTx([
    tx(boaChk,  catSalary,   'Direct Deposit — Pinnacle Analytics', 3748,   'income',   '2026-02-01'),
    tx(boaChk,  catHousing,  'Mortgage — SunTrust Home Loans',     -1098,   'expense',  '2026-02-03'),
    tx(boaChk,  catTransport,'Auto Loan — Honda Financial',         -418,   'expense',  '2026-02-05'),
    tx(visaCC,  catUtils,    'Duke Energy — Electric',              -152.80, 'expense',  '2026-02-06'),
    tx(visaCC,  catUtils,    'AT&T — Fiber Internet',               -79.99,  'expense',  '2026-02-07'),
    tx(visaCC,  catUtils,    'T-Mobile — Phone Plan',               -82.00,  'expense',  '2026-02-08'),
    tx(visaCC,  catUtils,    'City of Charlotte — Water',           -54.30,  'expense',  '2026-02-10'),
    tx(visaCC,  catFood,     'Harris Teeter — Groceries',           -204.12, 'expense',  '2026-02-07'),
    tx(visaCC,  catFood,     'Whole Foods Market',                  -96.50,  'expense',  '2026-02-15'),
    tx(visaCC,  catFood,     "Valentine's Dinner — Fig",            -142.00, 'expense',  '2026-02-14'),
    tx(visaCC,  catFood,     'Starbucks',                           -9.10,   'expense',  '2026-02-12'),
    tx(visaCC,  catFood,     'Chipotle Mexican Grill',              -16.80,  'expense',  '2026-02-19'),
    tx(visaCC,  catTransport,'Shell Gas Station',                   -71.60,  'expense',  '2026-02-08'),
    tx(visaCC,  catTransport,'Chevron Gas Station',                 -65.80,  'expense',  '2026-02-22'),
    tx(visaCC,  catEntertain,'Netflix',                             -22.99,  'expense',  '2026-02-03'),
    tx(visaCC,  catEntertain,'Spotify Premium',                     -11.99,  'expense',  '2026-02-03'),
    tx(visaCC,  catEntertain,'Hulu',                                -17.99,  'expense',  '2026-02-05'),
    tx(visaCC,  catShopping, "Macy's — Valentine's Gifts",          -88.45,  'expense',  '2026-02-13'),
    tx(visaCC,  catHealth,   'Dr. Patel — Annual Physical Co-Pay',  -45.00,  'expense',  '2026-02-20'),
    tx(boaChk,  catTransfer, 'Visa Platinum — Payment',            -420,    'transfer', '2026-02-25'),
    tx(visaCC,  catTransfer, 'Visa Platinum — Payment',             420,    'transfer', '2026-02-25'),
    tx(boaChk,  catTransfer, 'Transfer to Chase Savings',          -500,    'transfer', '2026-02-28'),
    tx(chaseSav,catTransfer, 'Transfer from BofA Checking',         500,    'transfer', '2026-02-28'),
  ])
  if (febErr) return { ok: false, error: febErr.message }

  // ── March 2026 ────────────────────────────────────────────────────────────
  const marErr = await insertTx([
    tx(boaChk,  catSalary,   'Direct Deposit — Pinnacle Analytics', 3748,   'income',   '2026-03-01'),
    tx(wfSav,   catInvest,   'Interest — Savings Account',          18.42,  'income',   '2026-03-01'),
    tx(boaChk,  catHousing,  'Mortgage — SunTrust Home Loans',     -1098,   'expense',  '2026-03-03'),
    tx(boaChk,  catTransport,'Auto Loan — Honda Financial',         -418,   'expense',  '2026-03-05'),
    tx(boaChk,  catHousing,  'Home Insurance — Allstate',          -145.00, 'expense',  '2026-03-10'),
    tx(visaCC,  catUtils,    'Duke Energy — Electric',              -118.40, 'expense',  '2026-03-06'),
    tx(visaCC,  catUtils,    'AT&T — Fiber Internet',               -79.99,  'expense',  '2026-03-07'),
    tx(visaCC,  catUtils,    'T-Mobile — Phone Plan',               -82.00,  'expense',  '2026-03-08'),
    tx(visaCC,  catFood,     'Harris Teeter — Groceries',           -178.90, 'expense',  '2026-03-07'),
    tx(visaCC,  catFood,     'Costco Wholesale',                    -152.34, 'expense',  '2026-03-14'),
    tx(visaCC,  catFood,     'Farmers Market — Downtown',           -42.00,  'expense',  '2026-03-21'),
    tx(visaCC,  catFood,     'Bonefish Grill — Dinner',             -86.40,  'expense',  '2026-03-15'),
    tx(visaCC,  catFood,     'Starbucks',                           -7.80,   'expense',  '2026-03-11'),
    tx(visaCC,  catTransport,'Shell Gas Station',                   -68.90,  'expense',  '2026-03-05'),
    tx(visaCC,  catTransport,'Jiffy Lube — Oil Change',             -89.00,  'expense',  '2026-03-17'),
    tx(visaCC,  catEntertain,'Netflix',                             -22.99,  'expense',  '2026-03-03'),
    tx(visaCC,  catEntertain,'Spotify Premium',                     -11.99,  'expense',  '2026-03-03'),
    tx(visaCC,  catEntertain,'AMC Theaters',                        -36.00,  'expense',  '2026-03-22'),
    tx(visaCC,  catEducation,'LinkedIn Learning',                   -39.99,  'expense',  '2026-03-09'),
    tx(visaCC,  catHealth,   'Walgreens — Prescription',            -64.80,  'expense',  '2026-03-24'),
    tx(boaChk,  catTransfer, 'Visa Platinum — Payment',            -420,    'transfer', '2026-03-26'),
    tx(visaCC,  catTransfer, 'Visa Platinum — Payment',             420,    'transfer', '2026-03-26'),
    tx(boaChk,  catTransfer, 'Transfer to Chase Savings',          -500,    'transfer', '2026-03-31'),
    tx(chaseSav,catTransfer, 'Transfer from BofA Checking',         500,    'transfer', '2026-03-31'),
    tx(boaChk,  catTransfer, 'Transfer to Wells Fargo Savings',    -800,    'transfer', '2026-03-31'),
    tx(wfSav,   catTransfer, 'Transfer from BofA Checking',         800,    'transfer', '2026-03-31'),
  ])
  if (marErr) return { ok: false, error: marErr.message }

  // ── April 2026 ────────────────────────────────────────────────────────────
  const aprErr = await insertTx([
    tx(boaChk,  catSalary,   'Direct Deposit — Pinnacle Analytics', 3748,   'income',   '2026-04-01'),
    tx(boaChk,  catSalary,   'Q1 Performance Bonus',                950,    'income',   '2026-04-08'),
    tx(boaChk,  catHousing,  'Mortgage — SunTrust Home Loans',     -1098,   'expense',  '2026-04-03'),
    tx(boaChk,  catTransport,'Auto Loan — Honda Financial',         -418,   'expense',  '2026-04-05'),
    tx(visaCC,  catUtils,    'Duke Energy — Electric',              -102.60, 'expense',  '2026-04-06'),
    tx(visaCC,  catUtils,    'AT&T — Fiber Internet',               -79.99,  'expense',  '2026-04-07'),
    tx(visaCC,  catUtils,    'T-Mobile — Phone Plan',               -82.00,  'expense',  '2026-04-08'),
    tx(visaCC,  catFood,     'Harris Teeter — Groceries',           -193.45, 'expense',  '2026-04-05'),
    tx(visaCC,  catFood,     'Whole Foods Market',                  -88.22,  'expense',  '2026-04-12'),
    tx(visaCC,  catFood,     'Costco Wholesale',                    -128.60, 'expense',  '2026-04-18'),
    tx(visaCC,  catFood,     'The Capital Grille — Dinner',        -138.40,  'expense',  '2026-04-12'),
    tx(visaCC,  catFood,     'Starbucks',                           -9.20,   'expense',  '2026-04-09'),
    tx(visaCC,  catFood,     'Uber Eats — Sushi Roku',              -52.80,  'expense',  '2026-04-22'),
    tx(visaCC,  catTransport,'Shell Gas Station',                   -72.10,  'expense',  '2026-04-04'),
    tx(visaCC,  catTransport,'BP Gas Station',                      -66.40,  'expense',  '2026-04-19'),
    tx(visaCC,  catEntertain,'Netflix',                             -22.99,  'expense',  '2026-04-03'),
    tx(visaCC,  catEntertain,'Spotify Premium',                     -11.99,  'expense',  '2026-04-03'),
    tx(visaCC,  catEntertain,'Charlotte Symphony — Tickets',        -110.00, 'expense',  '2026-04-18'),
    tx(visaCC,  catShopping, 'Nordstrom — Spring Wardrobe',        -248.90,  'expense',  '2026-04-06'),
    tx(visaCC,  catShopping, 'Amazon.com — Kitchen Appliance',      -89.99,  'expense',  '2026-04-14'),
    tx(visaCC,  catHealth,   'CVS Pharmacy — Monthly Prescriptions',-68.40,  'expense',  '2026-04-22'),
    tx(boaChk,  catTransfer, 'Visa Platinum — Payment',            -500,    'transfer', '2026-04-26'),
    tx(visaCC,  catTransfer, 'Visa Platinum — Payment',             500,    'transfer', '2026-04-26'),
    tx(boaChk,  catTransfer, 'Transfer to Chase Savings',          -700,    'transfer', '2026-04-30'),
    tx(chaseSav,catTransfer, 'Transfer from BofA Checking',         700,    'transfer', '2026-04-30'),
  ])
  if (aprErr) return { ok: false, error: aprErr.message }

  // ── May 2026 ──────────────────────────────────────────────────────────────
  const mayErr = await insertTx([
    tx(boaChk,  catSalary,   'Direct Deposit — Pinnacle Analytics', 3748,   'income',   '2026-05-01'),
    tx(wfSav,   catInvest,   'Interest — Savings Account',          22.14,  'income',   '2026-05-01'),
    tx(boaChk,  catHousing,  'Mortgage — SunTrust Home Loans',     -1098,   'expense',  '2026-05-02'),
    tx(boaChk,  catTransport,'Auto Loan — Honda Financial',         -418,   'expense',  '2026-05-05'),
    tx(visaCC,  catUtils,    'Duke Energy — Electric',              -96.80,  'expense',  '2026-05-06'),
    tx(visaCC,  catUtils,    'AT&T — Fiber Internet',               -79.99,  'expense',  '2026-05-07'),
    tx(visaCC,  catUtils,    'T-Mobile — Phone Plan',               -82.00,  'expense',  '2026-05-08'),
    tx(visaCC,  catUtils,    'City of Charlotte — Water',           -48.60,  'expense',  '2026-05-10'),
    tx(visaCC,  catFood,     'Harris Teeter — Groceries',           -176.30, 'expense',  '2026-05-04'),
    tx(visaCC,  catFood,     'Costco Wholesale',                    -164.80, 'expense',  '2026-05-17'),
    tx(visaCC,  catFood,     'Farmers Market — Downtown',           -38.50,  'expense',  '2026-05-09'),
    tx(visaCC,  catFood,     'Brio Tuscan Grille — Dinner',         -78.60,  'expense',  '2026-05-16'),
    tx(visaCC,  catFood,     'Starbucks',                           -8.40,   'expense',  '2026-05-13'),
    tx(visaCC,  catFood,     'DoorDash — Mediterranean',            -44.20,  'expense',  '2026-05-23'),
    tx(visaCC,  catTransport,'Shell Gas Station',                   -64.80,  'expense',  '2026-05-06'),
    tx(visaCC,  catTransport,'Chevron Gas Station',                 -69.20,  'expense',  '2026-05-20'),
    tx(visaCC,  catEntertain,'Netflix',                             -22.99,  'expense',  '2026-05-03'),
    tx(visaCC,  catEntertain,'Spotify Premium',                     -11.99,  'expense',  '2026-05-03'),
    tx(visaCC,  catEntertain,'Hulu',                                -17.99,  'expense',  '2026-05-05'),
    tx(visaCC,  catShopping, 'REI Co-op — Outdoor Gear',            -148.40, 'expense',  '2026-05-10'),
    tx(visaCC,  catHealth,   'YMCA — Monthly Membership',           -56.00,  'expense',  '2026-05-01'),
    tx(visaCC,  catHealth,   'Walgreens — Prescription Refill',     -58.40,  'expense',  '2026-05-24'),
    tx(visaCC,  catEducation,'Coursera — Finance Certification',   -199.00,  'expense',  '2026-05-12'),
    tx(boaChk,  catTransfer, 'Visa Platinum — Payment',            -460,    'transfer', '2026-05-26'),
    tx(visaCC,  catTransfer, 'Visa Platinum — Payment',             460,    'transfer', '2026-05-26'),
    tx(boaChk,  catTransfer, 'Transfer to Chase Savings',          -500,    'transfer', '2026-05-31'),
    tx(chaseSav,catTransfer, 'Transfer from BofA Checking',         500,    'transfer', '2026-05-31'),
  ])
  if (mayErr) return { ok: false, error: mayErr.message }

  // ── June 2026 ─────────────────────────────────────────────────────────────
  const junErr = await insertTx([
    tx(boaChk,  catSalary,   'Direct Deposit — Pinnacle Analytics', 3748,   'income',   '2026-06-01'),
    tx(boaChk,  catHousing,  'Mortgage — SunTrust Home Loans',     -1098,   'expense',  '2026-06-02'),
    tx(boaChk,  catTransport,'Auto Loan — Honda Financial',         -418,   'expense',  '2026-06-05'),
    tx(visaCC,  catUtils,    'Duke Energy — Electric',              -88.40,  'expense',  '2026-06-06'),
    tx(visaCC,  catUtils,    'AT&T — Fiber Internet',               -79.99,  'expense',  '2026-06-07'),
    tx(visaCC,  catUtils,    'T-Mobile — Phone Plan',               -82.00,  'expense',  '2026-06-08'),
    tx(visaCC,  catFood,     'Harris Teeter — Groceries',           -168.40, 'expense',  '2026-06-05'),
    tx(visaCC,  catFood,     'Whole Foods Market',                  -94.20,  'expense',  '2026-06-13'),
    tx(visaCC,  catFood,     'Costco Wholesale',                    -142.60, 'expense',  '2026-06-18'),
    tx(visaCC,  catFood,     "Father's Day Brunch — The Fig",       -92.40,  'expense',  '2026-06-15'),
    tx(visaCC,  catFood,     'Starbucks',                           -8.80,   'expense',  '2026-06-10'),
    tx(visaCC,  catFood,     'Uber Eats — Thai Food',               -41.60,  'expense',  '2026-06-21'),
    tx(visaCC,  catTransport,'Shell Gas Station',                   -70.40,  'expense',  '2026-06-05'),
    tx(visaCC,  catTransport,'BP Gas Station',                      -67.20,  'expense',  '2026-06-20'),
    tx(visaCC,  catEntertain,'Netflix',                             -22.99,  'expense',  '2026-06-03'),
    tx(visaCC,  catEntertain,'Spotify Premium',                     -11.99,  'expense',  '2026-06-03'),
    tx(visaCC,  catShopping, 'Amazon.com — Summer Essentials',      -78.60,  'expense',  '2026-06-08'),
    tx(visaCC,  catHealth,   'YMCA — Monthly Membership',           -56.00,  'expense',  '2026-06-01'),
    tx(visaCC,  catHealth,   'CVS Pharmacy — Prescription',         -62.40,  'expense',  '2026-06-22'),
    tx(boaChk,  catTransfer, 'Visa Platinum — Payment',            -440,    'transfer', '2026-06-22'),
    tx(visaCC,  catTransfer, 'Visa Platinum — Payment',             440,    'transfer', '2026-06-22'),
    tx(boaChk,  catTransfer, 'Transfer to Chase Savings',          -500,    'transfer', '2026-06-22'),
    tx(chaseSav,catTransfer, 'Transfer from BofA Checking',         500,    'transfer', '2026-06-22'),
  ])
  if (junErr) return { ok: false, error: junErr.message }

  // ── investments (conservative profile, credit score 787) ─────────────────
  const { error: invErr } = await supabase.from('investments').insert([
    { user_id: uid, asset_type: 'mutual_funds', name: 'Vanguard Total Stock Market', symbol: 'VTSAX',
      units: 28.500, purchase_price: 108.42, current_price: 138.60, allocation_percentage: 45, color: '#10B981' },
    { user_id: uid, asset_type: 'mutual_funds', name: 'Vanguard Bond Index Fund',   symbol: 'VBTLX',
      units: 42.000, purchase_price: 10.84,  current_price: 10.28,  allocation_percentage: 30, color: '#3B82F6' },
    { user_id: uid, asset_type: 'stocks',       name: 'Apple Inc.',                  symbol: 'AAPL',
      units: 8.000,  purchase_price: 162.40, current_price: 225.40, allocation_percentage: 15, color: '#6366F1' },
    { user_id: uid, asset_type: 'gold',         name: 'SPDR Gold Shares',            symbol: 'GLD',
      units: 4.000,  purchase_price: 178.60, current_price: 218.60, allocation_percentage: 10, color: '#EAB308' },
  ])
  if (invErr) return { ok: false, error: invErr.message }

  // ── goals (conservative saver with $127k debt) ────────────────────────────
  const { error: goalErr } = await supabase.from('goals').insert([
    {
      user_id: uid, name: 'Pay Off Credit Card Debt',
      target_amount: 12400, current_amount: 8560,
      deadline: '2026-12-31', category: 'Debt Freedom',
      icon: '💳', color: 'from-red-600 to-orange-500', status: 'active',
    },
    {
      user_id: uid, name: 'Emergency Fund (6 months)',
      target_amount: 22500, current_amount: 16400,
      deadline: '2027-03-31', category: 'Safety Net',
      icon: '🛡️', color: 'from-blue-600 to-blue-400', status: 'active',
    },
    {
      user_id: uid, name: 'Retirement Savings Top-Up',
      target_amount: 50000, current_amount: 18200,
      deadline: '2030-12-31', category: 'Retirement',
      icon: '🏖️', color: 'from-green-600 to-teal-500', status: 'active',
    },
    {
      user_id: uid, name: 'Home Renovation',
      target_amount: 18000, current_amount: 4200,
      deadline: '2027-09-01', category: 'Housing',
      icon: '🏠', color: 'from-purple-600 to-indigo-500', status: 'active',
    },
  ])
  if (goalErr) return { ok: false, error: goalErr.message }

  return { ok: true }
}
