-- FinApp, lot 1 (fondations) : floors, rooms, lieux, soldes de référence, règles de frais,
-- personnes, mouvements et écritures, images, puis reprise des données V1.
-- Spécification : docs/LOT1_FONDATIONS.md. Montants en francs CFA entiers (bigint).
-- Les tables V1 sont gardées en lecture seule jusqu'à ce que Pierre ait vérifié ses chiffres.

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table public.floors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  color text not null default '#C9683F' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  image_path text check (length(image_path) <= 200),
  position integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'activity' check (kind in ('personal', 'activity')),
  name text not null check (length(trim(name)) between 1 and 60),
  floor_id uuid,
  color text not null default '#0E7C66' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  image_path text check (length(image_path) <= 200),
  position integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (floor_id, user_id) references public.floors(id, user_id) on delete set null (floor_id)
);
-- Une seule room Perso par utilisateur.
create unique index rooms_one_personal_idx on public.rooms(user_id) where kind = 'personal';

create table public.places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'other' check (kind in ('mobile_money', 'bank', 'cash', 'card', 'safe', 'other')),
  name text not null check (length(trim(name)) between 1 and 60),
  color text not null default '#7B8C88' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  image_path text check (length(image_path) <= 200),
  position integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

-- Soldes de référence d'un lieu, historique complet. Le solde d'un lieu part du dernier contrôle connu.
create table public.balance_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id uuid not null,
  status text not null check (status in ('verified', 'estimated', 'unknown')),
  amount bigint,
  -- Ce que l'app attendait au moment du contrôle (historique des écarts) ; nul si inconnu.
  computed_amount bigint,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check ((status = 'unknown') = (amount is null)),
  foreign key (place_id, user_id) references public.places(id, user_id) on delete cascade
);

-- Règle de frais retenue par l'utilisateur, pour un lieu ou un trajet précis (lieu → lieu).
create table public.place_fee_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id uuid not null,
  to_place_id uuid,
  operation text not null default 'send' check (operation in ('send', 'withdraw', 'pay')),
  mode text not null check (mode in ('percent', 'fixed', 'brackets')),
  value numeric(12, 3) not null default 0 check (value >= 0),
  brackets jsonb,
  min_fee bigint check (min_fee >= 0),
  max_fee bigint check (max_fee >= 0),
  confirmed boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (mode <> 'percent' or value <= 100),
  check (mode <> 'brackets' or jsonb_typeof(brackets) = 'array'),
  unique nulls not distinct (user_id, place_id, to_place_id, operation),
  foreign key (place_id, user_id) references public.places(id, user_id) on delete cascade,
  foreign key (to_place_id, user_id) references public.places(id, user_id) on delete cascade
);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  first_name text not null check (length(trim(first_name)) between 1 and 60),
  nickname text check (length(nickname) <= 60),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

-- Ce que l'utilisateur a noté : une ligne par saisie. L'argent qui bouge est dans `entries`.
create table public.movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (
    kind in ('expense', 'income', 'place_transfer', 'room_payment', 'room_loan', 'room_repayment', 'opening')
  ),
  occurred_at timestamptz not null default now(),
  category text check (length(category) <= 60),
  motive text check (motive in ('besoin', 'plaisir', 'habitude', 'impulsion', 'pression sociale', 'urgence')),
  person_id uuid,
  note text not null default '' check (length(note) <= 500),
  source text not null default 'form' check (source in ('quick', 'form', 'gap', 'setup', 'v1_import')),
  -- « Je verrai plus tard » quand la room et l'argent utilisé diffèrent.
  clarify_answer text check (clarify_answer in ('later')),
  -- Dépense ou entrée non identifiée, issue d'un écart de vérification.
  unidentified boolean not null default false,
  -- Montant estimé (sortie retrouvée sans être sûr du montant).
  amount_estimated boolean not null default false,
  -- Réponse à « Il y a eu des frais ? » pour un transfert entre lieux.
  fees_answer text check (fees_answer in ('yes', 'no', 'unknown')),
  -- Room bénéficiaire quand elle diffère de la room dont l'argent est parti (réponse en attente).
  for_room_id uuid,
  -- Mouvements créés ensemble (transfert et ses frais, prêt et dépense…).
  group_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (person_id, user_id) references public.people(id, user_id) on delete set null (person_id),
  foreign key (for_room_id, user_id) references public.rooms(id, user_id) on delete set null (for_room_id)
);

-- Écritures : montant signé, par lieu et par room (chacun facultatif tant que l'opération est à compléter).
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  movement_id uuid not null,
  place_id uuid,
  room_id uuid,
  amount bigint not null check (amount <> 0),
  created_at timestamptz not null default now(),
  foreign key (movement_id, user_id) references public.movements(id, user_id) on delete cascade,
  foreign key (place_id, user_id) references public.places(id, user_id),
  foreign key (room_id, user_id) references public.rooms(id, user_id)
);

create index floors_user_idx on public.floors(user_id);
create index rooms_user_idx on public.rooms(user_id);
create index rooms_floor_idx on public.rooms(floor_id);
create index places_user_idx on public.places(user_id);
create index balance_checks_place_idx on public.balance_checks(user_id, place_id, checked_at desc);
create index fee_rules_place_idx on public.place_fee_rules(place_id);
create index fee_rules_to_place_idx on public.place_fee_rules(to_place_id);
create index people_user_idx on public.people(user_id);
create index movements_user_date_idx on public.movements(user_id, occurred_at desc);
create index movements_group_idx on public.movements(user_id, group_id);
create index movements_person_idx on public.movements(person_id);
create index movements_for_room_idx on public.movements(for_room_id);
create index entries_movement_idx on public.entries(user_id, movement_id);
create index entries_place_idx on public.entries(place_id);
create index entries_room_idx on public.entries(room_id);

-- ---------------------------------------------------------------------------
-- 2. Sécurité : RLS sur toutes les nouvelles tables, chacun ne voit que ses lignes
-- ---------------------------------------------------------------------------

alter table public.floors enable row level security;
alter table public.rooms enable row level security;
alter table public.places enable row level security;
alter table public.balance_checks enable row level security;
alter table public.place_fee_rules enable row level security;
alter table public.people enable row level security;
alter table public.movements enable row level security;
alter table public.entries enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['floors', 'rooms', 'places', 'balance_checks', 'place_fee_rules', 'people', 'movements', 'entries']
  loop
    execute format('create policy %1$s_select on public.%1$I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy %1$s_insert on public.%1$I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy %1$s_update on public.%1$I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy %1$s_delete on public.%1$I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end
$$;

-- Les tables V1 passent en lecture seule (reprises ci-dessous) ; profiles reste modifiable.
revoke insert, update, delete on public.accounts, public.transactions, public.budgets, public.goals,
  public.goal_contributions from authenticated;

-- ---------------------------------------------------------------------------
-- 3. Enregistrement atomique de mouvements et de leurs écritures
-- ---------------------------------------------------------------------------
-- p_items : tableau de mouvements { id, kind, occurred_at, …, entries: [{ place_id, room_id, amount }] }.
-- Chaque mouvement est créé ou remplacé (ses écritures sont réécrites). p_delete : mouvements à supprimer.
-- Tout réussit ou rien n'est écrit. La fonction s'exécute avec les droits de l'appelant : la RLS s'applique.
create function public.save_movements(p_items jsonb default '[]'::jsonb, p_delete uuid[] default '{}'::uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_item jsonb;
  v_entry jsonb;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Connexion requise' using errcode = '42501';
  end if;
  if jsonb_typeof(coalesce(p_items, '[]'::jsonb)) <> 'array' then
    raise exception 'p_items doit être un tableau' using errcode = '22023';
  end if;

  if coalesce(cardinality(p_delete), 0) > 0 then
    delete from public.movements where user_id = v_user and id = any (p_delete);
  end if;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_id := coalesce((v_item ->> 'id')::uuid, gen_random_uuid());
    insert into public.movements as m (
      id, user_id, kind, occurred_at, category, motive, person_id, note, source, clarify_answer,
      unidentified, amount_estimated, fees_answer, for_room_id, group_id
    ) values (
      v_id,
      v_user,
      v_item ->> 'kind',
      coalesce((v_item ->> 'occurred_at')::timestamptz, now()),
      nullif(v_item ->> 'category', ''),
      nullif(v_item ->> 'motive', ''),
      (v_item ->> 'person_id')::uuid,
      coalesce(v_item ->> 'note', ''),
      coalesce(v_item ->> 'source', 'form'),
      nullif(v_item ->> 'clarify_answer', ''),
      coalesce((v_item ->> 'unidentified')::boolean, false),
      coalesce((v_item ->> 'amount_estimated')::boolean, false),
      nullif(v_item ->> 'fees_answer', ''),
      (v_item ->> 'for_room_id')::uuid,
      (v_item ->> 'group_id')::uuid
    )
    on conflict (id) do update set
      kind = excluded.kind,
      occurred_at = excluded.occurred_at,
      category = excluded.category,
      motive = excluded.motive,
      person_id = excluded.person_id,
      note = excluded.note,
      clarify_answer = excluded.clarify_answer,
      unidentified = excluded.unidentified,
      amount_estimated = excluded.amount_estimated,
      fees_answer = excluded.fees_answer,
      for_room_id = excluded.for_room_id,
      group_id = excluded.group_id,
      updated_at = now()
    where m.user_id = v_user;

    if not found then
      raise exception 'Mouvement introuvable' using errcode = '42501';
    end if;

    delete from public.entries where user_id = v_user and movement_id = v_id;

    if jsonb_array_length(coalesce(v_item -> 'entries', '[]'::jsonb)) = 0 then
      raise exception 'Un mouvement a au moins une écriture' using errcode = '22023';
    end if;

    for v_entry in select value from jsonb_array_elements(v_item -> 'entries')
    loop
      insert into public.entries (user_id, movement_id, place_id, room_id, amount)
      values (
        v_user,
        v_id,
        (v_entry ->> 'place_id')::uuid,
        (v_entry ->> 'room_id')::uuid,
        (v_entry ->> 'amount')::bigint
      );
    end loop;
  end loop;
end;
$$;

revoke all on function public.save_movements(jsonb, uuid[]) from public, anon;
grant execute on function public.save_movements(jsonb, uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Images des rooms, floors et lieux : bucket privé, un dossier par utilisateur
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', false, 204800, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy images_select on storage.objects for select to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy images_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy images_update on storage.objects for update to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy images_delete on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- 5. Reprise des données V1
-- ---------------------------------------------------------------------------
-- Pour chaque utilisateur V1 : room Perso ; chaque compte devient un lieu (même identifiant) avec un
-- solde de référence « estimé » égal au solde d'ouverture ; ce solde de départ appartient à Perso ;
-- chaque transaction devient un mouvement (même identifiant) et une écriture sur le lieu et Perso.
-- Le contrôle est daté juste avant la première opération du compte, pour que le solde du lieu soit
-- exactement celui de la V1 (solde d'ouverture + revenus − dépenses).

insert into public.rooms (user_id, kind, name, color, position)
select u.user_id, 'personal', 'Perso', '#0E7C66', 0
from (select user_id from public.profiles where onboarding_complete union select user_id from public.accounts) u
where not exists (select 1 from public.rooms r where r.user_id = u.user_id and r.kind = 'personal');

insert into public.places (id, user_id, kind, name, color, position, created_at)
select
  a.id,
  a.user_id,
  case a.kind when 'cash' then 'cash' else 'bank' end,
  left(trim(a.name), 60),
  case a.kind when 'cash' then '#5C6B3A' when 'savings' then '#1F4F8A' else '#2D3A4A' end,
  (row_number() over (partition by a.user_id order by a.created_at))::integer - 1,
  a.created_at
from public.accounts a;

create temporary table v1_start on commit drop as
select
  a.id as place_id,
  a.user_id,
  round(a.opening_balance)::bigint as opening,
  least(
    a.created_at,
    coalesce((select min(t.occurred_on) from public.transactions t where t.account_id = a.id)::timestamp at time zone 'UTC', a.created_at)
  ) - interval '2 seconds' as t0
from public.accounts a;

insert into public.balance_checks (user_id, place_id, status, amount, checked_at)
select s.user_id, s.place_id, 'estimated', s.opening, s.t0 + interval '1 second'
from v1_start s;

insert into public.movements (id, user_id, kind, occurred_at, note, source)
select s.place_id, s.user_id, 'opening', s.t0, 'Solde de départ repris de la V1', 'v1_import'
from v1_start s
where s.opening <> 0;

insert into public.entries (user_id, movement_id, place_id, room_id, amount)
select s.user_id, s.place_id, s.place_id, r.id, s.opening
from v1_start s
join public.rooms r on r.user_id = s.user_id and r.kind = 'personal'
where s.opening <> 0;

insert into public.movements (id, user_id, kind, occurred_at, category, motive, note, source, created_at)
select
  t.id,
  t.user_id,
  t.kind,
  (t.occurred_on + time '12:00') at time zone 'UTC',
  left(t.category, 60),
  t.behavior,
  left(t.description, 500),
  'v1_import',
  t.created_at
from public.transactions t
where round(t.amount) <> 0;

insert into public.entries (user_id, movement_id, place_id, room_id, amount)
select
  t.user_id,
  t.id,
  t.account_id,
  r.id,
  (case t.kind when 'income' then 1 else -1 end) * round(t.amount)::bigint
from public.transactions t
join public.rooms r on r.user_id = t.user_id and r.kind = 'personal'
where round(t.amount) <> 0;
