-- lembretes e exclusão da conta; já aplicado como migração avisos_e_exclusao
create extension if not exists pg_net;
create extension if not exists pg_cron;

-- chaves geradas no próprio servidor; ninguém de fora lê
create table interno.chaves (nome text primary key, valor text not null);
alter table interno.chaves enable row level security;
insert into interno.chaves values ('segredo_avisos', encode(extensions.gen_random_bytes(32), 'hex'));

create table public.avisos (
  dono uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  fuso text not null default 'America/Sao_Paulo' check (length(fuso) < 60),
  treino_h text check (treino_h ~ '^[0-2][0-9]:[0-5][0-9]$'),
  treino_dias int[] not null default '{}' check (treino_dias <@ array[0,1,2,3,4,5,6]),
  refeicoes jsonb not null default '[]' check (jsonb_typeof(refeicoes) = 'array' and jsonb_array_length(refeicoes) <= 10 and pg_column_size(refeicoes) < 3000),
  agua_cada int not null default 0 check (agua_cada in (0,1,2,3)),
  agua_de int not null default 9 check (agua_de between 0 and 23),
  agua_ate int not null default 20 check (agua_ate between 0 and 23)
);
alter table public.avisos enable row level security;
create table public.aparelhos (
  id uuid primary key default gen_random_uuid(),
  dono uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endereco text not null unique check (length(endereco) < 1000 and endereco ~ '^https://(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}$'),
  criado timestamptz not null default now()
);
create index aparelhos_dono on public.aparelhos (dono);
alter table public.aparelhos enable row level security;
revoke all on public.avisos, public.aparelhos from anon, authenticated;
grant select, insert, update, delete on public.avisos to authenticated;
grant select, delete on public.aparelhos to authenticated;
create policy meu on public.avisos for all to authenticated using (dono = (select auth.uid()) and (select interno.liberado())) with check (dono = (select auth.uid()) and (select interno.liberado()));
create policy le on public.aparelhos for select to authenticated using (dono = (select auth.uid()));
create policy tira on public.aparelhos for delete to authenticated using (dono = (select auth.uid()));

-- o mesmo aparelho pode trocar de conta: o endereço passa para quem está nele agora
create or replace function public.liga_aparelho(p_endereco text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not interno.liberado() then raise exception 'sem acesso' using errcode = '42501'; end if;
  insert into public.aparelhos (dono, endereco, p256dh, auth) values (auth.uid(), p_endereco, p_p256dh, p_auth)
  on conflict (endereco) do update set dono = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth;
  delete from public.aparelhos a where a.dono = auth.uid() and a.id not in
    (select b.id from public.aparelhos b where b.dono = auth.uid() order by b.criado desc limit 5);
end $$;

create table interno.enviados (
  dono uuid not null references auth.users (id) on delete cascade,
  chave text not null,
  em timestamptz not null default now(),
  primary key (dono, chave)
);
alter table interno.enviados enable row level security;

create or replace function interno.manda(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://wrxybqpvbjmfgvzxcpfl.supabase.co/functions/v1/avisos',
    body := p,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-segredo', (select valor from interno.chaves where nome = 'segredo_avisos')),
    timeout_milliseconds := 20000);
end $$;

-- roda a cada minuto: descobre o que venceu nos últimos 5 minutos e ainda não foi feito nem avisado
create or replace function interno.avisa() returns int language plpgsql security definer set search_path = '' as $$
declare lista jsonb;
begin
  with quem as (
    select a.*, now() at time zone a.fuso as agora
      from public.avisos a join interno.liberados l on l.usuario = a.dono and l.ativo
     where exists (select 1 from public.aparelhos p where p.dono = a.dono)
       and exists (select 1 from pg_catalog.pg_timezone_names z where z.name = a.fuso)
  ), dia as (
    select q.*, to_char(q.agora, 'YYYY-MM-DD') as d,
           (select i.dados from public.itens i where i.dono = q.dono and i.id = 'j' || to_char(q.agora, 'YYYY-MM-DD')) as j
      from quem q
  ), vence as (
    select dono, 'treino-' || d as chave, 'Hora do treino' as titulo, 'Sua ficha de hoje está pronta.' as texto, 'treino' as ir
      from dia where treino_h is not null and extract(dow from agora)::int = any (treino_dias)
       and agora::time >= treino_h::time and agora::time < treino_h::time + interval '5 minutes'
       and not exists (select 1 from public.itens i where i.dono = dia.dono and i.id ~ '^s' and i.dados ->> 'k' = 's'
                        and to_char(to_timestamp((i.dados ->> 'fim')::numeric / 1000) at time zone fuso, 'YYYY-MM-DD') = d)
       and not exists (select 1 from public.itens i where i.dono = dia.dono and i.id = 'ativo' and i.dados is not null)
       and coalesce(j ->> 'st', '0') <> '1'
    union all
    select dono, 'r-' || (r ->> 'id') || '-' || d, left(r ->> 'n', 40), 'Toque para marcar o que comeu.', 'dieta'
      from dia, jsonb_array_elements(refeicoes) r
     where r ->> 'h' ~ '^[0-2][0-9]:[0-5][0-9]$'
       and agora::time >= (r ->> 'h')::time and agora::time < (r ->> 'h')::time + interval '5 minutes'
       and coalesce(j #>> array['ref', r ->> 'id', 'ok'], '0') <> '1'
    union all
    select dono, 'agua-' || d || '-' || extract(hour from agora)::int, 'Um copo d''água?', 'Toque para anotar.', 'agua'
      from dia
     where agua_cada > 0 and extract(hour from agora)::int between agua_de and agua_ate
       and (extract(hour from agora)::int - agua_de) % agua_cada = 0 and extract(minute from agora) < 5
       and coalesce((j ->> 'agua')::numeric, 0) < coalesce((select (i.dados #>> '{meta,agua}')::numeric from public.itens i where i.dono = dia.dono and i.id = 'cfg'), 2000)
  ), novo as (
    insert into interno.enviados (dono, chave) select dono, chave from vence on conflict do nothing returning dono, chave
  )
  select jsonb_agg(jsonb_build_object('titulo', v.titulo, 'texto', v.texto, 'ir', v.ir, 'tag', split_part(v.chave, '-', 1),
           'id', p.id, 'endereco', p.endereco, 'p256dh', p.p256dh, 'auth', p.auth))
    into lista
    from novo n join vence v using (dono, chave) join public.aparelhos p on p.dono = n.dono;
  if lista is null then return 0; end if;
  perform interno.manda(jsonb_build_object('avisos', lista));
  return jsonb_array_length(lista);
end $$;

create or replace function public.testa_aviso() returns void language plpgsql security definer set search_path = '' as $$
declare lista jsonb;
begin
  if not interno.liberado() then raise exception 'sem acesso' using errcode = '42501'; end if;
  if exists (select 1 from interno.enviados where dono = auth.uid() and chave = 'teste' and em > now() - interval '20 seconds') then
    raise exception 'espere um pouco' using errcode = '22023';
  end if;
  insert into interno.enviados (dono, chave) values (auth.uid(), 'teste') on conflict (dono, chave) do update set em = now();
  select jsonb_agg(jsonb_build_object('titulo', 'Lembretes ligados', 'texto', 'É assim que o Fibra vai chamar você.', 'ir', '', 'tag', 'teste',
           'id', id, 'endereco', endereco, 'p256dh', p256dh, 'auth', auth)) into lista from public.aparelhos where dono = auth.uid();
  if lista is null then raise exception 'nenhum aparelho' using errcode = '22023'; end if;
  perform interno.manda(jsonb_build_object('avisos', lista));
end $$;

create or replace function public.chave_push() returns text language sql stable security definer set search_path = '' as
$$ select valor from interno.chaves where nome = 'push_publica' $$;

-- usadas só pela função de envio
create or replace function public.chaves_avisos() returns table (nome text, valor text) language sql stable security definer set search_path = '' as
$$ select nome, valor from interno.chaves $$;
create or replace function public.guarda_chaves_push(p_publica text, p_privada text) returns void language sql security definer set search_path = '' as
$$ insert into interno.chaves values ('push_publica', p_publica), ('push_privada', p_privada) on conflict do nothing $$;

-- excluir a conta apaga tudo dela em cascata; o dono do app não pode, porque ninguém mais conseguiria liberar pessoas
create or replace function public.exclui_conta() returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'sem conta' using errcode = '42501'; end if;
  if exists (select 1 from interno.liberados where usuario = u and dono) then raise exception 'dono' using errcode = '22023'; end if;
  delete from interno.liberados where usuario = u;
  delete from auth.users where id = u;
end $$;

revoke all on all functions in schema interno from public, anon, authenticated;
grant execute on function interno.liberado() to authenticated;
revoke all on function public.liga_aparelho(text, text, text), public.testa_aviso(), public.chave_push(), public.chaves_avisos(), public.guarda_chaves_push(text, text), public.exclui_conta() from public, anon, authenticated;
grant execute on function public.liga_aparelho(text, text, text), public.testa_aviso(), public.chave_push(), public.exclui_conta() to authenticated;
grant execute on function public.chaves_avisos(), public.guarda_chaves_push(text, text) to service_role;

select cron.schedule('avisos', '* * * * *', 'select interno.avisa()');
select cron.schedule('limpa-avisos', '17 6 * * *', $c$delete from interno.enviados where em < now() - interval '3 days'; delete from cron.job_run_details where end_time < now() - interval '3 days'$c$);
