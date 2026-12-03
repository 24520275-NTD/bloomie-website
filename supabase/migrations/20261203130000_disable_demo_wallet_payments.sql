begin;

alter function public.create_order(uuid, text, text, text, jsonb, text)
  set schema bloomie_private;
revoke execute on function bloomie_private.create_order(uuid, text, text, text, jsonb, text)
  from public, anon, authenticated;

create function public.create_order(
  p_request_id uuid,
  p_recipient_name text,
  p_recipient_phone text,
  p_shipping_address text,
  p_cart jsonb,
  p_payment_method text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_payment_method is null or p_payment_method not in ('cod', 'vnpay_demo') then
    raise exception 'Phương thức thanh toán không còn được hỗ trợ. Hãy chọn lại ở bước đặt hàng.';
  end if;

  return bloomie_private.create_order(
    p_request_id, p_recipient_name, p_recipient_phone, p_shipping_address, p_cart, p_payment_method
  );
end;
$$;

revoke execute on function public.create_order(uuid, text, text, text, jsonb, text)
  from public, anon, authenticated;
grant execute on function public.create_order(uuid, text, text, text, jsonb, text)
  to authenticated;

revoke execute on function public.create_order(uuid, text, text, text, jsonb),
  public.pay_order_with_demo_wallet(uuid),
  public.admin_credit_demo_wallet(text, bigint, uuid)
  from public, anon, authenticated;

commit;
