begin;

create table bloomie_private.creator_order_settings (
  singleton boolean primary key default true check (singleton),
  return_days integer not null default 7 check (return_days between 1 and 365)
);
insert into bloomie_private.creator_order_settings default values;

alter table bloomie_private.creator_order_referrals
  add column referral_source text check (referral_source in ('code','link')),
  add column recorded_code text,
  add column clicked_at timestamptz,
  add column payment_method text check (payment_method in ('cod','bank','wallet','demo','unknown')),
  add column return_days integer not null default 7 check (return_days between 1 and 365),
  add column fulfillment text check (fulfillment in ('pending','shipping','delivered','returned','cancelled')),
  add column payment_state text check (payment_state in ('unpaid','paid','refunded','void')),
  add column shipped_at timestamptz,
  add column delivered_at timestamptz,
  add column flag_review text check (flag_review in ('allowed','excluded')),
  add column settlement_month date check (extract(day from settlement_month)=1);

create index creator_referrals_settlement on bloomie_private.creator_order_referrals(settlement_month);

alter table bloomie_private.creator_referral_visits add column recorded_code text;

create or replace function public.register_creator_referral(p_code text)
returns uuid language sql security definer set search_path = ''
as $$
  insert into bloomie_private.creator_referral_visits(application_id,recorded_code)
  select a.id,upper(p_code) from public.creator_applications a
  where a.status='approved' and (a.referral_code=upper(p_code) or replace(a.id::text,'-','')=lower(p_code))
  returning id;
$$;

create table bloomie_private.creator_order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references bloomie_private.creator_order_referrals(order_id) on delete cascade,
  event text not null,
  note text not null default '' check (char_length(note)<=500),
  actor uuid,
  happened_at timestamptz,
  created_at timestamptz not null default clock_timestamp()
);
create index creator_order_events_order on bloomie_private.creator_order_events(order_id, id);

create table bloomie_private.creator_settlements (
  month date primary key check (extract(day from month)=1),
  closed_at timestamptz not null default clock_timestamp(),
  closed_by uuid not null
);
create table bloomie_private.creator_settlement_lines (
  month date not null references bloomie_private.creator_settlements(month),
  application_id uuid not null references public.creator_applications(id),
  code text not null,
  channel text not null,
  partner_group text,
  clicks bigint not null,
  orders bigint not null,
  eligible bigint not null,
  revenue bigint not null,
  commission bigint not null,
  fixed_fee bigint not null,
  deductions bigint not null,
  payable bigint not null,
  paid_at timestamptz,
  paid_by uuid,
  primary key (month, application_id)
);
create table bloomie_private.creator_settled_orders (
  order_id uuid primary key references bloomie_private.creator_order_referrals(order_id),
  month date not null references bloomie_private.creator_settlements(month),
  commission bigint not null
);
create table bloomie_private.creator_commission_refunds (
  order_id uuid primary key references bloomie_private.creator_settled_orders(order_id),
  month date not null,
  amount bigint not null check (amount >= 0)
);
create table bloomie_private.creator_market_reports (
  month date not null,
  platform text not null check (platform in ('tiktok','shopee')),
  rows jsonb not null,
  imported_at timestamptz not null default clock_timestamp(),
  primary key(month, platform)
);

alter table bloomie_private.creator_order_settings enable row level security;
alter table bloomie_private.creator_order_events enable row level security;
alter table bloomie_private.creator_settlements enable row level security;
alter table bloomie_private.creator_settlement_lines enable row level security;
alter table bloomie_private.creator_settled_orders enable row level security;
alter table bloomie_private.creator_commission_refunds enable row level security;
alter table bloomie_private.creator_market_reports enable row level security;
revoke all on bloomie_private.creator_order_settings, bloomie_private.creator_order_events,
  bloomie_private.creator_settlements, bloomie_private.creator_settlement_lines,
  bloomie_private.creator_settled_orders, bloomie_private.creator_commission_refunds,
  bloomie_private.creator_market_reports from public, anon, authenticated;

create function bloomie_private.require_creator_order_admin()
returns void language plpgsql stable set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_creator_admin() is distinct from true then
    raise exception using errcode='42501', message='Chỉ quản trị viên được quản lý đơn và đối soát Creator.';
  end if;
end;
$$;

create function bloomie_private.vn_month(p_at timestamptz)
returns date language sql immutable set search_path = ''
as $$ select date_trunc('month',p_at at time zone 'Asia/Ho_Chi_Minh')::date $$;

create function bloomie_private.open_creator_month(p_month date)
returns date language plpgsql stable set search_path = ''
as $$
begin
  while exists (select 1 from bloomie_private.creator_settlements s where s.month=p_month) loop
    p_month := (p_month+interval '1 month')::date;
  end loop;
  return p_month;
end;
$$;

create function bloomie_private.creator_phone(p_phone text)
returns text language sql immutable set search_path = ''
as $$ select regexp_replace(regexp_replace(coalesce(p_phone,''),'[^0-9]','','g'),'^84','0') $$;

update bloomie_private.creator_order_referrals r
set settlement_month=bloomie_private.vn_month(o.created_at)
from public.orders o where o.id=r.order_id;

create or replace function public.create_order_with_creator(
  p_request_id uuid, p_recipient_name text, p_recipient_phone text, p_shipping_address text,
  p_cart jsonb, p_payment_method text, p_creator_code text, p_referral_visit uuid
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_order uuid;
  v_user uuid := auth.uid();
  v_creator record;
  v_by_code boolean := nullif(btrim(p_creator_code),'') is not null;
  v_month date;
begin
  if v_user is null then raise exception using errcode='42501'; end if;
  if v_by_code then
    select a.id,a.affiliate_rate_bps,upper(btrim(p_creator_code)) as code,null::timestamptz as clicked
    into v_creator from public.creator_applications a
    where a.status='approved' and a.user_id is distinct from v_user
      and (a.referral_code=upper(btrim(p_creator_code)) or replace(a.id::text,'-','')=lower(btrim(p_creator_code)));
    if not found then raise exception 'Mã giới thiệu Creator không hợp lệ.'; end if;
  else
    select a.id,a.affiliate_rate_bps,coalesce(v.recorded_code,a.referral_code,upper(replace(a.id::text,'-',''))) as code,v.created_at as clicked
    into v_creator from bloomie_private.creator_referral_visits v
    join public.creator_applications a on a.id=v.application_id
    where v.id=p_referral_visit and v.created_at > now()-interval '7 days'
      and a.status='approved' and a.user_id is distinct from v_user;
  end if;
  v_order := public.create_order(p_request_id,p_recipient_name,p_recipient_phone,p_shipping_address,p_cart,p_payment_method);
  if v_creator.id is not null then
    select bloomie_private.vn_month(o.created_at) into v_month
    from public.orders o where o.id=v_order and o.request_id=p_request_id and o.created_at=now();
    if found then
      -- Use the same lock as closing a period, including checkouts crossing a month boundary.
      perform pg_advisory_xact_lock(62120261201);
      insert into bloomie_private.creator_order_referrals
        (order_id,application_id,rate_bps,referral_source,recorded_code,clicked_at,payment_method,return_days,settlement_month)
      select v_order,v_creator.id,v_creator.affiliate_rate_bps,case when v_by_code then 'code' else 'link' end,
        v_creator.code,v_creator.clicked,case p_payment_method when 'vnpay_demo' then 'demo' else p_payment_method end,
        settings.return_days,bloomie_private.open_creator_month(v_month)
      from bloomie_private.creator_order_settings settings
      on conflict (order_id) do nothing;
    end if;
  end if;
  return v_order;
end;
$$;

create view bloomie_private.creator_order_facts as
select o.id, upper(left(o.id::text,8)) as order_code, o.created_at, o.paid_at,
  o.total_vnd, r.application_id, a.channel_name, a.partnership_group, a.partnership_fee_vnd,
  coalesce(r.recorded_code,a.referral_code,upper(replace(a.id::text,'-',''))) as creator_code,
  r.referral_source,r.clicked_at,r.rate_bps,r.return_days,r.shipped_at,r.delivered_at,
  coalesce(r.settlement_month,bloomie_private.vn_month(o.created_at)) as settlement_month,
  locked.month as locked_month, locked.commission as locked_commission, line.paid_at as commission_paid_at, r.flag_review,
  (length(bloomie_private.creator_phone(o.recipient_phone)) >= 9
    and bloomie_private.creator_phone(o.recipient_phone)=bloomie_private.creator_phone(a.phone)) as flagged,
  case when o.status='cancelled' and coalesce(r.fulfillment,'pending') in ('pending','shipping') then 'cancelled'
    else coalesce(r.fulfillment,'pending') end as fulfillment,
  coalesce(r.payment_state,case when o.status='paid' then 'paid' when o.status='cancelled' then 'void' else 'unpaid' end) as payment_state,
  case when o.status='paid' then 'bank' else coalesce(r.payment_method,case
    when o.status in ('pending_cod','completed_cod') then 'cod'
    when o.status in ('pending_vnpay_demo','completed_vnpay_demo') then 'demo'
    when o.status='paid_simulated' then 'wallet' else 'unknown' end) end as payment_method,
  case when r.delivered_at is not null then
    (((r.delivered_at at time zone 'Asia/Ho_Chi_Minh')::date+r.return_days+1)::timestamp at time zone 'Asia/Ho_Chi_Minh') end as return_until,
  round(o.total_vnd * r.rate_bps::numeric/10000)::bigint as estimated,
  left(o.recipient_name,1)||'***' as buyer,
  '*** '||right(bloomie_private.creator_phone(o.recipient_phone),3) as buyer_phone
from bloomie_private.creator_order_referrals r
join public.orders o on o.id=r.order_id
join public.creator_applications a on a.id=r.application_id
left join bloomie_private.creator_settled_orders locked on locked.order_id=r.order_id
left join bloomie_private.creator_settlement_lines line on line.month=locked.month and line.application_id=r.application_id;

create view bloomie_private.creator_order_ledger as
select f.*, case
  when f.fulfillment in ('returned','cancelled') or f.payment_state in ('refunded','void') or f.flag_review='excluded' then 'void'
  when f.commission_paid_at is not null then 'paid'
  when f.locked_month is not null then 'approved'
  when f.fulfillment='delivered' and f.payment_state='paid' and f.return_until<=now()
    and f.rate_bps is not null and (not f.flagged or f.flag_review='allowed') then 'approved'
  else 'pending' end as commission_state
from bloomie_private.creator_order_facts f;

create function public.admin_creator_orders(p_month date)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform bloomie_private.require_creator_order_admin();
  return jsonb_build_object('return_days',(select return_days from bloomie_private.creator_order_settings),'rows',
    (select coalesce(jsonb_agg(to_jsonb(f) order by f.created_at desc,f.id),'[]'::jsonb)
     from bloomie_private.creator_order_ledger f
     where (p_month is null and f.created_at>=now()-interval '30 days')
       or bloomie_private.vn_month(f.created_at)=p_month));
end;
$$;

create function public.admin_creator_order_detail(p_order uuid)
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
    from bloomie_private.creator_order_ledger f where f.id=p_order
  );
end;
$$;

create function public.admin_update_creator_order(p_order uuid,p_action text,p_note text default '',p_rate_bps integer default null,p_at timestamptz default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  f bloomie_private.creator_order_ledger%rowtype;
  v_at timestamptz := coalesce(p_at,clock_timestamp());
begin
  perform bloomie_private.require_creator_order_admin();
  perform pg_advisory_xact_lock(62120261201);
  select * into strict f from bloomie_private.creator_order_ledger where id=p_order;
  if char_length(coalesce(p_note,''))>500 then raise exception 'Ghi chú tối đa 500 ký tự.'; end if;
  if p_at is not null and (
    p_action not in ('ship','deliver') or p_at<f.created_at or p_at>clock_timestamp()
    or (p_action='deliver' and p_at<f.shipped_at)
  ) then raise exception 'Thời điểm giao vận phải sau lúc đặt, sau bàn giao nếu có và không được ở tương lai.'; end if;

  if f.locked_month is not null and p_action not in ('return','refund') then
    raise exception 'Đơn đã được khóa trong kỳ đối soát.';
  end if;
  if p_action='rate' and f.rate_bps is null and p_rate_bps between 0 and 10000 then
    update bloomie_private.creator_order_referrals set rate_bps=p_rate_bps where order_id=p_order;
  elsif p_action='ship' and f.fulfillment='pending' then
    update bloomie_private.creator_order_referrals set fulfillment='shipping',shipped_at=v_at where order_id=p_order;
  elsif p_action='deliver' and f.fulfillment in ('pending','shipping') then
    update bloomie_private.creator_order_referrals
    set fulfillment='delivered',delivered_at=v_at where order_id=p_order;
  elsif p_action='collect' and f.payment_state='unpaid' and f.fulfillment not in ('cancelled','returned') then
    update bloomie_private.creator_order_referrals set payment_state='paid' where order_id=p_order;
  elsif p_action='cancel' and f.fulfillment in ('pending','shipping') then
    update bloomie_private.creator_order_referrals set fulfillment='cancelled',
      payment_state=case when f.payment_state='unpaid' then 'void' else f.payment_state end where order_id=p_order;
  elsif p_action='return' and f.fulfillment='delivered' then
    update bloomie_private.creator_order_referrals set fulfillment='returned',
      payment_state=case when f.payment_state='unpaid' then 'void' else f.payment_state end where order_id=p_order;
  elsif p_action='refund' and f.payment_state='paid' and f.fulfillment in ('cancelled','returned') then
    update bloomie_private.creator_order_referrals set payment_state='refunded' where order_id=p_order;
  elsif p_action in ('allow','exclude') and f.flagged and f.flag_review is null then
    update bloomie_private.creator_order_referrals set flag_review=case when p_action='allow' then 'allowed' else 'excluded' end where order_id=p_order;
  else
    raise exception 'Thao tác không phù hợp với trạng thái hiện tại.';
  end if;

  if p_action='return' and f.locked_month is not null then
    insert into bloomie_private.creator_commission_refunds(order_id,month,amount)
    values (p_order,bloomie_private.open_creator_month(greatest((f.locked_month+interval '1 month')::date,
      bloomie_private.vn_month(clock_timestamp()))),f.locked_commission)
    on conflict (order_id) do nothing;
  end if;
  insert into bloomie_private.creator_order_events(order_id,event,note,actor,happened_at)
  values (p_order,p_action,btrim(coalesce(p_note,'')),auth.uid(),p_at);
end;
$$;

create function public.admin_creator_return_window(p_days integer)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform bloomie_private.require_creator_order_admin();
  perform pg_advisory_xact_lock(62120261201);
  update bloomie_private.creator_order_settings set return_days=p_days where singleton;
end;
$$;

create function public.admin_get_creator_order_settings()
returns integer language plpgsql stable security definer set search_path = ''
as $$
begin
  perform bloomie_private.require_creator_order_admin();
  return (select return_days from bloomie_private.creator_order_settings);
end;
$$;

revoke execute on function bloomie_private.require_creator_order_admin() from public, anon, authenticated;
revoke execute on function public.admin_creator_orders(date),public.admin_creator_order_detail(uuid),
  public.admin_update_creator_order(uuid,text,text,integer,timestamptz),public.admin_creator_return_window(integer),
  public.admin_get_creator_order_settings() from public, anon, authenticated;
grant execute on function public.admin_creator_orders(date),public.admin_creator_order_detail(uuid),
  public.admin_update_creator_order(uuid,text,text,integer,timestamptz),public.admin_creator_return_window(integer),
  public.admin_get_creator_order_settings() to authenticated;

commit;
