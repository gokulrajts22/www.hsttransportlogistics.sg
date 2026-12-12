-- HST administrator authorization repair. Run in Supabase SQL Editor.
-- This does NOT create a user, change a password, or grant access to an unknown account.
-- First confirm that the intended owner account exists in Supabase Authentication -> Users.

begin;

update public.profiles as p
set role = 'admin',
    active = true
from auth.users as u
where p.id = u.id
  and lower(u.email) = lower('gokulrajts22@gmail.com')
  and lower(p.email) = lower('gokulrajts22@gmail.com');

-- Verify the result. Expected: exactly one row with role=admin and active=true.
select u.id, u.email as auth_email, p.email as profile_email, p.role, p.active
from auth.users as u
left join public.profiles as p on p.id = u.id
where lower(u.email) = lower('gokulrajts22@gmail.com');

commit;

-- If the SELECT returns no rows, create the owner account first under
-- Supabase Dashboard -> Authentication -> Users, then run this script again.
-- If it returns a row but role/active are still wrong, check that this script
-- was run against the same Supabase project URL used by the website.
