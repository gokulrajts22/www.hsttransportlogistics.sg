$ErrorActionPreference = 'Stop'
$ProjectRef = 'acossqicjvkjwfyxweue'

if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
  throw 'Supabase CLI is not installed. Install it from https://supabase.com/docs/guides/cli/getting-started'
}

Write-Host "HST Supabase deployment target: $ProjectRef" -ForegroundColor Cyan
Write-Host 'This script will not reset or delete your remote database.' -ForegroundColor Yellow

supabase login
if ($LASTEXITCODE -ne 0) { throw 'Supabase CLI login failed.' }

supabase link --project-ref $ProjectRef
if ($LASTEXITCODE -ne 0) { throw 'Could not link the Supabase project. Check project access and database password.' }

Write-Host 'Reviewing pending migrations...' -ForegroundColor Cyan
supabase migration list --remote
if ($LASTEXITCODE -ne 0) { throw 'Could not read remote migration history.' }
supabase db push --dry-run --remote
if ($LASTEXITCODE -ne 0) { throw 'Migration dry-run failed. Resolve schema/history differences before deploying.' }

$confirm = Read-Host 'Type APPLY to apply the listed database migrations'
if ($confirm -cne 'APPLY') { throw 'Deployment cancelled. No migration was applied.' }
supabase db push --remote
if ($LASTEXITCODE -ne 0) { throw 'Database migration deployment failed.' }

$origin = Read-Host 'Enter the exact allowed website origin (for local testing: http://localhost:4200)'
if ([string]::IsNullOrWhiteSpace($origin) -or $origin -notmatch '^https?://[^/]+$') {
  throw 'Origin must be an exact origin such as https://www.example.com, without a path.'
}
supabase secrets set "APP_ORIGIN=$origin"
if ($LASTEXITCODE -ne 0) { throw 'Could not set APP_ORIGIN secret.' }

supabase functions deploy admin-create-user
if ($LASTEXITCODE -ne 0) { throw 'Edge Function deployment failed.' }

Write-Host 'Supabase migration and Edge Function deployment completed.' -ForegroundColor Green
Write-Host 'Next: create the first owner account in Supabase Auth, promote its profile to admin using the SQL in README-SETUP.txt, then test all three workspaces.' -ForegroundColor Yellow
