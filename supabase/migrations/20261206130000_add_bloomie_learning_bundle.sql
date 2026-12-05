begin;

insert into public.products (id, name, image, description, price_vnd, original_price_vnd, is_active)
values (
  'combo-3-bo-hoc-lieu',
  'Combo 3 Bộ Học Liệu Bloomie Cho Bé: Ghép Hình 2 Mảnh, Thẻ Từ Vựng, Ốc Vặn Rèn Vận Động Tinh',
  '/product-gallery/combo-3-bo-hoc-lieu.webp',
  'Gồm 1 bộ Ghép Hình 2 Mảnh, 1 bộ Thẻ Từ Vựng và 1 bộ Ốc Vặn để ba mẹ cùng bé luyện quan sát, trò chuyện và vận động tinh.',
  507000,
  507000,
  true
)
on conflict (id) do nothing;

create or replace function bloomie_private.prepare_order_learning_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sent_at is not null then
    new.learning_activation_code := null;
  elsif new.email_event = 'completed' and old.attempts = 0 and new.attempts = 1
    and exists (
      select 1
      from public.order_items
      where order_id = new.order_id
        and product_id in ('bo-oc-van', 'combo-3-bo-hoc-lieu')
    )
  then
    new.learning_activation_code := upper(replace(gen_random_uuid()::text, '-', ''));
    insert into public.learning_codes (pack_id, code_hash)
    values (
      (select id from public.learning_packs where slug = 'bo-oc-van'),
      encode(sha256(convert_to(new.learning_activation_code, 'UTF8')), 'hex')
    );
  end if;
  return new;
end;
$$;

commit;
