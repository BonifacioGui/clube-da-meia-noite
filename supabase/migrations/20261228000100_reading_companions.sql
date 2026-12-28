begin;
alter table public.books add column if not exists cover_image text
  check (length(cover_image) <= 140000 and cover_image like 'data:image/jpeg;base64,%');

create table if not exists public.reading_signals (
  room_id uuid not null,
  user_id uuid not null default auth.uid(),
  message text not null default '' check (length(message) <= 180),
  reading_at timestamptz,
  primary key (room_id, user_id),
  foreign key (room_id,user_id) references public.room_members(room_id,user_id) on delete cascade
);
alter table public.reading_signals enable row level security;
revoke all on public.reading_signals from public, anon, authenticated;
grant select, insert, update on public.reading_signals to authenticated;
drop policy if exists signals_room on public.reading_signals;
create policy signals_room on public.reading_signals for select to authenticated
using (public.is_room_member(room_id) and exists (
  select 1 from public.room_members m where m.room_id=reading_signals.room_id
  and m.user_id=reading_signals.user_id and m.left_at is null
));
drop policy if exists signals_insert on public.reading_signals;
create policy signals_insert on public.reading_signals for insert to authenticated
with check (user_id=auth.uid() and public.is_room_member(room_id));
drop policy if exists signals_update on public.reading_signals;
create policy signals_update on public.reading_signals for update to authenticated
using (user_id=auth.uid() and public.is_room_member(room_id))
with check (user_id=auth.uid() and public.is_room_member(room_id));
commit;
