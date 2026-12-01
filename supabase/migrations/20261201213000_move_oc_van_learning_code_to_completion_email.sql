begin;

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
      where order_id = new.order_id and product_id = 'bo-oc-van'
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
