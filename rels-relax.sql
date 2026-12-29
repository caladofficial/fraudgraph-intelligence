-- =============================================================
-- FraudGraph Intelligence — Relax RLS for anonymous reads
-- =============================================================
-- Run this in the Supabase SQL Editor for project
-- qhvpamsfjkshlqtmukfx, OR via:  supabase db shell  (then paste)
--
-- Effect: every table the frontend reads (entities, transactions,
-- alerts, cases, risk_assessments, organizations) becomes readable
-- by anonymous (unauthenticated) users via the publishable/anon key.
-- Writes stay locked down (no permissive INSERT/UPDATE/DELETE here),
-- so the service-role key remains the only way to seed/mutate.
--
-- This is idempotent: safe to run more than once.
-- =============================================================

-- 1) Ensure RLS is enabled on every relevant table (Supabase usually
--    already does this; this is a safety net).
ALTER TABLE public.entities            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_assessments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations       ENABLE ROW LEVEL SECURITY;

-- 2) Add a permissive SELECT policy per table so anonymous users can
--    read all rows. (USING (true) = read allowed for anon + authed + service.)

CREATE POLICY IF NOT EXISTS "entities_anon_select"
    ON public.entities            FOR SELECT USING (true);

CREATE POLICY IF NOT EXISTS "transactions_anon_select"
    ON public.transactions        FOR SELECT USING (true);

CREATE POLICY IF NOT EXISTS "alerts_anon_select"
    ON public.alerts              FOR SELECT USING (true);

CREATE POLICY IF NOT EXISTS "cases_anon_select"
    ON public.cases               FOR SELECT USING (true);

CREATE POLICY IF NOT EXISTS "risk_assessments_anon_select"
    ON public.risk_assessments    FOR SELECT USING (true);

CREATE POLICY IF NOT EXISTS "organizations_anon_select"
    ON public.organizations       FOR SELECT USING (true);

-- 3) (Optional) If you prefer reads scoped to LOGGED-IN users only
--    instead of fully anonymous, replace each `USING (true)` above with:
--
--    USING ( auth.role() = 'authenticated' )
--
--    and keep the publishable key in the frontend. Anonymous visitors
--    would then see empty data until they sign in. For this demo we use
--    `USING (true)` so the seeded data is visible to everyone.

-- 4) Verify the policies are in place:
-- SELECT relname, policyname, permissive, cmd, roles
-- FROM pg_policies
-- WHERE schemaname = 'public'
--   AND relname IN ('entities','transactions','alerts','cases','risk_assessments','organizations');
