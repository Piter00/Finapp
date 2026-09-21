create extension if not exists pgcrypto;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  currency text not null default 'XOF' check (currency = 'XOF'),
  monthly_income numeric(14,2) not null default 0 check (monthly_income >= 0),
  initial_savings numeric(14,2) not null default 0 check (initial_savings >= 0),
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  kind text not null default 'cash' check (kind in ('cash','checking','savings')),
  opening_balance numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid not null,
  kind text not null check (kind in ('income','expense')),
  amount numeric(14,2) not null check (amount > 0),
  category text not null,
  description text not null default '',
  behavior text check (behavior in ('besoin','plaisir','habitude','impulsion','pression sociale','urgence')),
  occurred_on date not null default current_date,
  created_at timestamptz not null default now(),
  foreign key (account_id, user_id) references public.accounts(id, user_id) on delete cascade
);
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  month date not null,
  amount numeric(14,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, category, month),
  check (month = date_trunc('month', month)::date)
);
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  target_amount numeric(14,2) not null check (target_amount > 0),
  target_date date,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create table public.goal_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null,
  amount numeric(14,2) not null check (amount > 0),
  contributed_on date not null default current_date,
  created_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals(id, user_id) on delete cascade
);

create index transactions_user_date_idx on public.transactions(user_id, occurred_on desc);
create index budgets_user_month_idx on public.budgets(user_id, month);
create index goals_user_idx on public.goals(user_id);
create index contributions_user_goal_idx on public.goal_contributions(user_id, goal_id);

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.goals enable row level security;
alter table public.goal_contributions enable row level security;

create policy profiles_select on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy profiles_insert on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy profiles_update on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy profiles_delete on public.profiles for delete to authenticated using ((select auth.uid()) = user_id);

create policy accounts_select on public.accounts for select to authenticated using ((select auth.uid()) = user_id);
create policy accounts_insert on public.accounts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy accounts_update on public.accounts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy accounts_delete on public.accounts for delete to authenticated using ((select auth.uid()) = user_id);

create policy transactions_select on public.transactions for select to authenticated using ((select auth.uid()) = user_id);
create policy transactions_insert on public.transactions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy transactions_update on public.transactions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy transactions_delete on public.transactions for delete to authenticated using ((select auth.uid()) = user_id);

create policy budgets_select on public.budgets for select to authenticated using ((select auth.uid()) = user_id);
create policy budgets_insert on public.budgets for insert to authenticated with check ((select auth.uid()) = user_id);
create policy budgets_update on public.budgets for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy budgets_delete on public.budgets for delete to authenticated using ((select auth.uid()) = user_id);

create policy goals_select on public.goals for select to authenticated using ((select auth.uid()) = user_id);
create policy goals_insert on public.goals for insert to authenticated with check ((select auth.uid()) = user_id);
create policy goals_update on public.goals for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy goals_delete on public.goals for delete to authenticated using ((select auth.uid()) = user_id);

create policy contributions_select on public.goal_contributions for select to authenticated using ((select auth.uid()) = user_id);
create policy contributions_insert on public.goal_contributions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy contributions_update on public.goal_contributions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy contributions_delete on public.goal_contributions for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.profiles, public.accounts, public.transactions, public.budgets, public.goals, public.goal_contributions to authenticated;
