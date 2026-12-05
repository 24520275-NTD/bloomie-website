begin;

update public.products
set price_vnd = original_price_vnd
where original_price_vnd is not null
  and price_vnd is distinct from original_price_vnd;

commit;
