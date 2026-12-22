create table public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  category text not null default 'outro' check (category in ('ingles', 'programacao', 'outro')),
  case_sensitive boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.decks (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  front text not null check (char_length(btrim(front)) between 1 and 1000),
  back text not null check (char_length(btrim(back)) between 1 and 500),
  accepted text not null default '' check (char_length(accepted) <= 2000),
  note text not null default '' check (char_length(note) <= 2000),
  reps integer not null default 0 check (reps >= 0),
  interval_days integer not null default 0 check (interval_days >= 0),
  ease real not null default 2.5,
  due timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index cards_user_due on public.cards (user_id, due);
create index cards_deck on public.cards (deck_id);

create table public.reviews (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  card_id uuid references public.cards (id) on delete set null,
  grade text not null check (grade in ('again', 'hard', 'good', 'easy')),
  reviewed_at timestamptz not null default now()
);
create index reviews_user_time on public.reviews (user_id, reviewed_at);

-- Cada pessoa só enxerga e altera os próprios dados.
alter table public.decks enable row level security;
alter table public.cards enable row level security;
alter table public.reviews enable row level security;

create policy decks_own on public.decks for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy cards_own on public.cards for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.decks d where d.id = deck_id and d.user_id = auth.uid())
  );

create policy reviews_own on public.reviews for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.decks, public.cards, public.reviews from anon;
grant select, insert, update, delete on public.decks, public.cards, public.reviews to authenticated;

-- Funções: "security invoker" mantém as regras acima valendo dentro delas.

create function public.deck_summaries()
returns table (id uuid, name text, category text, case_sensitive boolean, total integer, due integer, learned integer)
language sql stable security invoker set search_path = '' as $$
  select d.id, d.name, d.category, d.case_sensitive,
         count(c.id)::int,
         (count(c.id) filter (where c.due <= now()))::int,
         (count(c.id) filter (where c.reps >= 2))::int
  from public.decks d
  left join public.cards c on c.deck_id = d.id
  group by d.id
  order by d.created_at, d.name
$$;

-- Atualiza o agendamento do card e registra a revisão de uma vez só.
create function public.record_review(p_card uuid, p_grade text, p_reps integer, p_interval integer, p_ease real, p_due timestamptz)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  update public.cards set reps = p_reps, interval_days = p_interval, ease = p_ease, due = p_due where id = p_card;
  if not found then
    raise exception 'card não encontrado';
  end if;
  insert into public.reviews (card_id, grade) values (p_card, p_grade);
end
$$;

-- Importa cards em um baralho existente (p_deck) ou em um novo. Ou entra tudo, ou nada.
create function public.import_cards(p_deck uuid, p_name text, p_category text, p_case boolean, p_cards jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  target uuid := p_deck;
begin
  if jsonb_array_length(p_cards) > 500 then
    raise exception 'máximo de 500 cards por importação';
  end if;
  if target is null then
    insert into public.decks (name, category, case_sensitive)
    values (p_name, p_category, p_case) returning id into target;
  end if;
  insert into public.cards (deck_id, front, back, accepted, note, created_at)
  select target, item ->> 'front', item ->> 'back',
         coalesce(item ->> 'accepted', ''), coalesce(item ->> 'note', ''),
         now() + position * interval '1 microsecond'
  from jsonb_array_elements(p_cards) with ordinality as t (item, position);
  return target;
end
$$;

-- Revisões agrupadas por dia no fuso de quem está usando.
create function public.review_days(p_tz text)
returns table (day date, total integer, correct integer)
language sql stable security invoker set search_path = '' as $$
  select (reviewed_at at time zone p_tz)::date,
         count(*)::int,
         (count(*) filter (where grade <> 'again'))::int
  from public.reviews
  group by 1
  order by 1 desc
  limit 1000
$$;

revoke execute on function public.deck_summaries(), public.record_review(uuid, text, integer, integer, real, timestamptz),
  public.import_cards(uuid, text, text, boolean, jsonb), public.review_days(text) from public, anon;
grant execute on function public.deck_summaries(), public.record_review(uuid, text, integer, integer, real, timestamptz),
  public.import_cards(uuid, text, text, boolean, jsonb), public.review_days(text) to authenticated;
