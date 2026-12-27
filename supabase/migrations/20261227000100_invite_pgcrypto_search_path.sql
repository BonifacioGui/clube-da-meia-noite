-- Corrige a resolução das funções do pgcrypto nas RPCs de convite.
-- Preserva as definições, permissões, SECURITY DEFINER, RLS e dados existentes.
begin;

do $$
declare
  crypto_schema text;
begin
  select n.nspname into strict crypto_schema
  from pg_catalog.pg_extension e
  join pg_catalog.pg_namespace n on n.oid = e.extnamespace
  where e.extname = 'pgcrypto';

  -- As duas RPCs referenciam tabelas e funções da aplicação com schema
  -- explícito. Limita o search_path ao catálogo, à extensão e ao schema
  -- temporário por último; funciona também quando pgcrypto está em public.
  execute pg_catalog.format(
    'alter function public.create_room_invite(uuid) set search_path = pg_catalog, %I, pg_temp',
    crypto_schema
  );
  execute pg_catalog.format(
    'alter function public.join_room_by_invite(text) set search_path = pg_catalog, %I, pg_temp',
    crypto_schema
  );
end $$;

commit;
