-- cópia de segurança diária, porque o plano grátis do Supabase não faz nenhuma.
-- Só o servidor lê. Some junto com a conta, em cascata.
create table interno.copias (
  dono uuid not null references auth.users (id) on delete cascade,
  dia date not null default current_date,
  feita timestamptz not null default now(),
  itens jsonb not null,
  primary key (dono, dia)
);
comment on table interno.copias is 'uma por pessoa por dia em que algo mudou; ficam 7 dias e a mais nova nunca é apagada';
alter table interno.copias enable row level security;
revoke all on interno.copias from public, anon, authenticated;

create or replace function interno.copia_dia() returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  insert into interno.copias as c (dono, itens)
  select i.dono, coalesce(jsonb_object_agg(i.id, i.dados) filter (where i.dados is not null), '{}'::jsonb)
    from public.itens i
   group by i.dono
  having max(i.mudou) > coalesce((select max(k.feita) from interno.copias k where k.dono = i.dono), '-infinity'::timestamptz)
  on conflict (dono, dia) do update set itens = excluded.itens, feita = excluded.feita;
  get diagnostics n = row_count;
  delete from interno.copias c where c.dia < current_date - 7
     and exists (select 1 from interno.copias k where k.dono = c.dono and k.dia > c.dia);
  return n;
end $$;

-- traz de volta o que a pessoa tinha naquele dia. Não apaga o que ela criou depois.
-- A versão nova faz o celular receber os dados na próxima vez que abrir o app.
create or replace function interno.restaura(p_email text, p_dia date) returns integer language plpgsql security definer set search_path = '' as $$
declare u uuid; c jsonb; r bigint := floor(extract(epoch from clock_timestamp()) * 1000); n integer;
begin
  select l.usuario into u from interno.liberados l where l.email = lower(trim(p_email));
  select k.itens into c from interno.copias k where k.dono = u and k.dia = p_dia;
  if c is null then raise exception 'nao ha copia desse dia'; end if;
  insert into public.itens as i (dono, id, rev, dados)
  select u, e.key, r, e.value || jsonb_build_object('rev', r) from jsonb_each(c) e
  on conflict (dono, id) do update set rev = greatest(excluded.rev, i.rev + 1), dados = excluded.dados || jsonb_build_object('rev', greatest(excluded.rev, i.rev + 1));
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function interno.copia_dia(), interno.restaura(text, date) from public, anon, authenticated;

select cron.schedule('copia-diaria', '37 6 * * *', 'select interno.copia_dia()');
