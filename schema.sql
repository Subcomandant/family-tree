-- База семейного дерева. Гость видит только умерших и только непомеченные сведения о них,
-- вошедшие родные видят всё, редакторы правят, владелец ещё и раздаёт доступ.
create table public.people(
  id text primary key check (id ~ '^[a-z0-9]{1,24}$'),
  living boolean not null default true,
  data jsonb not null check (jsonb_typeof(data)='object' and length(data::text)<60000),
  photo text,
  updated_at timestamptz not null default now()
);
create table public.members(
  email text primary key check (email=lower(trim(email)) and email like '%_@_%'),
  role text not null default 'viewer' check (role in ('viewer','editor','owner')),
  person_id text references public.people(id) on delete set null
);
create table public.stories(id int primary key, title text not null, body text not null, people text[] not null default '{}');
create table public.history(
  id bigint generated always as identity primary key,
  person_id text not null, living boolean, data jsonb, photo text,
  op text not null, by_email text, at timestamptz not null default now()
);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

-- Роль вошедшего. Почта берётся из auth.users и должна быть подтверждена.
create function private.role() returns text language sql stable security definer set search_path='' as $$
  select m.role from auth.users u join public.members m on m.email=lower(u.email)
  where u.id=(select auth.uid()) and u.email_confirmed_at is not null $$;
create function private.photo_ok(p text) returns boolean language sql stable security definer set search_path='' as $$
  select private.role() is not null or exists(select 1 from public.people where photo=p and not living) $$;
revoke all on function private.role(), private.photo_ok(text) from public;
grant execute on function private.role(), private.photo_ok(text) to anon, authenticated;

create function private.keep_history() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.history(person_id,living,data,photo,op,by_email)
  values(old.id,old.living,old.data,old.photo,lower(tg_op),(select email from auth.users where id=auth.uid()));
  if tg_op='DELETE' then return old; end if;
  new.updated_at=clock_timestamp(); return new;
end $$;
create trigger people_history before update or delete on public.people for each row execute function private.keep_history();

-- Последнего владельца нельзя убрать или понизить.
create function private.keep_owner() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if old.role='owner' and (tg_op='DELETE' or new.role<>'owner') and not exists(select 1 from public.members where role='owner' and email<>old.email)
  then raise exception 'last owner'; end if;
  if tg_op='DELETE' then return old; end if; return new;
end $$;
create trigger members_owner before update or delete on public.members for each row execute function private.keep_owner();

-- Всё дерево одним запросом: каждому то, что ему положено.
create function public.tree() returns jsonb language sql stable security definer set search_path='' as $$
  with me as (select private.role() as role)
  select jsonb_build_object(
    'role',(select role from me),
    'me',(select m.person_id from auth.users u join public.members m on m.email=lower(u.email) where u.id=auth.uid() and (select role from me) is not null),
    'people',coalesce((select jsonb_agg(case when (select role from me) is not null
        then p.data||jsonb_build_object('id',p.id,'live',p.living,'photo',p.photo,'at',p.updated_at)
        else (p.data-'ask'-'facts'-'f'-'m'-'sp')||jsonb_build_object('id',p.id,'live',false,'photo',p.photo,
          'f',(select q.id from public.people q where q.id=p.data->>'f' and not q.living),
          'm',(select q.id from public.people q where q.id=p.data->>'m' and not q.living),
          'sp',coalesce((select jsonb_agg(q.id) from public.people q where p.data->'sp' ? q.id and not q.living),'[]'),
          'facts',coalesce((select jsonb_agg(x) from jsonb_array_elements(p.data->'facts') x where not coalesce((x->>'p')::boolean,false)),'[]'))
        end) from public.people p where (select role from me) is not null or not p.living),'[]'),
    'stories',coalesce((select jsonb_agg(to_jsonb(s) order by s.id) from public.stories s where (select role from me) is not null),'[]')) $$;
revoke all on function public.tree() from public;
grant execute on function public.tree() to anon, authenticated;

alter table public.people enable row level security;
alter table public.members enable row level security;
alter table public.stories enable row level security;
alter table public.history enable row level security;
revoke all on public.people, public.members, public.stories, public.history from anon, authenticated;
grant select,insert,update,delete on public.people, public.members to authenticated;
grant select on public.history, public.stories to authenticated;

create policy "родные читают" on public.people for select to authenticated using ((select private.role()) is not null);
create policy "редакторы добавляют" on public.people for insert to authenticated with check ((select private.role()) in ('editor','owner'));
create policy "редакторы меняют" on public.people for update to authenticated using ((select private.role()) in ('editor','owner')) with check ((select private.role()) in ('editor','owner'));
create policy "редакторы удаляют" on public.people for delete to authenticated using ((select private.role()) in ('editor','owner'));
create policy "владелец раздаёт доступ" on public.members for all to authenticated using ((select private.role())='owner') with check ((select private.role())='owner');
create policy "редакторы видят историю" on public.history for select to authenticated using ((select private.role()) in ('editor','owner'));
create policy "родные читают предания" on public.stories for select to authenticated using ((select private.role()) is not null);

-- Фотографии: закрытая папка, ссылки временные.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('photos','photos',false,3145728,'{image/jpeg}');
create policy "фото видят те, кому можно" on storage.objects for select to anon,authenticated using (bucket_id='photos' and private.photo_ok(name));
create policy "фото загружают редакторы" on storage.objects for insert to authenticated with check (bucket_id='photos' and (select private.role()) in ('editor','owner'));
