begin;

alter table public.products
  add column if not exists original_price_vnd bigint check (original_price_vnd >= 0);

-- Keep price_vnd as the amount used by checkout and order creation.
do $$
declare
  updated_products integer;
begin
  update public.products as product
  set original_price_vnd = prices.original_price_vnd,
      price_vnd = prices.price_vnd
  from (
    values
      ('ghep-hinh-logic', 169000, 129000),
      ('bo-oc-van', 159000, 119000),
      ('the-tu-vung', 179000, 139000)
  ) as prices(id, original_price_vnd, price_vnd)
  where product.id = prices.id;

  get diagnostics updated_products = row_count;
  if updated_products <> 3 then
    raise exception 'Expected 3 Bloomie products, updated %', updated_products;
  end if;
end;
$$;

commit;
