begin;
create table public.push_devices (
  token text primary key check(token ~ '^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]{8,180}\]$'),
  owner uuid not null references auth.users(id) on delete cascade,
  timezone text not null, updated_at timestamptz not null default now()
);
create index push_device_owner on public.push_devices(owner);
create table public.push_test_limits (
  owner uuid primary key references auth.users(id) on delete cascade, last_attempt timestamptz not null
);
alter table public.push_devices enable row level security;
alter table public.push_test_limits enable row level security;
revoke all on public.push_devices,public.push_test_limits from public,anon,authenticated;

create function public.register_push_device(device_token text, device_timezone text)
returns void language plpgsql security definer set search_path='' as $$
declare u uuid=auth.uid();
begin
 if u is null then raise insufficient_privilege; end if;
 if not exists(select 1 from pg_catalog.pg_timezone_names where name=device_timezone) then raise exception 'Invalid timezone'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,0));
 if not exists(select 1 from public.push_devices where owner=u and token=device_token)
 and (select count(*) from public.push_devices where owner=u)>=12 then raise exception 'Device limit reached'; end if;
 insert into public.push_devices as d(token,owner,timezone) values(device_token,u,device_timezone)
 on conflict(token) do update set timezone=excluded.timezone,updated_at=now() where d.owner=u;
 if not found then raise exception 'Unregister this device from its previous account first'; end if;
end $$;
create function public.unregister_push_device(device_token text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 delete from public.push_devices where token=device_token and owner=auth.uid();
end $$;
-- A caller can claim only a previously registered token belonging to their account.
create function public.claim_test_push(device_token text)
returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid=auth.uid();
begin
 if u is null then raise insufficient_privilege; end if;
 if not exists(select 1 from public.push_devices where owner=u and token=device_token) then return false; end if;
 insert into public.push_test_limits as p(owner,last_attempt) values(u,now())
 on conflict(owner) do update set last_attempt=now() where p.last_attempt<=now()-interval '1 minute';
 return found;
end $$;
revoke all on function public.register_push_device(text,text),public.unregister_push_device(text),public.claim_test_push(text) from public,anon;
grant execute on function public.register_push_device(text,text),public.unregister_push_device(text),public.claim_test_push(text) to authenticated;
commit;
