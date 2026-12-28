-- Independente da migration de capas e bilhetes. Mantém as políticas RLS.
begin;

alter table public.books
  add column if not exists work_kind text not null default 'book'
    check (work_kind in ('book','manga','comic','light_novel','other')),
  add column if not exists progress_unit text not null default 'page'
    check (progress_unit in ('page','chapter','volume'));

alter table public.reading_sessions
  add column if not exists progress_unit text not null default 'page'
    check (progress_unit in ('page','chapter','volume'));

-- A RPC existente bloqueia a obra antes de registrar o progresso.
-- As colunas numéricas continuam sendo posições na unidade selecionada.
create or replace function public.capture_reading_unit()
returns trigger language plpgsql security invoker set search_path = pg_catalog as $$
begin
  select b.progress_unit into strict new.progress_unit
    from public.books b
    where b.id = new.book_id and b.room_id = new.room_id and b.owner_id = new.user_id;
  return new;
end;
$$;
revoke all on function public.capture_reading_unit() from public, anon, authenticated;
drop trigger if exists capture_reading_unit on public.reading_sessions;
create trigger capture_reading_unit before insert on public.reading_sessions
for each row execute function public.capture_reading_unit();

notify pgrst, 'reload schema';
commit;
