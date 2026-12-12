# HST customer/company account status UI update

## Included change
- The Enabled/Disabled status badge in the Customer & company accounts table is now clickable.
- Clicking the badge calls the existing `toggleAccountEnabled()` handler and changes the label immediately.
- The separate Enable/Disable action was removed; Reset pwd and Delete remain.

## Important production security and data-sync limitation
This project currently stores managed-account records (including password strings) in browser `localStorage`. Its `syncTableToSupabase()` helper sends records to the Supabase REST table using the public anon key. This is not equivalent to managing Supabase Auth users, and it does not securely reset an Auth user's password, disable sign-in, or delete the Auth user. Do not treat the existing Reset pwd, Disable, or Delete handlers as production account administration until they are moved behind a Supabase Edge Function (or trusted server) that:

1. Verifies the caller's Supabase access token and checks the caller's `profiles.role = 'admin'` on the server.
2. Uses the Supabase service-role key only as a server-side secret, never in Angular/browser code.
3. Creates/updates/deletes the corresponding `auth.users` record and the application profile/account record transactionally or with compensating error handling.
4. Stores no plaintext passwords in `managed_accounts` or browser storage; reset passwords should be generated server-side and delivered through a secure one-time flow.
5. Enforces `enabled = false` during sign-in (for example via a server-checked profile status or Auth hook), not merely by hiding access in the UI.

## Deployment
This archive is a source update, not a live deployment. Deploy only after the secure Edge Function and database policies are configured and tested. No hosting provider credentials or deployment connection were available in this task, so the live site was not changed.
