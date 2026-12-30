create table if not exists public.agentes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  instruccion text not null check (char_length(instruccion) between 1 and 800),
  hora int not null default 7 check (hora between 0 and 23),
  zona text not null default 'America/Bogota',
  activo boolean not null default true,
  ultima_fecha date,
  resultado text,
  pasos jsonb,
  actualizado timestamptz,
  creado timestamptz not null default now()
);
alter table public.agentes enable row level security;
drop policy if exists "agentes_propios" on public.agentes;
create policy "agentes_propios" on public.agentes for all to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
