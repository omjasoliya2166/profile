# Om Jasoliya: Portfolio and Admin Dashboard

React + TypeScript + Vite + Tailwind + Framer Motion on the front end. Supabase (Postgres, Auth, Storage, Edge Functions) on the back end. Deploys to Vercel and Supabase free tiers.

- **Public site** at `/`: hero, about, education, skills, projects, certificates, achievements, live LeetCode stats, contact form. Everything is read from the database.
- **Admin dashboard** at `/admin` (login at `/admin/login`): manage every piece of content, files, messages, LeetCode and site settings.
- **Security**: Supabase Auth plus an `admin_users` allowlist, enforced by Row Level Security. The browser only ever holds the public anon key.

## What you need to provide

| Item | Where to find it | Why |
|---|---|---|
| Supabase **anon (public) key** | Supabase, Project Settings, API | Goes in `.env` as `VITE_SUPABASE_ANON_KEY`. The project URL is already filled in. |
| An **admin email and password** | You choose them | Creates the one account allowed to edit content. |
| Your **resume PDF**, profile photo, certificates, project thumbnails | Your files | Upload them from `/admin`. Nothing is invented for you. |
| **GitHub and live URLs** for your two projects | Your repos | Add in Admin, Projects. Buttons stay hidden until set. |
| **Qualification** for Gujarat University | You | The seed uses "M.Sc. Information Technology" (taken from your title). Change it in Admin, Education if it is different. |
| Education **dates** | You | Left empty on purpose. |

Never put the `service_role` key in `.env`, in any `VITE_` variable, or in Vercel. This project does not need it in the browser, and the Edge Function receives it automatically from Supabase.

## 1. Run it locally

```bash
npm install
cp .env.example .env        # then set VITE_SUPABASE_ANON_KEY
npm run dev                 # http://localhost:5173
```

If the variables are missing, the site shows a setup screen instead of breaking.

## 2. Set up Supabase

Open your project at `https://llnqcqqytsbsjfultbwt.supabase.co` (dashboard: supabase.com/dashboard).

1. **Database.** SQL Editor, New query, paste `supabase/schema.sql`, Run. It creates the tables, indexes, constraints, RLS policies, the four storage buckets (`profile-images`, `project-images`, `certificates`, `resumes`) and their policies. It is safe to run again.
2. **Initial content.** Run `supabase/seed.sql`. It adds your profile, education, skills, the two projects and three achievements from your brief.
3. **Create your admin account.** Authentication, Users, Add user. Enter your email and a strong password, and tick Auto Confirm User.
4. **Authorize it.** In the SQL Editor run:
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'omjasoliya21@gmail.com'
   on conflict do nothing;
   ```
   (Use the email you created the account with.) Only users in this table can write anything.
5. **Close signups.** Authentication, Sign In / Providers, switch **off** "Allow new users to sign up". Even if someone did sign up, RLS would still block them, but there is no reason to leave it open.
6. **Auth URLs.** Authentication, URL Configuration: set Site URL to your Vercel URL (and add `http://localhost:5173` for development).

## 3. Deploy the LeetCode function

LeetCode is fetched on the server so the browser never calls LeetCode and no keys are exposed.

```bash
npm i -g supabase                                   # or: npx supabase ...
supabase login
supabase link --project-ref llnqcqqytsbsjfultbwt
supabase functions deploy leetcode-sync
```

If the browser reports a CORS preflight failure and the function URL responds with 404, deploy `leetcode-sync` to the same Supabase project; the function is not available until deployment completes.
The function accepts public requests for cached stats; manual refresh authorization is checked inside the function against `admin_users`.

How it behaves:

- Uses the username saved in Admin, LeetCode (seeded with `omjasoliya21`).
- Visitors get the cached data. If it is older than 6 hours, the first visit triggers a refresh, so stats stay current without a scheduler.
- You can force a refresh from Admin, LeetCode (or the Refresh button on the site while signed in as admin). Forced refreshes are limited to one every 15 seconds. Failed attempts retry at most every 5 minutes.
- On any failure (rate limit, network, unknown user) the last good data stays visible with a notice. If there has never been a successful fetch, the section explains that and shows no numbers.
- Optional: `supabase/cron.sql` refreshes every 6 hours even with no visitors (needs the `pg_cron` and `pg_net` extensions).

LeetCode has no official public API. This uses the same GraphQL endpoint their site uses, which can change or rate-limit without notice. That is why errors are surfaced instead of hidden.

## 4. Deploy the site to Vercel

1. Push the project to GitHub.
2. Vercel, Add New, Project, import the repo. The framework is detected as Vite (build `npm run build`, output `dist`). `vercel.json` already handles SPA routing and security headers.
3. Add environment variables (Production and Preview):
   - `VITE_SUPABASE_URL` = `https://llnqcqqytsbsjfultbwt.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = your anon key
   - `VITE_SITE_URL` = your final URL, without a trailing slash
4. Deploy, then replace `your-site.vercel.app` in `public/sitemap.xml` and `public/robots.txt` with your real domain and redeploy.
5. Add the final URL to Supabase, Authentication, URL Configuration.

## 5. First-time checklist after deploy

1. Visit `/admin/login` and sign in.
2. Profile: add a profile image. Resume: upload your PDF (the Download resume buttons appear automatically).
3. Projects: add GitHub and live URLs and thumbnails. Certificates: upload your files.
4. Education: add dates if you want them shown.
5. LeetCode: press Refresh now and confirm real numbers appear.
6. Website settings: review the SEO title and description, and which sections are on.

## Project structure

```
src/
  components/        Navbar, Footer, Heatmap, ui/ (Button, Dialog, Field, Feedback...), admin/ (shared admin parts),
                     sections/ (Hero, About, Education, Skills, Projects, Certificates, Achievements, LeetCode, Contact)
  context/           Auth, Portfolio data, Theme, Toast
  hooks/             useRows (admin data + reorder helper), useMeta (SEO tags)
  lib/               supabase client, storage (validated uploads), validators (zod), leetcode, icons, types
  pages/             Home, SetupNotice, admin/ (Login, Layout, Overview, Profile, Projects, Certificates,
                     Skills, Achievements, Education, LeetCode, Messages, Resume, Settings)
supabase/
  schema.sql         tables, indexes, constraints, RLS, buckets, storage policies
  seed.sql           your initial content
  cron.sql           optional 6-hourly LeetCode refresh
  functions/leetcode-sync/index.ts
  tests/rls.test.sql RLS test matrix
```

## Security model

- **Authorization lives in the database.** Every write policy requires `public.is_admin()`, which checks the `admin_users` allowlist. The React route guard is only for UX; bypassing it gains nothing.
- **Public reads** are limited to portfolio content. Unpublished projects and certificates are hidden from visitors.
- **Contact messages**: anyone can insert (with length and format constraints, and `is_read` forced to false); only the admin can read, update or delete. Visitors cannot read back what they sent.
- **LeetCode stats** cannot be written from the browser at all (not even by the admin). Only the Edge Function, using the service role, writes them, so numbers cannot be forged client-side.
- **Storage**: buckets have size and MIME limits enforced by Supabase, public read by URL only (no listing), and writes only for the admin. The client also validates type and size first and never trusts the original filename.
- **Inputs** are validated with zod in the browser and by CHECK constraints in Postgres (URL schemes limited to http/https, so `javascript:` URLs are rejected). React escapes all rendered text.
- Contact form has a honeypot field and a 30 second client cooldown. For heavier abuse protection, add Cloudflare Turnstile or a rate-limited Edge Function.
- Admin pages send `noindex`, and `robots.txt` disallows `/admin`.

## Testing checklist

Run through this after deploying. Items marked (auto) were covered by the automated runs described below.

**Auth and access**
- [ ] `/admin` while signed out redirects to `/admin/login` (auto)
- [ ] Wrong password shows a generic error (auto)
- [ ] A signed-in user who is not in `admin_users` is rejected (auto)
- [ ] Sign in works, sign out returns to login (auto)

**Content management**
- [ ] Add, edit, reorder, feature and delete a project; delete asks for confirmation (auto for form validation and confirmation)
- [ ] Upload a JPG, a PNG and a PDF certificate; preview and download each
- [ ] Try uploading a `.exe` or a file over the limit: it is refused with a clear message
- [ ] Skills: add category, add skill, set proficiency (bar appears), clear it (bar disappears), reorder, delete
- [ ] Achievements and education: add, edit, delete
- [ ] Resume: upload a new PDF; the public Download resume button serves the new file and the old file is removed
- [ ] Settings: turn a section off; it and its nav link disappear from the public site

**Public site**
- [ ] Contact form: validation messages, success message, message appears in Admin, Messages; mark read/unread; delete
- [ ] Certificate search and category filter
- [ ] Theme toggle persists after reload (auto)
- [ ] Mobile menu, no horizontal scroll, nothing clipped at 390px (auto)
- [ ] LeetCode: real numbers appear, Refresh works, last-updated time is shown, profile link opens your profile

**Database security** (run `supabase/tests/rls.test.sql` on a scratch database)
- [ ] Anonymous users cannot read `contact_messages`, `admin_users`, or unpublished rows (auto)
- [ ] Non-admin users cannot insert, update or delete anything (auto)
- [ ] Nobody can write `leetcode_stats` from the browser (auto)

## Useful commands

```bash
npm run dev       # development server
npm run build     # type-check and production build
npm run preview   # serve the production build locally
```
