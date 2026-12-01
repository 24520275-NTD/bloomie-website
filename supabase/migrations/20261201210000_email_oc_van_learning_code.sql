begin;

insert into public.learning_packs (slug, title)
values ('bo-oc-van', 'Bộ Ốc Vặn Bloomie')
on conflict (slug) do nothing;

alter table public.learning_videos add column public_watch_path text;

insert into public.learning_videos (pack_id, title, position, public_watch_path)
select id, 'Video hướng dẫn Bộ Ốc Vặn Bloomie', 1, '/hoc-lieu/oc-van'
from public.learning_packs
where slug = 'bo-oc-van'
on conflict (pack_id, position) do update
set public_watch_path = excluded.public_watch_path
where learning_videos.storage_path is null;

create or replace function public.list_my_learning_packs()
returns table (pack_id uuid, title text, videos jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.title, coalesce(
    jsonb_agg(jsonb_build_object(
      'id', v.id,
      'title', v.title,
      'storage_path', v.storage_path,
      'public_watch_path', v.public_watch_path
    ) order by v.position) filter (where v.id is not null),
    '[]'::jsonb
  )
  from public.learning_codes as c
  join public.learning_packs as p on p.id = c.pack_id
  left join public.learning_videos as v on v.pack_id = p.id
  where c.redeemed_by = (select auth.uid())
    and c.redeemed_at is not null
  group by p.id, p.title
  order by p.title, p.id;
$$;

alter table bloomie_private.order_confirmation_emails
  add column learning_activation_code text
    check (learning_activation_code ~ '^[0-9A-F]{32}$');

create function bloomie_private.prepare_order_learning_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sent_at is not null then
    new.learning_activation_code := null;
  elsif new.email_event = 'placed' and old.attempts = 0 and new.attempts = 1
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

revoke execute on function bloomie_private.prepare_order_learning_code()
  from public, anon, authenticated;

create trigger prepare_order_learning_code
before update of attempts, sent_at on bloomie_private.order_confirmation_emails
for each row execute function bloomie_private.prepare_order_learning_code();

create or replace function public.claim_order_confirmation_emails()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  with due as (
    select job.order_id, job.email_event
    from bloomie_private.order_confirmation_emails as job
    where job.sent_at is null
      and job.next_attempt_at <= now()
      and (job.first_attempt_at is null or job.first_attempt_at > now() - interval '23 hours')
    order by job.next_attempt_at, job.order_id, job.email_event desc
    limit 5
    for update skip locked
  ),
  claimed as (
    update bloomie_private.order_confirmation_emails as job
    set attempts = job.attempts + 1,
        first_attempt_at = coalesce(job.first_attempt_at, now()),
        next_attempt_at = now() + make_interval(mins => least(60, 1 << least(job.attempts + 1, 6)))
    from due
    where job.order_id = due.order_id and job.email_event = due.email_event
    returning job.order_id, job.email_event, job.completed_at, job.recipient_email,
      job.placed_status, job.attempts, job.learning_activation_code
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'orderId', claimed.order_id,
    'event', claimed.email_event,
    'completedAt', claimed.completed_at,
    'email', claimed.recipient_email,
    'status', claimed.placed_status,
    'attempt', claimed.attempts,
    'recipient', orders.recipient_name,
    'placedAt', orders.created_at,
    'total', orders.total_vnd,
    'learningActivationCode', claimed.learning_activation_code,
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', item.product_name,
        'quantity', item.quantity,
        'unitPrice', item.unit_price_vnd
      ) order by item.product_id), '[]'::jsonb)
      from public.order_items as item
      where item.order_id = claimed.order_id
    )
  ) order by claimed.order_id, claimed.email_event desc), '[]'::jsonb)
  from claimed
  join public.orders as orders on orders.id = claimed.order_id;
$$;

commit;
