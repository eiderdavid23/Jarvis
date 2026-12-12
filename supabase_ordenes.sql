create table if not exists public.jarvis_ordenes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('orden','diario')),
  texto text not null check (char_length(texto) between 1 and 300),
  creado timestamptz not null default now()
);
alter table public.jarvis_ordenes enable row level security;
drop policy if exists "jarvis_ordenes_propias" on public.jarvis_ordenes;
create policy "jarvis_ordenes_propias" on public.jarvis_ordenes
  for all to authenticated
  using (usuario_id = auth.uid())
  with check (usuario_id = auth.uid());
