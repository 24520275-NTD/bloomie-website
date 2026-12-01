begin;

create table bloomie_private.creator_commission_carry (
  source_month date not null references bloomie_private.creator_settlements(month),
  month date not null,
  application_id uuid not null references public.creator_applications(id),
  amount bigint not null check (amount>0),
  primary key(source_month,application_id)
);
alter table bloomie_private.creator_commission_carry enable row level security;
revoke all on bloomie_private.creator_commission_carry from public, anon, authenticated;

create function bloomie_private.creator_settlement_preview(p_month date)
returns table (
  application_id uuid, code text, channel text, partner_group text, clicks bigint, orders bigint,
  eligible bigint, revenue bigint, commission bigint, fixed_fee bigint, deductions bigint, payable bigint
)
language sql stable set search_path = ''
as $$
  with activity as (
    select v.application_id,count(*) as clicks from bloomie_private.creator_referral_visits v
    where bloomie_private.vn_month(v.created_at)=p_month group by v.application_id
  ), ordered as (
    select f.application_id,count(*) as orders
    from bloomie_private.creator_order_ledger f
    where bloomie_private.vn_month(f.created_at)=p_month group by f.application_id
  ), eligible_orders as (
    select f.application_id,count(*) as eligible,sum(f.total_vnd)::bigint as revenue,
      sum(f.estimated)::bigint as commission
    from bloomie_private.creator_order_ledger f
    where f.settlement_month=p_month and f.commission_state='approved' and f.locked_month is null group by f.application_id
  ), adjustments as (
    select application_id,sum(amount)::bigint as deductions from (
      select r.application_id,x.amount from bloomie_private.creator_commission_refunds x
      join bloomie_private.creator_order_referrals r on r.order_id=x.order_id where x.month=p_month
      union all select c.application_id,c.amount from bloomie_private.creator_commission_carry c where c.month=p_month
    ) due group by application_id
  ), creators as (
    select application_id from activity union select application_id from ordered
    union select application_id from eligible_orders union select application_id from adjustments
  )
  select c.id,coalesce(c.referral_code,upper(replace(c.id::text,'-',''))),c.channel_name,c.partnership_group,
    coalesce(a.clicks,0),coalesce(o.orders,0),coalesce(e.eligible,0),coalesce(e.revenue,0),
    coalesce(e.commission,0),fee.amount,coalesce(d.deductions,0),
    greatest(0,coalesce(e.commission,0)+fee.amount-coalesce(d.deductions,0))
  from creators
  join public.creator_applications c on c.id=creators.application_id
  left join activity a on a.application_id=c.id
  left join ordered o on o.application_id=c.id
  left join eligible_orders e on e.application_id=c.id
  left join adjustments d on d.application_id=c.id
  cross join lateral (select case when e.eligible>0 then coalesce(c.partnership_fee_vnd,0) else 0 end as amount) fee;
$$;

create function public.admin_creator_settlement(p_month date)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_closed timestamptz;
  v_lines jsonb;
  v_pending jsonb := '[]'::jsonb;
begin
  perform bloomie_private.require_creator_order_admin();
  if p_month is null or extract(day from p_month)<>1 then raise exception 'Tháng không hợp lệ.'; end if;
  select s.closed_at into v_closed from bloomie_private.creator_settlements s where s.month=p_month;
  if v_closed is not null then
    select jsonb_agg(to_jsonb(l) order by l.code) into v_lines
    from bloomie_private.creator_settlement_lines l where l.month=p_month;
  else
    select jsonb_agg(to_jsonb(l) order by l.code) into v_lines
    from bloomie_private.creator_settlement_preview(p_month) l;
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',f.id,'order_code',f.order_code,'creator_code',f.creator_code,'estimated',f.estimated,
      'flagged',f.flagged and f.flag_review is null
    ) order by f.created_at,f.id),'[]'::jsonb) into v_pending
    from bloomie_private.creator_order_ledger f
    where f.settlement_month=p_month and f.commission_state='pending';
  end if;
  return jsonb_build_object('closed_at',v_closed,'lines',coalesce(v_lines,'[]'::jsonb),'pending',v_pending,
    'reports',(select coalesce(jsonb_object_agg(r.platform,jsonb_build_object('rows',r.rows,'imported_at',r.imported_at)),'{}'::jsonb)
      from bloomie_private.creator_market_reports r where r.month=p_month));
end;
$$;

create function public.admin_defer_creator_orders(p_month date)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
  v_next date;
begin
  perform bloomie_private.require_creator_order_admin();
  perform pg_advisory_xact_lock(62120261201);
  if p_month is null or extract(day from p_month)<>1 then raise exception 'Tháng không hợp lệ.'; end if;
  if p_month>=bloomie_private.vn_month(now()) then raise exception 'Chỉ chuyển đơn sau khi kết thúc tháng.'; end if;
  if exists (select 1 from bloomie_private.creator_settlements where month=p_month) then raise exception 'Kỳ đã khóa.'; end if;
  v_next := bloomie_private.open_creator_month((p_month+interval '1 month')::date);
  with moved as (
    update bloomie_private.creator_order_referrals r set settlement_month=v_next
    from bloomie_private.creator_order_ledger f
    where r.order_id=f.id and f.settlement_month=p_month and f.commission_state='pending'
      and (not f.flagged or f.flag_review='allowed')
    returning r.order_id
  )
  insert into bloomie_private.creator_order_events(order_id,event,note,actor)
  select order_id,'defer',to_char(v_next,'MM/YYYY'),auth.uid() from moved;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create function public.admin_close_creator_settlement(p_month date)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform bloomie_private.require_creator_order_admin();
  perform pg_advisory_xact_lock(62120261201);
  if p_month is null or extract(day from p_month)<>1 or p_month>=bloomie_private.vn_month(now()) then
    raise exception 'Chỉ chốt kỳ sau khi kết thúc tháng.';
  end if;
  if exists(select 1 from bloomie_private.creator_settlements where month=p_month) then return; end if;
  perform 1 from public.orders o join bloomie_private.creator_order_referrals r on r.order_id=o.id
  where r.settlement_month=p_month order by o.id for update of o;
  if exists (select 1 from bloomie_private.creator_order_ledger f where f.settlement_month=p_month and f.commission_state='pending') then
    raise exception 'Xử lý đơn bị gắn cờ và chuyển các đơn chờ duyệt trước khi chốt.';
  end if;

  insert into bloomie_private.creator_settlements(month,closed_by) values (p_month,auth.uid());
  insert into bloomie_private.creator_settlement_lines(month,application_id,code,channel,partner_group,
    clicks,orders,eligible,revenue,commission,fixed_fee,deductions,payable)
  select p_month,l.* from bloomie_private.creator_settlement_preview(p_month) l;

  insert into bloomie_private.creator_settled_orders(order_id,month,commission)
  select f.id,p_month,f.estimated from bloomie_private.creator_order_ledger f
  where f.settlement_month=p_month and f.commission_state='approved' and f.locked_month is null;

  insert into bloomie_private.creator_commission_carry(source_month,month,application_id,amount)
  select p_month,bloomie_private.open_creator_month((p_month+interval '1 month')::date),l.application_id,
    l.deductions-l.commission-l.fixed_fee
  from bloomie_private.creator_settlement_lines l
  where l.month=p_month and l.deductions>l.commission+l.fixed_fee;
end;
$$;

create function public.admin_mark_creator_paid(p_month date,p_creator uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform bloomie_private.require_creator_order_admin();
  perform pg_advisory_xact_lock(62120261201);
  update bloomie_private.creator_settlement_lines set paid_at=clock_timestamp(),paid_by=auth.uid()
  where month=p_month and application_id=p_creator and payable>0 and paid_at is null;
  if not found and not exists (
    select 1 from bloomie_private.creator_settlement_lines
    where month=p_month and application_id=p_creator and paid_at is not null
  ) then raise exception 'Kỳ chưa chốt hoặc Creator không có khoản phải trả.'; end if;
end;
$$;

create function public.admin_import_creator_report(p_month date,p_platform text,p_rows jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform bloomie_private.require_creator_order_admin();
  if p_month is null or extract(day from p_month)<>1 or coalesce(p_platform,'') not in ('tiktok','shopee')
    or jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Báo cáo không hợp lệ.'; end if;
  if jsonb_array_length(p_rows) not between 1 and 5000 or pg_column_size(p_rows)>1500000 then
    raise exception 'Báo cáo cần từ 1 đến 5.000 dòng và tối đa 1,5 MB.';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_rows) as report(item)
    where coalesce(item->>'code','') !~ '^[[:alnum:]@_.-]{1,80}$'
      or coalesce(item->>'clicks','') !~ '^[0-9]{1,12}$'
      or coalesce(item->>'orders','') !~ '^[0-9]{1,12}$'
      or coalesce(item->>'revenue','') !~ '^[0-9]{1,12}$'
      or coalesce(item->>'commission','') !~ '^[0-9]{1,12}$'
  ) then raise exception 'Báo cáo có mã hoặc chỉ số không hợp lệ.'; end if;

  insert into bloomie_private.creator_market_reports(month,platform,rows)
  values (p_month,p_platform,(
    select jsonb_agg(jsonb_build_object('code',item->>'code','clicks',(item->>'clicks')::bigint,
      'orders',(item->>'orders')::bigint,'revenue',(item->>'revenue')::bigint,'commission',(item->>'commission')::bigint))
    from jsonb_array_elements(p_rows) as report(item)
  ))
  on conflict (month,platform) do update set rows=excluded.rows,imported_at=clock_timestamp();
end;
$$;

create or replace function public.get_creator_partner_workspace(p_month date)
returns jsonb language sql stable security definer set search_path = ''
as $$
  with profile as (
    select a.id,a.affiliate_rate_bps,a.partnership_group,a.partnership_fee_vnd,a.referral_code
    from public.creator_applications a where a.user_id=auth.uid() and a.status='approved'
  ), eligible as (
    select f.id,f.created_at,f.total_vnd,coalesce(f.locked_commission,f.estimated) as commission
    from profile p join bloomie_private.creator_order_ledger f on f.application_id=p.id
    where f.settlement_month=p_month and f.commission_state in ('approved','paid')
  )
  select jsonb_build_object(
    'code',coalesce(p.referral_code,upper(replace(p.id::text,'-',''))),
    'group',p.partnership_group,'rate',p.affiliate_rate_bps,'fee',p.partnership_fee_vnd,
    'clicks',(select count(*) from bloomie_private.creator_referral_visits v
      where v.application_id=p.id and bloomie_private.vn_month(v.created_at)=p_month),
    'orders',(select count(*) from eligible),
    'revenue',(select coalesce(sum(total_vnd),0) from eligible),
    'commission',(select coalesce(sum(commission),0) from eligible),
    'latest',(select coalesce(jsonb_agg(jsonb_build_object(
      'code',upper(left(id::text,8)),'amount',total_vnd,'commission',commission
      ) order by created_at desc),'[]'::jsonb) from eligible)
  ) from profile p;
$$;

revoke execute on function bloomie_private.creator_settlement_preview(date) from public, anon, authenticated;
revoke execute on function public.admin_creator_settlement(date),public.admin_defer_creator_orders(date),
  public.admin_close_creator_settlement(date),public.admin_mark_creator_paid(date,uuid),
  public.admin_import_creator_report(date,text,jsonb) from public, anon, authenticated;
grant execute on function public.admin_creator_settlement(date),public.admin_defer_creator_orders(date),
  public.admin_close_creator_settlement(date),public.admin_mark_creator_paid(date,uuid),
  public.admin_import_creator_report(date,text,jsonb) to authenticated;

commit;
