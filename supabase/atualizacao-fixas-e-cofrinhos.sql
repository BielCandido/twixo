-- Só para quem criou o banco antes desta versão. Acrescenta colunas; não altera nem apaga dados.
alter table public.movimentos
  add column if not exists mensal boolean not null default false,
  add column if not exists fim date;
alter table public.contas
  add column if not exists meta bigint check (meta > 0);
notify pgrst, 'reload schema';
