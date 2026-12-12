# HST administrator authorization repair and production settings

## Why the error occurs

The Angular login validates the signed-in user's `public.profiles` row. The selected workspace must match `profiles.role`, and the profile must have `active = true`. A correct email/password alone does not grant administrator privileges.

## Repair the owner profile

1. Open the Supabase project configured in `src/environments/environment.ts`.
2. In Authentication -> Users, confirm the intended owner account `gokulrajts22@gmail.com` exists.
3. Open SQL Editor and run `supabase/manual/20261212_admin_profile_bootstrap.sql`.
4. The verification query must return exactly one row with `role = admin` and `active = true`.
5. If there is no row, create the owner account in Authentication -> Users first, then run the SQL again.
6. If the row is still not updated, verify the Supabase project reference is the same one used by the deployed site.
7. Sign in at `https://www.hsttransportlogistics.sg/login`, selecting **Administrator**.

This script only promotes the explicitly named owner account's existing profile. It does not reset a password, create an Auth user, disable RLS, or grant access based only on browser input. Never put a Supabase service-role key in Angular.

## Production URL

The Angular environment now uses `https://www.hsttransportlogistics.sg` as `appUrl` for password-recovery redirects. In Supabase Authentication -> URL Configuration, set the Site URL to that origin and allow these redirect URLs:

- `https://www.hsttransportlogistics.sg/**`
- `https://hsttransportlogistics.sg/**`
- `http://localhost:4200/**` (local testing only)

## Build and deployment

Run `npm install` then `npm run build`. Deploy the generated Angular browser output from `dist/` to the hosting account already serving `www.hsttransportlogistics.sg`. Keep the existing domain/DNS configuration unless the hosting provider's deployment instructions explicitly require a change. After deployment, test `/`, `/login`, `/admin`, forgot-password, and the recovery callback.

A live deployment cannot be performed from this source ZIP alone. It requires authorized access to the active hosting project/account and confirmation of the current deployment provider. Do not share account passwords, Supabase service-role keys, or private tokens in chat.
