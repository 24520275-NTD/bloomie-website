begin;

create table if not exists public.product_favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create index if not exists product_favorites_product_idx on public.product_favorites (product_id);

alter table public.product_favorites enable row level security;

revoke all on public.product_favorites from public, anon, authenticated;
grant select, delete on public.product_favorites to authenticated;
grant insert (user_id, product_id) on public.product_favorites to authenticated;

drop policy if exists "Users can read their own favorites" on public.product_favorites;
create policy "Users can read their own favorites"
  on public.product_favorites for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can save active products to their own favorites" on public.product_favorites;
create policy "Users can save active products to their own favorites"
  on public.product_favorites for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.products
      where id = product_favorites.product_id and is_active
    )
  );

drop policy if exists "Users can remove their own favorites" on public.product_favorites;
create policy "Users can remove their own favorites"
  on public.product_favorites for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
