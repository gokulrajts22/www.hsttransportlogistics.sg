# HST Transport & Logistics — Angular + Supabase

This project is pre-linked in configuration to Supabase project `acossqicjvkjwfyxweue`; the public publishable key supplied by the project owner is configured in src/environments/environment.ts. Authenticated deployment steps still require owner access.

This project retains the existing HST homepage, branding, services, pricing, poster image and responsive styling. The portal has been upgraded from browser-local demo records to Supabase authentication and database access.

## What is implemented

- Cinematic homepage with the existing logistics MP4 background, local WebP poster fallback, and a locally stored animated SVG overlay showing a cargo aircraft and container ship in motion. Video is muted, autoplay-enabled and respects reduced-motion settings.
- Supabase email/password sign-in, session persistence and refresh.
- Role-selecting sign-in for Administrator, Customer and Company; the authenticated profile role must match the selected workspace. Separate `/admin`, `/customer` and `/company` routes are protected by a client route guard and database Row Level Security (RLS).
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

The project URL is preconfigured. The public publishable key is configured in the frontend. SMTP credentials and the service-role key are not included. The service-role key must remain a server-side Supabase secret. No real accounts or passwords are hard-coded into the application.

### 1. Create/configure Supabase

1. Open your existing project: https://supabase.com/dashboard/project/acossqicjvkjwfyxweue
2. The supplied public publishable key is already set in `src/environments/environment.ts`; verify it under Project Settings → API Keys if you rotate keys. The project URL is already set to `https://acossqicjvkjwfyxweue.supabase.co`.
3. Leave `appUrl` empty to use the current browser origin automatically, or set it to the exact HTTPS production origin.
4. Never put the `service_role` / secret key in this file or any frontend environment file.

### 2. Create the database

Run `supabase/migrations/202612100001_hst_core.sql` in the Supabase SQL Editor, or link the project with the Supabase CLI and run `supabase db push`.

The migration creates `profiles`, `companies`, `shipments`, and `quote_requests`; enables RLS; installs the profile creation trigger; adds the public tracking RPC; and enables the shipments table for Realtime.

### 3. Bootstrap the first administrator

1. In Supabase Dashboard → Authentication → Users, create the owner/admin user using the intended admin email and a strong new password. Do not reuse credentials previously pasted into a chat.
2. Run `supabase/manual/20261212_admin_profile_bootstrap.sql` after the Auth user exists. Confirm it returns one row with `role = admin` and `active = true`.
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
supabase link --project-ref acossqicjvkjwfyxweue
supabase functions deploy admin-create-user
```

The Edge Function uses Supabase's server-side `SUPABASE_SERVICE_ROLE_KEY` environment secret. Do not copy this secret into Angular. Configure `APP_ORIGIN` as an Edge Function secret to your exact site origin, for example:

```bash
supabase secrets set APP_ORIGIN=https://www.hsttransportlogistics.sg
```

For local development, set `APP_ORIGIN=http://localhost:4200` in the local function environment. The function rejects requests from any other browser origin. The function verifies the caller's JWT and checks that the caller has an active `admin` profile before creating users. It only permits customer/company role creation.

### 6. Install and run (Windows PowerShell)

Requires Node.js 22.12+ or 24+, and npm 10.9+.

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

1. Owner signs in by selecting Administrator and using the administrator account bootstrapped in Supabase. The login screen offers username/email and password fields only after a workspace is selected.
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
- The background MP4 is streamed from Pexels and needs internet access; the local `hst-logistics-banner.webp` poster and `hst-transport-motion.svg` animated transport overlay remain in `src/assets`. Reduced-motion preference hides autoplay video.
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

## 8. Vercel deployment (production frontend)

This project includes `vercel.json` with an SPA rewrite so direct visits and browser refreshes on `/login`, `/admin`, `/customer`, and `/company` return the Angular app.

1. Push the contents of this `hst-angular` folder to a private GitHub repository (or import the folder using a supported Vercel workflow).
2. In Vercel, create a project and import that repository. If the repository contains this folder as a subdirectory, set Root Directory to `hst-angular`; if the repository root is this folder, leave Root Directory as `.`.
3. Select Angular as the framework preset. Build command: `npm run build`. The project uses Angular's application builder; verify the detected output directory is `dist/hst-transport/browser` (if Vercel detects the Angular output automatically, keep its detected value).
4. Set the Vercel Node.js build runtime to Node 22.12+ or Node 24+, matching `package.json` engines.
5. Before the production deployment, set `appUrl` in `src/environments/environment.ts` to `https://www.hsttransportlogistics.sg`. The public publishable key is already configured. The Supabase project URL and project reference are already configured for `acossqicjvkjwfyxweue`. These values are public frontend configuration; never add the service-role key.
6. Deploy a preview first, test the site and role-protected routes, then promote/deploy production.
7. In Vercel Project Settings → Domains, add `www.hsttransportlogistics.sg` (and optionally the apex `hsttransportlogistics.sg`). Follow the exact DNS records Vercel displays for this project. DNS records depend on the domain's current DNS provider; do not copy generic records if Vercel displays different targets.
8. In Supabase Authentication → URL Configuration, add `https://www.hsttransportlogistics.sg/**` and `https://hsttransportlogistics.sg/**` to the allowed redirect URLs (plus `http://localhost:4200/**` for local testing), and set the Site URL to `https://www.hsttransportlogistics.sg` after DNS/HTTPS is verified. The recovery email redirect is `https://www.hsttransportlogistics.sg/login?mode=update-password`; the wildcard entries allow this route and its query string. Configure the Edge Function `APP_ORIGIN` secret to `https://www.hsttransportlogistics.sg`.

Important: Vercel deployment, Supabase linking/migration, Edge Function deployment, SMTP, and DNS changes require authenticated access to the respective owner accounts. This source archive does not contain those credentials and does not claim those operations have been completed.


Admin recovery note: the project source cannot set a live Supabase password. Use Supabase Dashboard → Authentication → Users to send a recovery link or perform an authorized password update. Never commit the password or service-role key to frontend files. The client-side TypeScript type-check passes; a full Angular production build requires Node.js 22.22.3+ or 24.15.0+ because the installed Angular CLI refuses the runtime version in this environment.


## Password recovery troubleshooting (important)

- The active Angular login page sends recovery emails through the single `SupabaseService` client and redirects to `/login?mode=update-password` on the current site origin (or `environment.appUrl` when explicitly configured).
- In Supabase Dashboard → Authentication → URL Configuration, set the Site URL to the exact production origin and add redirect allowlist entries for each deployed hostname, for example `https://www.hsttransportlogistics.sg/**`, `https://hsttransportlogistics.sg/**`, and `http://localhost:4200/**` for local development. Do not enter the Supabase project URL as the frontend redirect URL.
- If using another hosting domain or a Vercel preview domain, add that exact hostname with `/**` as an allowed redirect URL, or use the production domain for the deployed build.
- The recovery email must open the same deployed frontend that requested it. The page should display “Choose a new password”; after saving, sign in with the new password.
- Supabase Dashboard → Authentication → Email Templates → Reset Password must retain the Supabase recovery link variable (normally `{{ .ConfirmationURL }}`). Do not replace it with a hard-coded homepage URL.
- If the email opens the homepage or shows “link is invalid/expired”, check the email's actual destination URL, the allowlist hostname, the deployed SPA rewrite, and Supabase Auth logs. Request a fresh email after changing URL settings.
