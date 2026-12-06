begin;

do $$
declare
  updated_products integer;
begin
  update public.products as product
  set price_vnd = prices.price_vnd
  from (
    values
      ('bo-oc-van', 159000),
      ('the-tu-vung', 179000),
      ('ghep-hinh-logic', 149000),
      ('combo-3-bo-hoc-lieu', 439000)
  ) as prices(id, price_vnd)
  where product.id = prices.id;

  get diagnostics updated_products = row_count;
  if updated_products <> 4 then
    raise exception 'Expected 4 Bloomie products, updated %', updated_products;
  end if;
end;
$$;

commit;
