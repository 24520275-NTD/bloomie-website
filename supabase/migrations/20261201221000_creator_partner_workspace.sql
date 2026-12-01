begin;

alter table public.creator_applications
  add column referral_code text unique check (referral_code ~ '^[A-Z0-9]{3,20}$');

create policy creator_custom_referral_admin_only
on public.creator_applications as restrictive for insert to authenticated
with check (referral_code is null or (select public.is_creator_admin()));

create table bloomie_private.creator_referral_visits (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.creator_applications(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index creator_referral_visits_period on bloomie_private.creator_referral_visits(application_id,created_at);
create table bloomie_private.creator_order_referrals (
  order_id uuid primary key references public.orders(id) on delete cascade,
  application_id uuid not null references public.creator_applications(id) on delete cascade,
  rate_bps integer
);
create index creator_order_referrals_application on bloomie_private.creator_order_referrals(application_id);

create table public.creator_content_drafts (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.creator_applications(id) on delete cascade,
  url text not null check (char_length(url) <= 1000 and url ~ '^https://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$'),
  created_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','approved','changes_requested')),
  feedback text not null default '' check (char_length(feedback) <= 2000)
);

alter table bloomie_private.creator_referral_visits enable row level security;
alter table bloomie_private.creator_order_referrals enable row level security;
alter table public.creator_content_drafts enable row level security;
revoke all on bloomie_private.creator_referral_visits, bloomie_private.creator_order_referrals, public.creator_content_drafts from public, anon, authenticated;
grant select, insert(application_id,url), update(status,feedback) on public.creator_content_drafts to authenticated;
create policy creator_content_drafts_read on public.creator_content_drafts for select to authenticated using (
  (select public.is_creator_admin()) or exists (
    select 1 from public.creator_applications a where a.id=application_id and a.user_id=(select auth.uid())
  )
);
create policy creator_content_drafts_insert on public.creator_content_drafts for insert to authenticated with check (
  exists (select 1 from public.creator_applications a where a.id=application_id and a.user_id=(select auth.uid()) and a.status='approved')
);
create policy creator_content_drafts_admin on public.creator_content_drafts for update to authenticated
using ((select public.is_creator_admin())) with check ((select public.is_creator_admin()));

create function public.register_creator_referral(p_code text)
returns uuid language sql security definer set search_path = ''
as $$
  insert into bloomie_private.creator_referral_visits (application_id)
  select a.id from public.creator_applications a
  where a.status='approved' and (a.referral_code=upper(p_code) or replace(a.id::text,'-','')=lower(p_code))
  returning id;
$$;

create function public.create_order_with_creator(
  p_request_id uuid, p_recipient_name text, p_recipient_phone text, p_shipping_address text,
  p_cart jsonb, p_payment_method text, p_creator_code text, p_referral_visit uuid
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_order uuid;
  v_user uuid := auth.uid();
  v_creator record;
begin
  if v_user is null then raise exception using errcode='42501'; end if;
  if nullif(btrim(p_creator_code),'') is not null then
    select a.id,a.affiliate_rate_bps into v_creator from public.creator_applications a
    where a.status='approved' and a.user_id is distinct from v_user
      and (a.referral_code=upper(btrim(p_creator_code)) or replace(a.id::text,'-','')=lower(btrim(p_creator_code)));
    if not found then raise exception 'Mã giới thiệu Creator không hợp lệ.'; end if;
  else
    select a.id,a.affiliate_rate_bps into v_creator
    from bloomie_private.creator_referral_visits v
    join public.creator_applications a on a.id=v.application_id
    where v.id=p_referral_visit and v.created_at > now()-interval '7 days'
      and a.status='approved' and a.user_id is distinct from v_user;
  end if;

  v_order := public.create_order(p_request_id,p_recipient_name,p_recipient_phone,p_shipping_address,p_cart,p_payment_method);
  if v_creator.id is not null and exists (
    select 1 from public.orders where id=v_order and request_id=p_request_id and created_at=now()
  ) then
    insert into bloomie_private.creator_order_referrals(order_id,application_id,rate_bps)
    values (v_order,v_creator.id,v_creator.affiliate_rate_bps) on conflict (order_id) do nothing;
  end if;
  return v_order;
end;
$$;

create function public.get_creator_partner_workspace(p_month date)
returns jsonb language sql stable security definer set search_path = ''
as $$
  with profile as (
    select a.id, a.affiliate_rate_bps, a.partnership_group, a.partnership_fee_vnd, a.referral_code
    from public.creator_applications a where a.user_id=auth.uid() and a.status='approved'
  ), bounds as (
    select date_trunc('month',p_month::timestamp) as start_month
  ), eligible_orders as (
    select o.id, o.created_at, o.total_vnd,
      round(o.total_vnd * coalesce(r.rate_bps,p.affiliate_rate_bps)::numeric / 10000) as commission
    from profile p
    join bloomie_private.creator_order_referrals r on r.application_id=p.id
    join public.orders o on o.id=r.order_id
    cross join bounds b
    where o.status in ('paid','paid_simulated','completed_cod','completed_vnpay_demo')
      and (coalesce(o.completed_at,o.paid_at,o.created_at) at time zone 'Asia/Ho_Chi_Minh') >= b.start_month
      and (coalesce(o.completed_at,o.paid_at,o.created_at) at time zone 'Asia/Ho_Chi_Minh') < b.start_month + interval '1 month'
  )
  select jsonb_build_object(
    'code',coalesce(p.referral_code,upper(replace(p.id::text,'-',''))), 'group',p.partnership_group,
    'rate',p.affiliate_rate_bps,'fee',p.partnership_fee_vnd,
    'clicks',(select count(*) from bloomie_private.creator_referral_visits v
      where v.application_id=p.id and (v.created_at at time zone 'Asia/Ho_Chi_Minh') >= b.start_month
      and (v.created_at at time zone 'Asia/Ho_Chi_Minh') < b.start_month+interval '1 month'),
    'orders',(select count(*) from eligible_orders),
    'revenue',(select coalesce(sum(total_vnd),0) from eligible_orders),
    'commission',(select case when count(commission)=count(*) then coalesce(sum(commission),0) end from eligible_orders),
    'latest',(select coalesce(jsonb_agg(jsonb_build_object('code',upper(left(id::text,8)),'amount',total_vnd,'commission',commission) order by created_at desc),'[]'::jsonb)
      from eligible_orders)
  ) from profile p cross join bounds b;
$$;

create function public.set_creator_partnership(p_application_id uuid,p_group text,p_rate_bps integer,p_fee_vnd bigint,p_code text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_creator_admin() is distinct from true then raise exception using errcode='42501'; end if;
  if coalesce(char_length(btrim(p_group)),0) not between 1 and 100
    or p_rate_bps is null or p_rate_bps not between 0 and 10000 or p_fee_vnd is null or p_fee_vnd < 0
  then raise exception 'Thông tin hoa hồng không hợp lệ.'; end if;
  update public.creator_applications
  set partnership_group=btrim(p_group), affiliate_rate_bps=p_rate_bps, partnership_fee_vnd=p_fee_vnd,
    referral_code=nullif(upper(btrim(p_code)),'')
  where id=p_application_id;
end;
$$;

revoke execute on function public.register_creator_referral(text), public.create_order_with_creator(uuid,text,text,text,jsonb,text,text,uuid),
  public.get_creator_partner_workspace(date),public.set_creator_partnership(uuid,text,integer,bigint,text) from public, anon, authenticated;
grant execute on function public.register_creator_referral(text) to anon, authenticated;
grant execute on function public.create_order_with_creator(uuid,text,text,text,jsonb,text,text,uuid),
  public.get_creator_partner_workspace(date),public.set_creator_partnership(uuid,text,integer,bigint,text) to authenticated;

commit;
