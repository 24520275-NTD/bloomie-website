begin;

create view bloomie_private.admin_order_ledger as
select * from bloomie_private.creator_order_ledger
union all
select
  o.id, upper(left(o.id::text, 8)) as order_code, o.created_at, o.paid_at,
  o.total_vnd, null as application_id, null as channel_name,
  null as partnership_group, null as partnership_fee_vnd, null as creator_code,
  null as referral_source, null as clicked_at, null as rate_bps,
  null as return_days, null as shipped_at, o.completed_at as delivered_at,
  null as settlement_month, null as locked_month, null as locked_commission,
  null as commission_paid_at, null as flag_review, false as flagged,
  case
    when o.status = 'cancelled' then 'cancelled'
    when o.status = 'completed_cod' then 'delivered'
    else 'pending'
  end as fulfillment,
  case
    when o.status in ('paid', 'paid_simulated', 'completed_cod', 'completed_vnpay_demo') then 'paid'
    when o.status = 'cancelled' then 'void'
    else 'unpaid'
  end as payment_state,
  case
    when o.status in ('pending_cod', 'completed_cod') then 'cod'
    when o.status in ('pending_vnpay_demo', 'completed_vnpay_demo') then 'demo'
    when o.status = 'paid_simulated' then 'wallet'
    when o.status = 'paid' then 'bank'
    else 'unknown'
  end as payment_method,
  null as return_until, null as estimated,
  left(o.recipient_name, 1) || '***' as buyer,
  '*** ' || right(bloomie_private.creator_phone(o.recipient_phone), 3) as buyer_phone,
  null as commission_state
from public.orders o
where not exists (
  select 1 from bloomie_private.creator_order_referrals r where r.order_id = o.id
);

revoke all on bloomie_private.admin_order_ledger from public, anon, authenticated;

create function public.admin_order_ledger_list(p_month date, p_all_time boolean)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform bloomie_private.require_creator_order_admin();
  return jsonb_build_object('return_days',(select return_days from bloomie_private.creator_order_settings),'rows',
    (select coalesce(jsonb_agg(to_jsonb(f) order by f.created_at desc,f.id),'[]'::jsonb)
     from bloomie_private.admin_order_ledger f
     where p_all_time
       or (p_month is null and f.created_at>=now()-interval '30 days')
       or bloomie_private.vn_month(f.created_at)=p_month));
end;
$$;

create function public.admin_order_ledger_detail(p_order uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform bloomie_private.require_creator_order_admin();
  return (
    select jsonb_build_object('row',to_jsonb(f),
      'items',coalesce((select jsonb_agg(jsonb_build_object('name',i.product_name,'quantity',i.quantity,'unit_price',i.unit_price_vnd) order by i.product_id)
        from public.order_items i where i.order_id=f.id),'[]'::jsonb),
      'events',coalesce((select jsonb_agg(jsonb_build_object('event',e.event,'note',e.note,'at',coalesce(e.happened_at,e.created_at)) order by e.id)
        from bloomie_private.creator_order_events e where e.order_id=f.id),'[]'::jsonb))
    from bloomie_private.admin_order_ledger f where f.id=p_order
  );
end;
$$;

revoke execute on function public.admin_order_ledger_list(date, boolean),
  public.admin_order_ledger_detail(uuid) from public, anon, authenticated;
grant execute on function public.admin_order_ledger_list(date, boolean),
  public.admin_order_ledger_detail(uuid) to authenticated;

commit;
