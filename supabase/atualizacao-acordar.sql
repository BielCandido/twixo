-- Só para quem criou o banco antes desta versão. Função usada por api/acordar.mjs; só devolve a hora.
create or replace function public.acordar() returns timestamptz
  language sql volatile security invoker set search_path = '' as 'select pg_catalog.now()';
revoke all on function public.acordar() from public;
grant execute on function public.acordar() to anon;
notify pgrst, 'reload schema';
