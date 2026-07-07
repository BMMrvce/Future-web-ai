import { supabase } from './supabase'

export async function seedDemoData(): Promise<{ ok: boolean; error?: string }> {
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
  const catFreelance = cat('Freelance')
  const catHousing   = cat('Housing')
  const catFood      = cat('Food')
  const catTransport = cat('Transport')
  const catUtils     = cat('Utilities')
  const catEntertain = cat('Entertainment')
  const catShopping  = cat('Shopping')
  const catHealth    = cat('Healthcare')
  const catTravel    = cat('Travel')
  const catTransfer  = cat('Transfer')
  const catInvest    = cat('Investment')
  const catEducation = cat('Education')

  // ── update profile ────────────────────────────────────────────────────────
  await supabase.from('profiles').update({
    full_name: 'Alex Morgan',
    occupation: 'Senior Software Engineer',
    income_range: '$60k–$100k',
    risk_profile: 'moderate',
    financial_score: 74,
    membership_tier: 'premium',
  }).eq('id', uid)

  // ── insert wallets ────────────────────────────────────────────────────────
  const { data: walletRows, error: wErr } = await supabase
    .from('wallets')
    .insert([
      { user_id: uid, name: 'Chase Bank – Checking',       type: 'checking', balance: 0, credit_limit: null,     currency: 'USD', color: 'from-blue-600 to-blue-400' },
      { user_id: uid, name: 'Wells Fargo – Savings',        type: 'savings',  balance: 0, credit_limit: null,     currency: 'USD', color: 'from-red-600 to-red-400' },
      { user_id: uid, name: 'Ally – High-Yield Savings',    type: 'savings',  balance: 0, credit_limit: null,     currency: 'USD', color: 'from-purple-600 to-purple-400' },
      { user_id: uid, name: 'Chase Freedom Unlimited',      type: 'credit',   balance: 0, credit_limit: 10000,   currency: 'USD', color: 'from-indigo-600 to-indigo-400' },
      { user_id: uid, name: 'Capital One Venture X',        type: 'credit',   balance: 0, credit_limit: 8000,    currency: 'USD', color: 'from-orange-600 to-orange-400' },
      { user_id: uid, name: 'Citi Double Cash',             type: 'credit',   balance: 0, credit_limit: 6000,    currency: 'USD', color: 'from-teal-600 to-teal-400' },
    ])
    .select('id, name')

  if (wErr) return { ok: false, error: wErr.message }

  const wId = (name: string) => walletRows?.find(w => w.name === name)?.id!
  const chk  = wId('Chase Bank – Checking')
  const wels = wId('Wells Fargo – Savings')
  const ally = wId('Ally – High-Yield Savings')
  const cfcc = wId('Chase Freedom Unlimited')
  const c1cc = wId('Capital One Venture X')
  const citi = wId('Citi Double Cash')

  // ── helper to batch-insert transactions in chunks ─────────────────────────
  const insertTx = async (rows: object[]) => {
    for (let i = 0; i < rows.length; i += 40) {
      const { error } = await supabase.from('transactions').insert(rows.slice(i, i + 40))
      if (error) return error
    }
    return null
  }

  const tx = (wallet_id: string, category_id: string | null, name: string, amount: number, type: 'income' | 'expense' | 'transfer', date: string, notes?: string) =>
    ({ user_id: uid, wallet_id, category_id, name, amount, type, date, notes: notes ?? null })

  // ── opening balances (Dec 31 2025) ────────────────────────────────────────
  const openingErr = await insertTx([
    tx(chk,  catInvest,   'Opening Balance', 8500,   'income', '2025-12-31'),
    tx(wels, catInvest,   'Opening Balance', 12000,  'income', '2025-12-31'),
    tx(ally, catInvest,   'Opening Balance', 5500,   'income', '2025-12-31'),
    tx(cfcc, catTransfer, 'Prior Statement Balance', -450,  'expense', '2025-12-31'),
    tx(c1cc, catTransfer, 'Prior Statement Balance', -380,  'expense', '2025-12-31'),
    tx(citi, catTransfer, 'Prior Statement Balance', -220,  'expense', '2025-12-31'),
  ])
  if (openingErr) return { ok: false, error: openingErr.message }

  // ── January 2026 ──────────────────────────────────────────────────────────
  const janErr = await insertTx([
    tx(chk,  catSalary,    'TechCorp Inc — Monthly Salary',       5500,    'income',   '2026-01-01'),
    tx(chk,  catFreelance, 'Freelance — Website Redesign',         950,    'income',   '2026-01-15'),
    tx(chk,  catHousing,   'Skyview Apartments — Rent',          -1800,    'expense',  '2026-01-02'),
    tx(cfcc, catUtils,     'PG&E — Electric Bill',                -148.5,  'expense',  '2026-01-05'),
    tx(cfcc, catUtils,     'Comcast — Internet',                   -89.99, 'expense',  '2026-01-07'),
    tx(cfcc, catUtils,     'City Water & Sewage',                  -44.20, 'expense',  '2026-01-10'),
    tx(cfcc, catUtils,     'T-Mobile — Phone Plan',                -65,    'expense',  '2026-01-10'),
    tx(cfcc, catFood,      'Whole Foods Market',                  -189.40, 'expense',  '2026-01-04'),
    tx(cfcc, catFood,      "Trader Joe's",                         -94.60, 'expense',  '2026-01-11'),
    tx(cfcc, catFood,      'Costco Wholesale',                    -152.30, 'expense',  '2026-01-18'),
    tx(cfcc, catFood,      'Sprouts Farmers Market',               -67.80, 'expense',  '2026-01-25'),
    tx(c1cc, catFood,      'Chipotle Mexican Grill',               -24.50, 'expense',  '2026-01-06'),
    tx(c1cc, catFood,      'Shake Shack',                          -33.20, 'expense',  '2026-01-09'),
    tx(c1cc, catFood,      'Starbucks',                             -8.75, 'expense',  '2026-01-13'),
    tx(c1cc, catFood,      'DoorDash — Thai Kitchen',              -46.80, 'expense',  '2026-01-16'),
    tx(c1cc, catFood,      'The Capital Grille — Team Dinner',    -128,    'expense',  '2026-01-21'),
    tx(c1cc, catFood,      'Starbucks',                             -7.20, 'expense',  '2026-01-27'),
    tx(citi, catTransport, 'Shell Gas Station',                    -68.40, 'expense',  '2026-01-06'),
    tx(citi, catTransport, 'Chevron Gas Station',                  -72.10, 'expense',  '2026-01-19'),
    tx(citi, catTransport, 'Uber — Airport Pickup',                -28.50, 'expense',  '2026-01-23'),
    tx(cfcc, catEntertain, 'Netflix',                              -22.99, 'expense',  '2026-01-03'),
    tx(cfcc, catEntertain, 'Spotify Premium',                      -11.99, 'expense',  '2026-01-03'),
    tx(cfcc, catEntertain, 'Amazon Prime',                         -14.99, 'expense',  '2026-01-05'),
    tx(c1cc, catEntertain, 'AMC Theaters',                         -42,    'expense',  '2026-01-17'),
    tx(c1cc, catShopping,  'Amazon.com — Home Office Supplies',    -78.40, 'expense',  '2026-01-12'),
    tx(c1cc, catShopping,  'Target',                              -124.60, 'expense',  '2026-01-20'),
    tx(chk,  catTransfer,  'Chase Freedom — Payment',             -760,    'transfer', '2026-01-28'),
    tx(cfcc, catTransfer,  'Chase Freedom — Payment',              760,    'transfer', '2026-01-28'),
    tx(chk,  catTransfer,  'Capital One — Payment',               -630,    'transfer', '2026-01-29'),
    tx(c1cc, catTransfer,  'Capital One — Payment',                630,    'transfer', '2026-01-29'),
    tx(chk,  catTransfer,  'Citi Double Cash — Payment',          -420,    'transfer', '2026-01-30'),
    tx(citi, catTransfer,  'Citi Double Cash — Payment',           420,    'transfer', '2026-01-30'),
    tx(chk,  catTransfer,  'Transfer to Ally Savings',            -500,    'transfer', '2026-01-31'),
    tx(ally, catTransfer,  'Transfer from Chase Checking',         500,    'transfer', '2026-01-31'),
  ])
  if (janErr) return { ok: false, error: janErr.message }

  // ── February 2026 ─────────────────────────────────────────────────────────
  const febErr = await insertTx([
    tx(chk,  catSalary,    'TechCorp Inc — Monthly Salary',        5500,   'income',   '2026-02-01'),
    tx(chk,  catHousing,   'Skyview Apartments — Rent',           -1800,   'expense',  '2026-02-02'),
    tx(cfcc, catUtils,     'PG&E — Electric Bill',                -163.20, 'expense',  '2026-02-05'),
    tx(cfcc, catUtils,     'Comcast — Internet',                   -89.99, 'expense',  '2026-02-07'),
    tx(cfcc, catUtils,     'City Water & Sewage',                  -42.80, 'expense',  '2026-02-10'),
    tx(cfcc, catUtils,     'T-Mobile — Phone Plan',                -65,    'expense',  '2026-02-10'),
    tx(cfcc, catFood,      'Whole Foods Market',                  -204.70, 'expense',  '2026-02-05'),
    tx(cfcc, catFood,      "Trader Joe's",                        -101.20, 'expense',  '2026-02-12'),
    tx(cfcc, catFood,      'Costco Wholesale',                    -168.90, 'expense',  '2026-02-19'),
    tx(c1cc, catFood,      'Panera Bread',                         -18.40, 'expense',  '2026-02-04'),
    tx(c1cc, catFood,      'Sushi Roku',                           -95,    'expense',  '2026-02-08'),
    tx(c1cc, catFood,      'Starbucks',                             -9.40, 'expense',  '2026-02-11'),
    tx(c1cc, catFood,      'DoorDash — Pizza Night',               -38.50, 'expense',  '2026-02-14'),
    tx(c1cc, catFood,      "Valentine's Dinner — Nobu",           -178,    'expense',  '2026-02-14'),
    tx(c1cc, catFood,      'Starbucks',                             -7.60, 'expense',  '2026-02-20'),
    tx(citi, catTransport, 'Shell Gas Station',                    -65.80, 'expense',  '2026-02-05'),
    tx(citi, catTransport, 'BP Gas Station',                       -70.40, 'expense',  '2026-02-18'),
    tx(citi, catTransport, 'Car Wash & Detail',                    -35,    'expense',  '2026-02-22'),
    tx(cfcc, catEntertain, 'Netflix',                              -22.99, 'expense',  '2026-02-03'),
    tx(cfcc, catEntertain, 'Spotify Premium',                      -11.99, 'expense',  '2026-02-03'),
    tx(cfcc, catEntertain, 'Amazon Prime',                         -14.99, 'expense',  '2026-02-05'),
    tx(c1cc, catEntertain, 'Hulu',                                 -17.99, 'expense',  '2026-02-06'),
    tx(c1cc, catEntertain, 'NBA League Pass',                      -28.99, 'expense',  '2026-02-10'),
    tx(c1cc, catShopping,  'Amazon.com — Books & Accessories',     -56.20, 'expense',  '2026-02-09'),
    tx(c1cc, catShopping,  'Nike Online Store',                   -145,    'expense',  '2026-02-16'),
    tx(c1cc, catShopping,  'Walmart Supercenter',                  -88.30, 'expense',  '2026-02-24'),
    tx(cfcc, catHealth,    'CVS Pharmacy',                         -42.60, 'expense',  '2026-02-17'),
    tx(chk,  catTransfer,  'Chase Freedom — Payment',             -780,    'transfer', '2026-02-25'),
    tx(cfcc, catTransfer,  'Chase Freedom — Payment',              780,    'transfer', '2026-02-25'),
    tx(chk,  catTransfer,  'Capital One — Payment',               -690,    'transfer', '2026-02-26'),
    tx(c1cc, catTransfer,  'Capital One — Payment',                690,    'transfer', '2026-02-26'),
    tx(chk,  catTransfer,  'Citi Double Cash — Payment',          -380,    'transfer', '2026-02-27'),
    tx(citi, catTransfer,  'Citi Double Cash — Payment',           380,    'transfer', '2026-02-27'),
    tx(chk,  catTransfer,  'Transfer to Ally Savings',            -500,    'transfer', '2026-02-28'),
    tx(ally, catTransfer,  'Transfer from Chase Checking',         500,    'transfer', '2026-02-28'),
  ])
  if (febErr) return { ok: false, error: febErr.message }

  // ── March 2026 ────────────────────────────────────────────────────────────
  const marErr = await insertTx([
    tx(chk,  catSalary,    'TechCorp Inc — Monthly Salary',        5500,   'income',   '2026-03-01'),
    tx(chk,  catFreelance, 'Freelance — Mobile App Consulting',    1200,   'income',   '2026-03-10'),
    tx(chk,  catHousing,   'Skyview Apartments — Rent',           -1800,   'expense',  '2026-03-02'),
    tx(cfcc, catUtils,     'PG&E — Electric Bill',                -132.40, 'expense',  '2026-03-05'),
    tx(cfcc, catUtils,     'Comcast — Internet',                   -89.99, 'expense',  '2026-03-07'),
    tx(cfcc, catUtils,     'City Water & Sewage',                  -46.10, 'expense',  '2026-03-10'),
    tx(cfcc, catUtils,     'T-Mobile — Phone Plan',                -65,    'expense',  '2026-03-10'),
    tx(cfcc, catFood,      'Whole Foods Market',                  -176.30, 'expense',  '2026-03-04'),
    tx(cfcc, catFood,      "Trader Joe's",                         -88.40, 'expense',  '2026-03-11'),
    tx(cfcc, catFood,      'Costco Wholesale',                    -145.80, 'expense',  '2026-03-18'),
    tx(cfcc, catFood,      'Safeway',                              -72.60, 'expense',  '2026-03-25'),
    tx(c1cc, catFood,      'Sweetgreen',                           -16.80, 'expense',  '2026-03-05'),
    tx(c1cc, catFood,      'Nobu Restaurant',                     -142,    'expense',  '2026-03-08'),
    tx(c1cc, catFood,      'Starbucks',                             -8.20, 'expense',  '2026-03-12'),
    tx(c1cc, catFood,      'Grubhub — Ramen Bar',                  -52.40, 'expense',  '2026-03-15'),
    tx(c1cc, catFood,      'Starbucks',                             -7.40, 'expense',  '2026-03-22'),
    tx(c1cc, catFood,      'The Cheesecake Factory',               -68,    'expense',  '2026-03-28'),
    tx(citi, catTransport, 'Shell Gas Station',                    -71.20, 'expense',  '2026-03-06'),
    tx(citi, catTransport, 'Chevron Gas Station',                  -74.80, 'expense',  '2026-03-20'),
    tx(citi, catTransport, 'Lyft — Work Commute',                  -22.50, 'expense',  '2026-03-13'),
    tx(citi, catTransport, 'DMV — Registration Renewal',          -240,    'expense',  '2026-03-17'),
    tx(cfcc, catEntertain, 'Netflix',                              -22.99, 'expense',  '2026-03-03'),
    tx(cfcc, catEntertain, 'Spotify Premium',                      -11.99, 'expense',  '2026-03-03'),
    tx(cfcc, catEntertain, 'Amazon Prime',                         -14.99, 'expense',  '2026-03-05'),
    tx(c1cc, catEntertain, 'Hulu',                                 -17.99, 'expense',  '2026-03-06'),
    tx(c1cc, catEntertain, 'Concert Tickets — The Weeknd',        -185,    'expense',  '2026-03-19'),
    tx(c1cc, catShopping,  'Apple Store — AirPods Pro',           -249,    'expense',  '2026-03-07'),
    tx(c1cc, catShopping,  'Amazon.com — Kitchen Gadgets',         -93.40, 'expense',  '2026-03-14'),
    tx(c1cc, catShopping,  'H&M — Spring Wardrobe',              -178.60,  'expense',  '2026-03-21'),
    tx(chk,  catHealth,    'Dr. Smith — Co-pay',                   -30,    'expense',  '2026-03-11'),
    tx(cfcc, catHealth,    'Walgreens Pharmacy',                   -38.90, 'expense',  '2026-03-24'),
    tx(chk,  catTransfer,  'Chase Freedom — Payment',             -820,    'transfer', '2026-03-26'),
    tx(cfcc, catTransfer,  'Chase Freedom — Payment',              820,    'transfer', '2026-03-26'),
    tx(chk,  catTransfer,  'Capital One — Payment',               -770,    'transfer', '2026-03-27'),
    tx(c1cc, catTransfer,  'Capital One — Payment',                770,    'transfer', '2026-03-27'),
    tx(chk,  catTransfer,  'Citi Double Cash — Payment',          -510,    'transfer', '2026-03-28'),
    tx(citi, catTransfer,  'Citi Double Cash — Payment',           510,    'transfer', '2026-03-28'),
    tx(chk,  catTransfer,  'Transfer to Ally Savings',            -500,    'transfer', '2026-03-31'),
    tx(ally, catTransfer,  'Transfer from Chase Checking',         500,    'transfer', '2026-03-31'),
    tx(chk,  catTransfer,  'Transfer to Wells Fargo Emergency',   -800,    'transfer', '2026-03-31'),
    tx(wels, catTransfer,  'Transfer from Chase Checking',         800,    'transfer', '2026-03-31'),
  ])
  if (marErr) return { ok: false, error: marErr.message }

  // ── April 2026 ────────────────────────────────────────────────────────────
  const aprErr = await insertTx([
    tx(chk,  catSalary,    'TechCorp Inc — Monthly Salary',        5500,   'income',   '2026-04-01'),
    tx(chk,  catInvest,    'Quarterly Dividend — AAPL',              84,   'income',   '2026-04-15'),
    tx(chk,  catHousing,   'Skyview Apartments — Rent',           -1800,   'expense',  '2026-04-02'),
    tx(cfcc, catUtils,     'PG&E — Electric Bill',                -118.70, 'expense',  '2026-04-05'),
    tx(cfcc, catUtils,     'Comcast — Internet',                   -89.99, 'expense',  '2026-04-07'),
    tx(cfcc, catUtils,     'City Water & Sewage',                  -40.60, 'expense',  '2026-04-10'),
    tx(cfcc, catUtils,     'T-Mobile — Phone Plan',                -65,    'expense',  '2026-04-10'),
    tx(cfcc, catFood,      'Whole Foods Market',                  -195.20, 'expense',  '2026-04-04'),
    tx(cfcc, catFood,      "Trader Joe's",                         -85.30, 'expense',  '2026-04-11'),
    tx(cfcc, catFood,      'Costco Wholesale',                    -138.50, 'expense',  '2026-04-18'),
    tx(cfcc, catFood,      'Sprouts Farmers Market',               -54.80, 'expense',  '2026-04-25'),
    tx(c1cc, catFood,      'Erewhon Market Café',                  -32,    'expense',  '2026-04-03'),
    tx(c1cc, catFood,      'Nobu Restaurant',                      -88.50, 'expense',  '2026-04-07'),
    tx(c1cc, catFood,      'Starbucks',                             -9.10, 'expense',  '2026-04-09'),
    tx(c1cc, catFood,      'Uber Eats — Sushi',                    -64.20, 'expense',  '2026-04-13'),
    tx(c1cc, catFood,      'The French Laundry',                  -312,    'expense',  '2026-04-19'),
    tx(c1cc, catFood,      'Starbucks',                             -6.90, 'expense',  '2026-04-25'),
    tx(citi, catTransport, 'Chevron Gas Station',                  -69.30, 'expense',  '2026-04-04'),
    tx(citi, catTransport, 'Shell Gas Station',                    -73.60, 'expense',  '2026-04-17'),
    tx(citi, catTransport, 'Uber — Weekend Trips',                 -45,    'expense',  '2026-04-20'),
    tx(cfcc, catEntertain, 'Netflix',                              -22.99, 'expense',  '2026-04-03'),
    tx(cfcc, catEntertain, 'Spotify Premium',                      -11.99, 'expense',  '2026-04-03'),
    tx(cfcc, catEntertain, 'Amazon Prime',                         -14.99, 'expense',  '2026-04-05'),
    tx(c1cc, catEntertain, 'Hulu',                                 -17.99, 'expense',  '2026-04-06'),
    tx(c1cc, catEntertain, 'Apple TV+',                            -10.99, 'expense',  '2026-04-08'),
    tx(c1cc, catEntertain, 'Lakers Playoff Tickets',              -240,    'expense',  '2026-04-22'),
    tx(c1cc, catShopping,  'Nordstrom — Spring Sale',             -256.40, 'expense',  '2026-04-06'),
    tx(c1cc, catShopping,  'Amazon.com — Electronics',            -112.80, 'expense',  '2026-04-14'),
    tx(c1cc, catTravel,    'Alaska Airlines — NYC Flights',        -498,   'expense',  '2026-04-01'),
    tx(c1cc, catTravel,    'Marriott NYC — 3 Nights',             -624,    'expense',  '2026-04-16'),
    tx(citi, catTravel,    'NYC Transit MetroCard',                 -34,   'expense',  '2026-04-17'),
    tx(c1cc, catTravel,    'NYC Restaurant Tour',                  -145,   'expense',  '2026-04-18'),
    tx(chk,  catTransfer,  'Chase Freedom — Payment',             -900,    'transfer', '2026-04-26'),
    tx(cfcc, catTransfer,  'Chase Freedom — Payment',              900,    'transfer', '2026-04-26'),
    tx(chk,  catTransfer,  'Capital One — Payment',              -1100,    'transfer', '2026-04-27'),
    tx(c1cc, catTransfer,  'Capital One — Payment',               1100,    'transfer', '2026-04-27'),
    tx(chk,  catTransfer,  'Citi Double Cash — Payment',          -450,    'transfer', '2026-04-28'),
    tx(citi, catTransfer,  'Citi Double Cash — Payment',           450,    'transfer', '2026-04-28'),
    tx(chk,  catTransfer,  'Transfer to Ally Savings',            -400,    'transfer', '2026-04-30'),
    tx(ally, catTransfer,  'Transfer from Chase Checking',         400,    'transfer', '2026-04-30'),
  ])
  if (aprErr) return { ok: false, error: aprErr.message }

  // ── May 2026 ──────────────────────────────────────────────────────────────
  const mayErr = await insertTx([
    tx(chk,  catSalary,    'TechCorp Inc — Monthly Salary',        5500,   'income',   '2026-05-01'),
    tx(chk,  catFreelance, 'Freelance — UX Audit Report',           800,   'income',   '2026-05-20'),
    tx(chk,  catHousing,   'Skyview Apartments — Rent',           -1800,   'expense',  '2026-05-02'),
    tx(cfcc, catUtils,     'PG&E — Electric Bill',                -102.30, 'expense',  '2026-05-05'),
    tx(cfcc, catUtils,     'Comcast — Internet',                   -89.99, 'expense',  '2026-05-07'),
    tx(cfcc, catUtils,     'City Water & Sewage',                  -38.90, 'expense',  '2026-05-10'),
    tx(cfcc, catUtils,     'T-Mobile — Phone Plan',                -65,    'expense',  '2026-05-10'),
    tx(cfcc, catFood,      'Whole Foods Market',                  -182.60, 'expense',  '2026-05-04'),
    tx(cfcc, catFood,      "Trader Joe's",                         -79.80, 'expense',  '2026-05-11'),
    tx(cfcc, catFood,      'Costco Wholesale',                    -162.40, 'expense',  '2026-05-18'),
    tx(cfcc, catFood,      'Farmers Market',                       -48.50, 'expense',  '2026-05-24'),
    tx(c1cc, catFood,      'Avocado Toast Café',                   -22.40, 'expense',  '2026-05-03'),
    tx(c1cc, catFood,      "Mastro's Steakhouse",                 -186,    'expense',  '2026-05-08'),
    tx(c1cc, catFood,      'Starbucks',                             -8.60, 'expense',  '2026-05-12'),
    tx(c1cc, catFood,      'DoorDash — Pad Thai',                  -42.10, 'expense',  '2026-05-17'),
    tx(c1cc, catFood,      'Yard House',                           -74.80, 'expense',  '2026-05-23'),
    tx(c1cc, catFood,      'Starbucks',                             -6.80, 'expense',  '2026-05-29'),
    tx(citi, catTransport, 'Shell Gas Station',                    -66.40, 'expense',  '2026-05-05'),
    tx(citi, catTransport, 'Chevron Gas Station',                  -68.90, 'expense',  '2026-05-19'),
    tx(citi, catTransport, 'Jiffy Lube — Oil Change',              -89,    'expense',  '2026-05-13'),
    tx(cfcc, catEntertain, 'Netflix',                              -22.99, 'expense',  '2026-05-03'),
    tx(cfcc, catEntertain, 'Spotify Premium',                      -11.99, 'expense',  '2026-05-03'),
    tx(cfcc, catEntertain, 'Amazon Prime',                         -14.99, 'expense',  '2026-05-05'),
    tx(c1cc, catEntertain, 'Hulu',                                 -17.99, 'expense',  '2026-05-06'),
    tx(c1cc, catEntertain, 'Apple TV+',                            -10.99, 'expense',  '2026-05-08'),
    tx(c1cc, catEntertain, 'Music Festival Tickets',              -320,    'expense',  '2026-05-15'),
    tx(c1cc, catShopping,  'Amazon.com — Summer Gear',            -134.60, 'expense',  '2026-05-06'),
    tx(c1cc, catShopping,  'REI Co-op — Camping Gear',            -289.40, 'expense',  '2026-05-11'),
    tx(chk,  catHealth,    'Vision Center — Annual Exam',          -95,    'expense',  '2026-05-14'),
    tx(cfcc, catHealth,    'Rx — Monthly Prescription',            -28.50, 'expense',  '2026-05-22'),
    tx(chk,  catEducation, 'Coursera — AWS Certification',        -299,    'expense',  '2026-05-09'),
    tx(chk,  catTransfer,  'Chase Freedom — Payment',             -850,    'transfer', '2026-05-26'),
    tx(cfcc, catTransfer,  'Chase Freedom — Payment',              850,    'transfer', '2026-05-26'),
    tx(chk,  catTransfer,  'Capital One — Payment',               -920,    'transfer', '2026-05-27'),
    tx(c1cc, catTransfer,  'Capital One — Payment',                920,    'transfer', '2026-05-27'),
    tx(chk,  catTransfer,  'Citi Double Cash — Payment',          -460,    'transfer', '2026-05-28'),
    tx(citi, catTransfer,  'Citi Double Cash — Payment',           460,    'transfer', '2026-05-28'),
    tx(chk,  catTransfer,  'Transfer to Ally Savings',            -600,    'transfer', '2026-05-31'),
    tx(ally, catTransfer,  'Transfer from Chase Checking',         600,    'transfer', '2026-05-31'),
  ])
  if (mayErr) return { ok: false, error: mayErr.message }

  // ── June 2026 ─────────────────────────────────────────────────────────────
  const junErr = await insertTx([
    tx(chk,  catSalary,    'TechCorp Inc — Monthly Salary',        5500,   'income',   '2026-06-01'),
    tx(chk,  catInvest,    'Quarterly Dividend — VOO',               92.50,'income',   '2026-06-15'),
    tx(chk,  catHousing,   'Skyview Apartments — Rent',           -1800,   'expense',  '2026-06-02'),
    tx(cfcc, catUtils,     'PG&E — Electric Bill',                 -96.40, 'expense',  '2026-06-05'),
    tx(cfcc, catUtils,     'Comcast — Internet',                   -89.99, 'expense',  '2026-06-07'),
    tx(cfcc, catUtils,     'City Water & Sewage',                  -39.80, 'expense',  '2026-06-10'),
    tx(cfcc, catUtils,     'T-Mobile — Phone Plan',                -65,    'expense',  '2026-06-10'),
    tx(cfcc, catFood,      'Whole Foods Market',                  -172.40, 'expense',  '2026-06-04'),
    tx(cfcc, catFood,      "Trader Joe's",                         -91.20, 'expense',  '2026-06-11'),
    tx(cfcc, catFood,      'Costco Wholesale',                    -148.30, 'expense',  '2026-06-18'),
    tx(c1cc, catFood,      'Café Gratitude',                       -38.60, 'expense',  '2026-06-03'),
    tx(c1cc, catFood,      'Nobu Restaurant',                      -110,   'expense',  '2026-06-07'),
    tx(c1cc, catFood,      'Starbucks',                             -9.20, 'expense',  '2026-06-10'),
    tx(c1cc, catFood,      'Uber Eats — Burgers',                  -48.90, 'expense',  '2026-06-14'),
    tx(c1cc, catFood,      'Starbucks',                             -7.80, 'expense',  '2026-06-21'),
    tx(citi, catTransport, 'Chevron Gas Station',                  -67.80, 'expense',  '2026-06-06'),
    tx(citi, catTransport, 'Shell Gas Station',                    -72.40, 'expense',  '2026-06-19'),
    tx(cfcc, catEntertain, 'Netflix',                              -22.99, 'expense',  '2026-06-03'),
    tx(cfcc, catEntertain, 'Spotify Premium',                      -11.99, 'expense',  '2026-06-03'),
    tx(cfcc, catEntertain, 'Amazon Prime',                         -14.99, 'expense',  '2026-06-05'),
    tx(c1cc, catEntertain, 'Hulu',                                 -17.99, 'expense',  '2026-06-06'),
    tx(c1cc, catEntertain, 'Apple TV+',                            -10.99, 'expense',  '2026-06-08'),
    tx(c1cc, catShopping,  'Amazon.com — Smart Home',             -168.40, 'expense',  '2026-06-05'),
    tx(c1cc, catShopping,  'Lululemon',                           -198,    'expense',  '2026-06-12'),
    tx(cfcc, catHealth,    'Dental Cleaning — Dr. Lee',            -95,    'expense',  '2026-06-09'),
    tx(chk,  catTransfer,  'Chase Freedom — Payment',             -800,    'transfer', '2026-06-20'),
    tx(cfcc, catTransfer,  'Chase Freedom — Payment',              800,    'transfer', '2026-06-20'),
    tx(chk,  catTransfer,  'Capital One — Payment',               -850,    'transfer', '2026-06-21'),
    tx(c1cc, catTransfer,  'Capital One — Payment',                850,    'transfer', '2026-06-21'),
    tx(chk,  catTransfer,  'Transfer to Ally Savings',            -500,    'transfer', '2026-06-22'),
    tx(ally, catTransfer,  'Transfer from Chase Checking',         500,    'transfer', '2026-06-22'),
  ])
  if (junErr) return { ok: false, error: junErr.message }

  // ── investments ───────────────────────────────────────────────────────────
  const { error: invErr } = await supabase.from('investments').insert([
    { user_id: uid, asset_type: 'stocks',       name: 'Apple Inc.',            symbol: 'AAPL', units: 12,    purchase_price: 145.80,  current_price: 225.40,  allocation_percentage: 30, color: '#3B82F6' },
    { user_id: uid, asset_type: 'stocks',       name: 'Microsoft Corp.',       symbol: 'MSFT', units: 8,     purchase_price: 310.25,  current_price: 465.80,  allocation_percentage: 20, color: '#6366F1' },
    { user_id: uid, asset_type: 'mutual_funds', name: 'Vanguard S&P 500 ETF', symbol: 'VOO',  units: 15,    purchase_price: 385.60,  current_price: 530.20,  allocation_percentage: 25, color: '#10B981' },
    { user_id: uid, asset_type: 'crypto',       name: 'Bitcoin',               symbol: 'BTC',  units: 0.08,  purchase_price: 42000,   current_price: 90400,   allocation_percentage: 15, color: '#F59E0B' },
    { user_id: uid, asset_type: 'crypto',       name: 'Ethereum',              symbol: 'ETH',  units: 2.5,   purchase_price: 2100,    current_price: 3200,    allocation_percentage: 7,  color: '#8B5CF6' },
    { user_id: uid, asset_type: 'gold',         name: 'SPDR Gold Shares',      symbol: 'GLD',  units: 5,     purchase_price: 165.40,  current_price: 218.60,  allocation_percentage: 3,  color: '#EAB308' },
  ])
  if (invErr) return { ok: false, error: invErr.message }

  // ── goals ─────────────────────────────────────────────────────────────────
  const { error: goalErr } = await supabase.from('goals').insert([
    { user_id: uid, name: 'Emergency Fund',    target_amount: 20000, current_amount: 16000, deadline: '2026-12-31', category: 'Safety Net', icon: '🛡️', color: 'from-blue-600 to-blue-400',       status: 'active' },
    { user_id: uid, name: 'Europe Vacation',   target_amount: 5000,  current_amount: 2800,  deadline: '2026-09-15', category: 'Travel',     icon: '✈️', color: 'from-purple-600 to-pink-500',     status: 'active' },
    { user_id: uid, name: 'New MacBook Pro',   target_amount: 3500,  current_amount: 1850,  deadline: '2026-08-01', category: 'Tech',       icon: '💻', color: 'from-gray-600 to-gray-400',       status: 'active' },
    { user_id: uid, name: 'Home Down Payment', target_amount: 80000, current_amount: 31500, deadline: '2028-12-31', category: 'Housing',    icon: '🏠', color: 'from-green-600 to-teal-500',      status: 'active' },
  ])
  if (goalErr) return { ok: false, error: goalErr.message }

  return { ok: true }
}
