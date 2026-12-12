begin;
create table public.journals (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0),
  content jsonb not null check(jsonb_typeof(content)='object' and content->>'version'='1'),
  updated_at timestamptz not null default now()
);
alter table public.journals enable row level security;
revoke all on public.journals from anon, authenticated;
grant select on public.journals to authenticated;
create policy own_journal_read on public.journals for select to authenticated using (owner=(select auth.uid()));
create function public.commit_journal(expected_revision bigint, document jsonb) returns bigint
language plpgsql security definer set search_path='' as $$
declare uid uuid=auth.uid(); new_revision bigint;
begin
  if uid is null then raise insufficient_privilege; end if;
  if expected_revision is null or expected_revision<0 or document is null or octet_length(document::text)>12000000
    or coalesce(document->>'version','')<>'1' or jsonb_typeof(document#>'{training,week}') is distinct from 'array'
    or jsonb_array_length(document#>'{training,week}')<>7 or jsonb_typeof(document->'profile') is distinct from 'object'
    or jsonb_typeof(document->'wellness') is distinct from 'object' then raise exception 'Invalid journal'; end if;
  if expected_revision=0 then
    insert into public.journals(owner,revision,content) values(uid,1,document) on conflict do nothing returning revision into new_revision;
  else
    update public.journals set revision=revision+1, content=document,updated_at=now() where owner=uid and revision=expected_revision returning revision into new_revision;
  end if;
  if new_revision is null then raise exception 'Another device changed this journal' using errcode='PT409'; end if;
  return new_revision;
end $$;
create function public.delete_my_account() returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise insufficient_privilege; end if;
  delete from auth.users where id=auth.uid();
end $$;
revoke all on function public.commit_journal(bigint,jsonb), public.delete_my_account() from public,anon;
grant execute on function public.commit_journal(bigint,jsonb), public.delete_my_account() to authenticated;
commit;
