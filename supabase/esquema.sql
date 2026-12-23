-- Rode este arquivo uma vez no painel do Supabase: SQL Editor > New query > Run.
-- Valores em centavos. Cada linha pertence a um usuário e só ele a enxerga.
create table public.cartoes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  nome text not null check (length(nome) between 1 and 30),
  tema text not null,
  final text not null default '' check (final ~ '^[0-9]{0,4}$'),
  limite bigint not null check (limite > 0),
  fechamento smallint not null check (fechamento between 1 and 31),
  vencimento smallint not null check (vencimento between 1 and 31),
  pagas jsonb not null default '{}',
  criada bigint not null default 0,
  primary key (user_id, id)
);

create table public.compras (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  cartao text not null,
  nome text not null check (length(nome) between 1 and 60),
  valor bigint not null check (valor > 0),
  categoria text not null,
  data date not null,
  parcelas smallint not null default 1 check (parcelas between 1 and 24),
  mensal boolean not null default false,
  fim date,
  criada bigint not null default 0,
  primary key (user_id, id),
  foreign key (user_id, cartao) references public.cartoes (user_id, id) on delete cascade
);
create table public.contas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  nome text not null check (length(nome) between 1 and 30),
  tema text not null,
  saldo bigint not null default 0, -- saldo inicial; o atual soma os movimentos
  meta bigint check (meta > 0), -- preenchida só nos cofrinhos
  criada bigint not null default 0,
  primary key (user_id, id)
);

create table public.movimentos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  conta text not null,
  tipo text not null check (tipo in ('entrada', 'saida', 'transferencia')),
  nome text not null check (length(nome) between 1 and 60),
  valor bigint not null check (valor > 0),
  categoria text not null,
  data date not null,
  destino text,
  fatura text,
  mensal boolean not null default false,
  fim date,
  criada bigint not null default 0,
  primary key (user_id, id),
  foreign key (user_id, conta) references public.contas (user_id, id) on delete cascade
);
create index movimentos_por_conta on public.movimentos (user_id, conta);

-- Preferências em número, como a meta de gastos do mês (id 'meta')
-- e os limites por categoria (id 'limite-combustivel').
create table public.ajustes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  valor bigint not null,
  primary key (user_id, id)
);

create index compras_por_cartao on public.compras (user_id, cartao);

alter table public.cartoes enable row level security;
alter table public.compras enable row level security;
alter table public.contas enable row level security;
alter table public.movimentos enable row level security;
alter table public.ajustes enable row level security;

create policy "cada um com seus cartoes" on public.cartoes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cada um com suas compras" on public.compras for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cada um com suas contas" on public.contas for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cada um com seus movimentos" on public.movimentos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cada um com seus ajustes" on public.ajustes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.cartoes, public.compras, public.contas, public.movimentos, public.ajustes from anon;
grant select, insert, update, delete on public.cartoes, public.compras, public.contas, public.movimentos, public.ajustes to authenticated;

-- Usada por api/acordar.mjs para o projeto grátis não pausar. Só devolve a hora.
create or replace function public.acordar() returns timestamptz
  language sql volatile security invoker set search_path = '' as 'select pg_catalog.now()';
revoke all on function public.acordar() from public;
grant execute on function public.acordar() to anon;
