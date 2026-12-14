-- OPTIONAL: refresh LeetCode statistics every 6 hours even when nobody visits the site.
-- (Without this, the first visitor after 6 hours triggers the refresh automatically.)
-- 1) Enable extensions: Dashboard > Database > Extensions > pg_cron and pg_net.
-- 2) Replace the two placeholders (the anon key is a public key) and run in the SQL editor.
select cron.schedule(
  'leetcode-sync-6h',
  '0 */6 * * *',
  $$
  select net.http_post(
    url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/leetcode-sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer YOUR-ANON-KEY'
    ),
    body := '{}'::jsonb
  );
  $$
);
