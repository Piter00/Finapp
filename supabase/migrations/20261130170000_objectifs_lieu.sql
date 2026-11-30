-- Objectifs qui mesurent vraiment (2026-11-30).
-- Un objectif d'épargne (projet, sécurité, autre) peut suivre le solde d'un lieu (compte épargne, tontine…)
-- ou le libre d'une room dédiée. Un objectif « Développer mon activité » suit la room de l'activité.
-- Avant, chaque objectif était lié d'office à la room Perso : sa progression prenait tout l'argent libre,
-- et deux objectifs comptaient le même argent. Ce lien automatique est retiré (personne ne l'avait choisi).

alter table public.objectives add column place_id uuid;
alter table public.objectives add constraint objectives_place_fk
  foreign key (place_id, user_id) references public.places(id, user_id) on delete set null (place_id);
create index objectives_place_idx on public.objectives(place_id);

-- Un objectif suit un lieu ou une room, pas les deux.
alter table public.objectives add constraint objectives_one_link check (place_id is null or room_id is null);

-- Liens automatiques vers Perso : retirés (sauf « Sortir de mes dettes », qui ne s'en sert pas pour mesurer).
update public.objectives o
set room_id = null
from public.rooms r
where r.id = o.room_id and r.user_id = o.user_id and r.kind = 'personal' and o.kind <> 'debts';
