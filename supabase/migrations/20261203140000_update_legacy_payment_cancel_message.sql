begin;

create or replace function public.cancel_pending_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_status text;
begin
  if v_user_id is null then
    raise exception 'Bạn cần đăng nhập để hủy đơn hàng.';
  end if;

  select status into v_status
  from public.orders
  where id = p_order_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Không tìm thấy đơn hàng trong tài khoản này.';
  end if;

  if v_status = 'cancelled' then
    return;
  end if;

  if v_status not in ('pending_payment', 'pending_cod', 'pending_vnpay_demo') then
    raise exception 'Chỉ có thể hủy đơn đang chờ thanh toán hoặc đang chờ giao COD.';
  end if;

  if exists (select 1 from public.payos_payments where order_id = p_order_id) then
    raise exception 'Đơn đã có yêu cầu thanh toán. Vui lòng liên hệ Bloomie để được hỗ trợ.';
  end if;

  update public.orders set status = 'cancelled' where id = p_order_id;
end;
$$;

commit;
