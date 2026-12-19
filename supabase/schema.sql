-- ============================================================
-- CHIDO BAR · POS — esquema Supabase (plan gratuito)
-- Pegá esto en: Supabase → SQL Editor → New query → Run
-- ============================================================

-- 1) Tabla única con todo el estado del sistema
create table if not exists public.pos_state (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2) Fila inicial (vacía; la app la llena al primer guardado)
insert into public.pos_state (id, data)
values ('main', '{}'::jsonb)
on conflict (id) do nothing;

-- 3) Permisos para la clave "anon" (empleadas sin login)
--    Nota: cualquiera con la URL de la web puede leer/escribir.
--    Está pensado para uso interno del bar. Más adelante se puede
--    agregar login con PIN o usuarios.
alter table public.pos_state enable row level security;

drop policy if exists "pos_state_select_anon" on public.pos_state;
drop policy if exists "pos_state_insert_anon" on public.pos_state;
drop policy if exists "pos_state_update_anon" on public.pos_state;

create policy "pos_state_select_anon"
  on public.pos_state for select
  to anon, authenticated
  using (true);

create policy "pos_state_insert_anon"
  on public.pos_state for insert
  to anon, authenticated
  with check (true);

create policy "pos_state_update_anon"
  on public.pos_state for update
  to anon, authenticated
  using (true)
  with check (true);

-- 4) Realtime: que todos los celulares se actualicen al instante
--    (en el dashboard también: Database → Replication → pos_state ON)
alter publication supabase_realtime add table public.pos_state;
