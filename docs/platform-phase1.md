# Platform phase 1 inspection

The site is Next.js App Router. Content, exams, and the existing QPay gate live in TypeScript and local JSON files. `@supabase/supabase-js` was not installed. No Supabase URL is configured in this environment, so the live database has not been changed.

## Other command, now on main

Commits after `46dc4e7` changed QPay only:

- Accepts `QPAY_USERNAME`, `QPAY_PASSWORD`, and `QPAY_INVOICE_CODE` as aliases.
- Can create an invoice through `esimmongolia.com` Netlify functions.
- Shows the real QPay error and the open part of a lesson before payment.

That work stays. This phase does not remove it and does not turn on a second payment flow.

## Existing schema

`supabase/schema.sql` already has `profiles`, `user_roles` (`student`, `agent`, `partner`, `admin`), study-abroad `applications`, `payments`, and `audit_logs`. `supabase/content-platform.sql` repeats `profiles`, `payments`, and `questions`. Do not apply that file on a database that already ran `schema.sql`.

## This phase

`supabase/platform-phase1.sql` widens the role check, then adds teacher and center applications, project rows, subjects, feature flags, and empty future money tables. Paid flags are false. Students cannot insert `approved`. Only `is_super_admin()` can update an application.

The first super admin is inserted by hand in the SQL editor. The website cannot grant that role.

Environment names, set on the host, never committed:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

The service role key is not read by these pages.
