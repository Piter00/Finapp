-- Retours du premier test mobile de Pierre (16 novembre 2026) :
-- photo de profil, suppression complète d'un lieu, objectifs (plusieurs, ordonnés) et échéances.
-- Toutes les nouvelles tables ont la RLS : chacun ne voit et ne modifie que ses lignes.

-- ---------------------------------------------------------------------------
-- 1. Photo de profil (chemin dans le bucket privé `images`, dossier de l'utilisateur)
-- ---------------------------------------------------------------------------
alter table public.profiles add column avatar_path text check (length(avatar_path) <= 200);

-- ---------------------------------------------------------------------------
-- 2. Objectifs : plusieurs à la fois, ordonnés par priorité (position 0 = objectif principal)
-- ---------------------------------------------------------------------------
create table public.objectives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('debts', 'project', 'safety', 'business', 'clarity', 'other')),
  name text not null check (length(trim(name)) between 1 and 80),
  room_id uuid,
  target_amount bigint check (target_amount > 0),
  target_date date,
  position integer not null default 0,
  achieved_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (room_id, user_id) references public.rooms(id, user_id) on delete set null (room_id)
);
create index objectives_user_idx on public.objectives(user_id, position);

-- ---------------------------------------------------------------------------
-- 3. Échéances : abonnements, factures, entrées attendues, ponctuelles ou récurrentes
-- ---------------------------------------------------------------------------
create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  direction text not null check (direction in ('out', 'in')),
  name text not null check (length(trim(name)) between 1 and 80),
  amount bigint not null check (amount > 0),
  amount_estimated boolean not null default false,
  category text check (length(category) <= 60),
  room_id uuid,
  place_id uuid,
  frequency text not null check (frequency in ('once', 'daily', 'weekly', 'monthly', 'yearly')),
  -- Jour de référence de la récurrence (ex. le 31 pour « chaque fin de mois »), pour ne pas dériver.
  anchor_day smallint check (anchor_day between 1 and 31),
  next_due date not null,
  ends_on date,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (room_id, user_id) references public.rooms(id, user_id) on delete set null (room_id),
  foreign key (place_id, user_id) references public.places(id, user_id) on delete set null (place_id)
);
create index schedules_user_due_idx on public.schedules(user_id, next_due);

do $$
declare
  t text;
begin
  foreach t in array array['objectives', 'schedules']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %1$s_select on public.%1$I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy %1$s_insert on public.%1$I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy %1$s_update on public.%1$I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy %1$s_delete on public.%1$I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Suppression complète d'un lieu, en une transaction :
--    ses opérations (y compris les transferts avec un autre lieu), ses soldes de référence,
--    ses règles de frais, puis le lieu. L'archivage, lui, se fait par `archived_at`.
-- ---------------------------------------------------------------------------
create or replace function public.delete_place(p_place uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'Connexion requise' using errcode = '42501';
  end if;
  delete from public.movements m
  where m.user_id = v_user
    and exists (select 1 from public.entries e where e.movement_id = m.id and e.user_id = v_user and e.place_id = p_place);
  delete from public.places where id = p_place and user_id = v_user;
  if not found then
    raise exception 'Lieu introuvable' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.delete_place(uuid) from public, anon;
grant execute on function public.delete_place(uuid) to authenticated;
