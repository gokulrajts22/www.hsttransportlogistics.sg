# HST Transport & Logistics — Angular + Supabase

This project retains the existing HST homepage, branding, services, pricing, poster image and responsive styling. The portal has been upgraded from browser-local demo records to Supabase authentication and database access.

## What is implemented

- Cinematic full-bleed homepage video with 0.72x slow-motion playback, dark overlay, local WebP poster fallback, muted autoplay and reduced-motion handling.
- Supabase email/password sign-in, session persistence and refresh.
- Separate `/admin`, `/customer` and `/company` routes protected by a client route guard and database Row Level Security (RLS).
- Forgot-password email flow, signed-in password change and password update flow.
- Admin account creation through a protected Supabase Edge Function (service-role key remains server-side).
- Admin enable/disable of customer and company profiles.
- Admin shipment create/update/delete; optional company assignment.
- Customer/company shipment visibility based on assigned email / company ID.
- Realtime shipment refresh via Supabase Realtime.
- Public quote request submission and admin quote inbox.
- Public tracking RPC returns limited public tracking fields, not internal notes or customer email.
- SQL migration with tables, indexes, trigger, grants and RLS policies.

## Setup required before login works

The ZIP does not contain your Supabase project URL, anon key, SMTP credentials, or service-role key. These are private deployment settings and cannot be inferred. No real accounts or passwords are hard-coded into the application.

### 1. Create/configure Supabase

1. Create a Supabase project at https://supabase.com/dashboard.
2. In Project Settings → API, copy the Project URL and the `anon` / publishable key.
3. Edit `src/environments/environment.ts`:
   - `supabaseUrl`: your Project URL.
   - `supabaseAnonKey`: your public anon/publishable key.
   - `appUrl`: leave as an empty string to use the current browser origin automatically, or set it to the exact deployed website origin.
4. Never put the `service_role` key in this file or any frontend environment file.

### 2. Create the database

Run `supabase/migrations/202612100001_hst_core.sql` in the Supabase SQL Editor, or link the project with the Supabase CLI and run `supabase db push`.

The migration creates `profiles`, `companies`, `shipments`, and `quote_requests`; enables RLS; installs the profile creation trigger; adds the public tracking RPC; and enables the shipments table for Realtime.

### 3. Bootstrap the first administrator

1. In Supabase Dashboard → Authentication → Users, create the owner/admin user using the intended admin email and a strong new password. Do not reuse credentials previously pasted into a chat.
2. Run `supabase/manual/20261212_admin_profile_bootstrap.sql` after the Auth user exists. It promotes the specified profile to an active administrator. Confirm the verification query returns exactly one row with `role = admin` and `active = true`.
   ```sql
   update public.profiles
   set role = 'admin', active = true
   where lower(email) = lower('YOUR_ADMIN_EMAIL');
   ```
3. Sign in at `/login`. The email must match the profile row.

The migration deliberately does not create a default admin or seed password. The first admin is established manually by the project owner.

### 4. Configure custom password recovery email

In Supabase Dashboard:

1. Go to Authentication → URL Configuration.
2. Add both local and production callback URLs, for example:
   - `http://localhost:4200/login`
   - `https://YOUR_DOMAIN/login`
3. Go to Authentication → SMTP Settings and configure your own SMTP provider, sender name and sender email. Supabase's default mail service is rate-limited and is not intended for production.
4. Set the intended custom recovery destination / owner mailbox in your own mail routing and test the recovery message end-to-end.
5. Ensure `appUrl` in `src/environments/environment.ts` matches the site being tested.

The application does not hard-code a recovery mailbox. Supabase sends each password-reset link to the email address of the account being recovered. For the owner/admin account, use the owner's monitored mailbox as that account's login email. Custom SMTP controls the sender and delivery service; it does not change the reset-link recipient. A central mailbox that receives reset links for other users is not implemented because it would weaken account ownership and recovery security.

### 5. Deploy protected account creation function

Install the Supabase CLI, authenticate and link your project:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy admin-create-user
```

The Edge Function uses Supabase's server-side `SUPABASE_SERVICE_ROLE_KEY` environment secret. Do not copy this secret into Angular. Configure `APP_ORIGIN` as an Edge Function secret to your exact site origin, for example:

```bash
supabase secrets set APP_ORIGIN=https://YOUR_DOMAIN
```

For local development, set `APP_ORIGIN=http://localhost:4200` in the local function environment. The function verifies the caller's JWT and checks that the caller has an active `admin` profile before creating users. It only permits customer/company role creation.

### 6. Install and run (Windows PowerShell)

Requires Node.js 22.22.3+ (Node 22 line) or 24.15.0+ (Node 24 line), and npm 10.9+.

```powershell
npm.cmd install
npm.cmd start
```

Open http://localhost:4200.

Build:

```powershell
npm.cmd run build
```

### 7. Initial operational workflow

1. Owner signs in using the administrator account bootstrapped in Supabase.
2. Admin opens User accounts and creates customer/company accounts.
3. Admin creates shipment records and assigns a customer email and, if relevant, a company account.
4. Customer sees shipments matching their account email. Company sees shipments assigned to its company ID.
5. Shipment changes synchronize to open portals through Supabase Realtime.
6. Public website visitors can submit quote requests and look up tracking references.

## Security notes and limitations

- Supabase Auth stores password hashes; this app never stores passwords in localStorage.
- The anon key is expected to be public; RLS is the actual data boundary. The service-role key is only used by the Edge Function.
- The browser route guard is for navigation only. RLS policies enforce data permissions on the server.
- Admin can create customer/company accounts and enable/disable profiles. This UI does not yet provide user deletion or arbitrary role editing.
- The public tracking RPC reveals the tracking reference, cargo type, service, route, status, ETA and public update text. Do not put private notes in `public_notes`.
- Quote submission is public. Add CAPTCHA / rate limiting and a production mail notification workflow before advertising the form widely.
- Shipment tracking reflects records entered by HST staff. It is not a carrier GPS feed or automatic carrier integration.
- The banner MP4 is streamed from Pexels and needs internet access; the local `hst-logistics-banner.webp` poster remains available as the fallback. Reduced-motion preference hides autoplay video.
- Set up backups, MFA for administrators, custom SMTP, domain allowlists and production monitoring before launch.

## Project structure

- `src/app/app.component.ts` — public HST homepage, cinematic video banner, quote and public tracking.
- `src/app/login.component.ts` — sign-in, forgot password and password update.
- `src/app/portal.component.ts` — role-specific dashboard.
- `src/app/supabase.service.ts` — Supabase data/auth client.
- `src/app/auth.guard.ts` — role-aware route guard.
- `src/environments/environment.ts` — public Supabase project settings.
- `supabase/migrations/` — schema and RLS migration.
- `supabase/functions/admin-create-user/` — secure admin account provisioning.
set "PATH=C:\Program Files\nodejs;%PATH%"

## Admin login repair and verification notes (2026-12-12)

- The login now trusts only `profiles.role` returned by Supabase. Merely typing the admin email or changing browser metadata cannot grant admin access.
- The API-key error message now points to the exact Supabase Dashboard setting. A browser build cannot verify that a key belongs to the configured project; confirm the Project URL and publishable key are copied from the same Supabase project.
- Password recovery uses the current website origin by default, avoiding a production reset link that incorrectly redirects to localhost.
- To set or reset the admin password, use Supabase Dashboard → Authentication → Users → select the existing admin user → send a password recovery email, then complete the secure link. Alternatively use the dashboard's supported admin password update workflow. Do not put a password or service-role key in this frontend project.
- The supplied password mentioned in the support request is not embedded in source code, SQL, logs, or this ZIP. Since this workspace has no authenticated Supabase project-admin session, it cannot change the live account password or verify the live account.
