-- Lernwelt: eine Zeile pro Kind und gespeichertem App-Schlüssel.
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und "Run" klicken.
-- Kann gefahrlos mehrfach ausgeführt werden, vorhandener Fortschritt bleibt erhalten.

create table if not exists public.progress (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  key        text        not null,
  value      text,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Obergrenzen, damit ein Konto die Datenbank nicht füllen kann (üblich sind wenige KB pro Heft).
alter table public.progress drop constraint if exists progress_groesse;
alter table public.progress add constraint progress_groesse
  check (length(key) <= 200 and (value is null or length(value) <= 1000000));

alter table public.progress enable row level security;

-- Ohne Anmeldung geht gar nichts, angemeldet nur Lesen, Anlegen und Ändern.
revoke all on public.progress from anon;
revoke all on public.progress from authenticated;
grant select, insert, update on public.progress to authenticated;

-- Jedes Kind sieht und ändert nur den eigenen Fortschritt.
drop policy if exists "eigenen Fortschritt lesen" on public.progress;
create policy "eigenen Fortschritt lesen" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "eigenen Fortschritt anlegen" on public.progress;
create policy "eigenen Fortschritt anlegen" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "eigenen Fortschritt ändern" on public.progress;
create policy "eigenen Fortschritt ändern" on public.progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
