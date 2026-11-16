-- Dettes et créances (docs/MODELE_PRODUIT.md, « Dettes et créances ») :
-- ce que je dois (owe) et ce qu'on me doit (owed), rangés par priorité, avec leurs remboursements.
-- Une dette déclarée ne touche pas les lieux ; seul l'argent qui bouge (remboursement, prêt reçu)
-- est un mouvement de genre `debt`, lié à la dette par `movements.debt_id`.

-- ---------------------------------------------------------------------------
-- 1. Table des dettes
-- ---------------------------------------------------------------------------
create table public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  direction text not null check (direction in ('owe', 'owed')),
  -- Personne ou organisme (texte libre : « Moussa », « Banque Atlantique »…).
  name text not null check (length(trim(name)) between 1 and 80),
  -- Objet de la dette (« moto », « avance sur loyer »…).
  reason text not null default '' check (length(reason) <= 120),
  -- Montant total de départ ; le reste est calculé à partir des remboursements liés.
  amount bigint not null check (amount > 0),
  amount_estimated boolean not null default false,
  room_id uuid,
  due_date date,
  position integer not null default 0,
  note text not null default '' check (length(note) <= 500),
  settled_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (room_id, user_id) references public.rooms(id, user_id) on delete set null (room_id)
);
create index debts_user_idx on public.debts(user_id, direction, position);

alter table public.debts enable row level security;
create policy debts_select on public.debts for select to authenticated using ((select auth.uid()) = user_id);
create policy debts_insert on public.debts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy debts_update on public.debts for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy debts_delete on public.debts for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.debts from anon;
grant select, insert, update, delete on public.debts to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Mouvements liés à une dette (genre `debt`) et échéances de remboursement
-- ---------------------------------------------------------------------------
alter table public.movements drop constraint movements_kind_check;
alter table public.movements add constraint movements_kind_check check (
  kind in ('expense', 'income', 'place_transfer', 'room_payment', 'room_loan', 'room_repayment', 'opening', 'debt')
);
alter table public.movements add column debt_id uuid;
alter table public.movements add constraint movements_debt_fk
  foreign key (debt_id, user_id) references public.debts(id, user_id) on delete set null (debt_id);
create index movements_debt_idx on public.movements(debt_id);

alter table public.schedules add column debt_id uuid;
alter table public.schedules add constraint schedules_debt_fk
  foreign key (debt_id, user_id) references public.debts(id, user_id) on delete set null (debt_id);
create index schedules_debt_idx on public.schedules(debt_id);

-- ---------------------------------------------------------------------------
-- 3. save_movements accepte le lien vers une dette (`debt_id`)
-- ---------------------------------------------------------------------------
create or replace function public.save_movements(p_items jsonb default '[]'::jsonb, p_delete uuid[] default '{}'::uuid[])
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
      unidentified, amount_estimated, fees_answer, for_room_id, group_id, debt_id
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
      (v_item ->> 'group_id')::uuid,
      (v_item ->> 'debt_id')::uuid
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
      debt_id = excluded.debt_id,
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
