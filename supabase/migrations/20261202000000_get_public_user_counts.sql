create or replace function public.get_public_user_counts()
returns table (donors bigint, associations bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(*) filter (where p.role = 'donor') as donors,
    count(*) filter (where p.role = 'association') as associations
  from public.profiles as p;
$$;

revoke all on function public.get_public_user_counts() from public;
grant execute on function public.get_public_user_counts() to anon, authenticated;
