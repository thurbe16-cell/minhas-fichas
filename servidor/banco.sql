-- estrutura do projeto Supabase "Minhas fichas"; já aplicada como migração contas_e_dados
create schema if not exists interno;
revoke all on schema interno from public, anon, authenticated;

create table interno.liberados (
  id uuid primary key default gen_random_uuid(),
  email text unique check (email = lower(email)),
  dono boolean not null default false,
  ativo boolean not null default true,
  cod_hash text,
  cod_ate timestamptz,
  abre_ate timestamptz,
  usuario uuid unique references auth.users (id) on delete set null,
  criado timestamptz not null default now()
);
create unique index um_dono on interno.liberados (dono) where dono;
alter table interno.liberados enable row level security;

create or replace function interno.resumo(p text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(regexp_replace(upper(p), '[^A-Z0-9]', '', 'g'), 'UTF8')), 'hex') $$;

create or replace function interno.codigo_novo() returns text language sql volatile set search_path = '' as
$$ select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', get_byte(b, i) % 31 + 1, 1), '' order by i)
   from (select extensions.gen_random_bytes(10) b) x, generate_series(0, 9) i $$;

-- só entra conta nova durante os segundos que um código certo abre
create or replace function interno.confere_conta() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from interno.liberados l
                 where l.email = lower(new.email) and l.ativo and l.usuario is null and l.abre_ate > now()) then
    raise exception 'conta nao liberada';
  end if;
  return new;
end $$;
create trigger confere_conta before insert on auth.users for each row execute function interno.confere_conta();

create or replace function interno.liberado() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from interno.liberados where usuario = (select auth.uid()) and ativo) $$;
grant usage on schema interno to authenticated;
revoke all on all functions in schema interno from public, anon, authenticated;
grant execute on function interno.liberado() to authenticated;

create table public.itens (
  dono uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,60}$'),
  rev bigint not null,
  dados jsonb check (pg_column_size(dados) < 200000),
  mudou timestamptz not null default clock_timestamp(),
  primary key (dono, id)
);
comment on column public.itens.dados is 'nulo quando a pessoa apagou o item';
create index itens_mudou on public.itens (dono, mudou);
alter table public.itens enable row level security;
revoke all on public.itens from anon, authenticated;
grant select, insert, update on public.itens to authenticated;
create policy le on public.itens for select to authenticated using (dono = (select auth.uid()) and (select interno.liberado()));
create policy poe on public.itens for insert to authenticated with check (dono = (select auth.uid()) and (select interno.liberado()));
create policy muda on public.itens for update to authenticated using (dono = (select auth.uid()) and (select interno.liberado())) with check (dono = (select auth.uid()));

-- vence a mudança mais recente; uma versão velha não apaga a nova
create or replace function interno.mais_novo() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.rev < old.rev then return null; end if;
  new.mudou := clock_timestamp();
  return new;
end $$;
create trigger mais_novo before insert or update on public.itens for each row execute function interno.mais_novo();

-- usadas só pela função de entrada, no servidor
create or replace function public.abre_codigo(p_email text, p_codigo text) returns table (certo boolean, usuario uuid)
language plpgsql security definer set search_path = '' as $$
declare v interno.liberados;
begin
  select * into v from interno.liberados l
   where l.ativo and l.cod_ate > now() and l.cod_hash = interno.resumo(p_codigo)
     and (l.email = lower(trim(p_email)) or l.email is null) for update;
  if v.id is null then return query select false, null::uuid; return; end if;
  if v.email is null and exists (select 1 from interno.liberados l where l.email = lower(trim(p_email))) then
    return query select false, null::uuid; return;
  end if;
  update interno.liberados l set email = lower(trim(p_email)), abre_ate = now() + interval '30 seconds' where l.id = v.id;
  return query select true, v.usuario;
end $$;
create or replace function public.gasta_codigo(p_email text, p_usuario uuid) returns void
language sql security definer set search_path = '' as
$$ update interno.liberados set cod_hash = null, cod_ate = null, abre_ate = null, usuario = p_usuario where email = lower(trim(p_email)) $$;

-- usadas no app
create or replace function public.eu() returns table (dono boolean, ativo boolean)
language sql stable security definer set search_path = '' as
$$ select l.dono, l.ativo from interno.liberados l where l.usuario = (select auth.uid()) $$;

create or replace function interno.sou_dono() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from interno.liberados where usuario = (select auth.uid()) and dono and ativo) then
    raise exception 'so o dono do app pode fazer isso' using errcode = '42501';
  end if;
end $$;
revoke all on function interno.sou_dono() from public, anon, authenticated;

create or replace function public.convites() returns table (email text, dono boolean, ativo boolean, entrou boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform interno.sou_dono();
  return query select l.email, l.dono, l.ativo, l.usuario is not null from interno.liberados l
    where l.email is not null order by l.dono desc, l.criado;
end $$;

create or replace function public.convida(p_email text) returns text language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(p_email)); c text := interno.codigo_novo();
begin
  perform interno.sou_dono();
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 200 then raise exception 'email invalido' using errcode = '22023'; end if;
  if (select count(*) from interno.liberados) >= 200 then raise exception 'limite de pessoas' using errcode = '22023'; end if;
  insert into interno.liberados as l (email, cod_hash, cod_ate) values (e, interno.resumo(c), now() + interval '7 days')
  on conflict (email) do update set ativo = true, cod_hash = excluded.cod_hash, cod_ate = excluded.cod_ate;
  return c;
end $$;

create or replace function public.tira_acesso(p_email text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform interno.sou_dono();
  update interno.liberados l set ativo = false, cod_hash = null, cod_ate = null, abre_ate = null
   where l.email = lower(trim(p_email)) and not l.dono;
end $$;

revoke all on function public.abre_codigo(text, text), public.gasta_codigo(text, uuid), public.eu(), public.convites(), public.convida(text), public.tira_acesso(text) from public, anon, authenticated;
grant execute on function public.abre_codigo(text, text), public.gasta_codigo(text, uuid) to service_role;
grant execute on function public.eu(), public.convites(), public.convida(text), public.tira_acesso(text) to authenticated;
