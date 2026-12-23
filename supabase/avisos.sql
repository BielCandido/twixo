-- Avisos de fatura no celular. Rode depois de esquema.sql e de publicar a função supabase/functions/avisar.
-- Troque o endereço do projeto abaixo se usar outro projeto no Supabase.
-- Aparelhos que recebem avisos de fatura. Quem envia é a função supabase/functions/avisar.
create table public.avisos (
  endereco text primary key check (length(endereco) <= 1000 and endereco ~ '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)/'),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null check (length(p256dh) between 80 and 100),
  auth text not null check (length(auth) between 16 and 40),
  criado timestamptz not null default now()
);
create index avisos_por_pessoa on public.avisos (user_id);
alter table public.avisos enable row level security;
create policy "cada um com seus avisos" on public.avisos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.avisos from anon;
grant select, insert, update, delete on public.avisos to authenticated;

-- Segredos dos avisos, criados aqui mesmo. Sem regra de acesso: só a função e o banco leem.
create table public.avisos_segredos (id text primary key, valor text not null);
alter table public.avisos_segredos enable row level security;
revoke all on public.avisos_segredos from anon, authenticated;
insert into public.avisos_segredos values ('rotina', gen_random_uuid()::text || gen_random_uuid()::text);

grant select, delete on public.avisos to service_role;
grant select, insert on public.avisos_segredos to service_role;
grant select on public.cartoes, public.compras to service_role;

-- Todo dia às 9h de Brasília (12h UTC), o banco chama a função.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('avisos-de-fatura', '0 12 * * *', $$
  select net.http_post(
    url := 'https://xoggckepjvtakuzmnmsj.supabase.co/functions/v1/avisar',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-segredo', (select valor from public.avisos_segredos where id = 'rotina')),
    body := '{"acao":"rotina"}'::jsonb,
    timeout_milliseconds := 60000)
$$);
notify pgrst, 'reload schema';
