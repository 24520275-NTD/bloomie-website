begin;

alter table public.creator_applications
  add column registration_details jsonb,
  add column consent_at timestamptz,
  add column decision_at timestamptz,
  add column evidence_video_url text,
  add column affiliate_rate_bps integer check (affiliate_rate_bps between 0 and 10000),
  add column partnership_fee_vnd bigint check (partnership_fee_vnd >= 0),
  add column partnership_group text;

alter table public.creator_evidence_reviews
  add column rejection_reason text not null default '' check (char_length(rejection_reason) <= 1000);

create policy creator_admin_direct_application_updates
on public.creator_applications as restrictive for update to authenticated
using ((select public.is_creator_admin())) with check ((select public.is_creator_admin()));

create policy creator_application_insert_pending
on public.creator_applications as restrictive for insert to authenticated
with check ((select public.is_creator_admin()) or (
  user_id = (select auth.uid()) and status = 'pending' and decision_at is null
  and affiliate_rate_bps is null and partnership_fee_vnd is null and partnership_group is null
));

create policy creator_read_own_evidence_reviews
on public.creator_evidence_reviews for select to authenticated
using (exists (
  select 1 from public.creator_applications a
  where a.id = application_id and a.user_id = (select auth.uid())
));

create policy creator_upload_only_before_review on storage.objects
as restrictive for insert to authenticated
with check (
  bucket_id <> 'creator-evidence' or (select public.is_creator_admin()) or exists (
    select 1 from public.creator_applications a
    where a.user_id = (select auth.uid()) and a.status = 'pending'
      and a.user_id::text = split_part(name, '/', 1)
  )
);

create or replace function public.save_creator_registration(p_application jsonb)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
  v_details jsonb := p_application->'registration_details';
  v_platform text := p_application->>'platform';
  v_channel text := p_application->>'channel_url';
  v_host text;
begin
  if v_user is null then raise exception using errcode = '42501', message = 'Bạn cần đăng nhập.'; end if;
  v_host := case v_platform
    when 'TikTok' then 'tiktok[.]com'
    when 'Facebook' then '(facebook[.]com|fb[.]com)'
    when 'YouTube' then '(youtube[.]com|youtu[.]be)'
    when 'Instagram' then 'instagram[.]com'
  end;

  if v_host is null or coalesce(v_channel, '') !~ ('^https://([a-zA-Z0-9-]+[.])*' || v_host || '([/?#]|$)')
    or char_length(v_channel) > 1000
    or coalesce(p_application->>'phone', '') !~ '^0[0-9]{9}$'
    or coalesce(p_application->>'contact_email', '') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    or char_length(p_application->>'contact_email') > 254
    or coalesce(char_length(btrim(p_application->>'full_name')), 0) not between 2 and 100
    or coalesce(char_length(btrim(p_application->>'channel_name')), 0) not between 1 and 150
    or coalesce(p_application->>'followers', '') !~ '^[0-9]{1,10}$'
    or (p_application->>'followers')::numeric > 2147483647
    or coalesce(char_length(p_application->>'content_field'), 0) not between 1 and 300
    or cardinality(string_to_array(p_application->>'content_field', ', ')) not between 1 and 3
    or not (string_to_array(p_application->>'content_field', ', ') <@ array[
      'Nuôi dạy con','Phát triển ngôn ngữ','Vận động tinh','Giáo dục mầm non – đặc biệt','Đồ chơi – học liệu'
    ])
    or char_length(p_application->>'introduction') > 3000
    or char_length(p_application->>'professional_background') > 5000
    or p_application->'consent' is distinct from 'true'::jsonb
    or jsonb_typeof(v_details) is distinct from 'object'
    or char_length(v_details::text) > 7000
    or coalesce(v_details->>'audience','') not in ('Phụ huynh có con 0–3 tuổi','Phụ huynh có con 3–6 tuổi','Giáo viên','Khác')
    or coalesce(v_details->>'role','') not in ('Phụ huynh','Giáo viên hoặc chuyên viên','Reviewer, người làm nội dung')
    or coalesce(v_details->>'degree','') not in ('Chưa có bằng chuyên môn','Chứng chỉ','Trung cấp','Cao đẳng','Đại học','Sau đại học','Khác')
    or coalesce(char_length(btrim(v_details->>'specialty')),0) not between 1 and 200
    or coalesce(v_details->>'years','') !~ '^[0-9]{1,2}$'
    or (v_details->>'years')::integer > 80
    or coalesce(v_details->>'teaching','') not in ('Có','Không')
    or coalesce(v_details->>'collaborated','') not in ('Đã từng','Chưa')
    or jsonb_typeof(v_details->'samples') is distinct from 'array'
  then raise exception 'Hãy kiểm tra lại các mục bắt buộc trong hồ sơ.'; end if;

  if jsonb_array_length(v_details->'samples') > 3 or exists (
    select 1 from jsonb_array_elements_text(v_details->'samples') as sample(url)
    where coalesce(url,'') !~ '^https://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$' or char_length(url) > 1000
  ) or (
    nullif(v_details->>'collaboration_url','') is not null
    and ((v_details->>'collaboration_url') !~ '^https://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$'
      or char_length(v_details->>'collaboration_url') > 1000)
  ) then raise exception 'Hãy kiểm tra các đường dẫn nội dung.'; end if;

  select id into v_id from public.creator_applications where user_id = v_user for update;
  if v_id is null then
    insert into public.creator_applications (
      user_id, full_name, channel_name, contact_email, phone, platform, channel_url, content_field,
      followers, introduction, professional_background, registration_details, consent_at, status
    ) values (
      v_user, btrim(p_application->>'full_name'), btrim(p_application->>'channel_name'), lower(p_application->>'contact_email'),
      p_application->>'phone', v_platform, v_channel, p_application->>'content_field',
      (p_application->>'followers')::bigint, coalesce(p_application->>'introduction',''),
      coalesce(p_application->>'professional_background',''), v_details, now(), 'pending'
    ) returning id into v_id;
  else
    update public.creator_applications set
      full_name = btrim(p_application->>'full_name'), channel_name = btrim(p_application->>'channel_name'),
      contact_email = lower(p_application->>'contact_email'), phone = p_application->>'phone',
      platform = v_platform, channel_url = v_channel, content_field = p_application->>'content_field',
      followers = (p_application->>'followers')::bigint, introduction = coalesce(p_application->>'introduction',''),
      professional_background = coalesce(p_application->>'professional_background',''),
      registration_details = v_details, consent_at = now()
    where id = v_id and status = 'pending';
    if not found then raise exception 'Hồ sơ đã chuyển sang xét duyệt.'; end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.update_creator_evidence(p_video_url text, p_submit boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_video_url is not null and (char_length(p_video_url) > 1000
    or p_video_url !~ '^https://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$') then
    raise exception 'Đường dẫn video cần bắt đầu bằng https://.';
  end if;

  update public.creator_applications
  set evidence_video_url = p_video_url, status = case when p_submit then 'reviewing' else status end
  where user_id = auth.uid() and status = 'pending';
  if not found then raise exception 'Hồ sơ đã chuyển sang xét duyệt hoặc chưa được tạo.'; end if;
end;
$$;

create schema if not exists bloomie_private;
create table bloomie_private.creator_email_jobs (
  application_id uuid not null references public.creator_applications(id) on delete cascade,
  event text not null check (event in ('received','approved','rejected')),
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  sent_at timestamptz,
  primary key (application_id, event)
);
alter table bloomie_private.creator_email_jobs enable row level security;
revoke all on bloomie_private.creator_email_jobs from public, anon, authenticated;

create function bloomie_private.update_creator_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_event text;
begin
  if tg_op = 'INSERT' then
    if new.registration_details is not null then v_event := 'received'; end if;
  elsif new.status is distinct from old.status then
    if new.status in ('approved','rejected') then
      v_event := new.status;
    end if;
  end if;
  -- INSERT jobs are handled by the AFTER trigger so the foreign key can see the row.
  if v_event is not null then
    insert into bloomie_private.creator_email_jobs (application_id,event)
    values (new.id,v_event) on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger creator_enqueue_email
after insert or update of status on public.creator_applications
for each row execute function bloomie_private.update_creator_status();

create function bloomie_private.set_creator_decision_at()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.decision_at := case when new.status in ('approved','rejected') then now() end;
  end if;
  return new;
end;
$$;

create trigger creator_decision_at before update of status on public.creator_applications
for each row execute function bloomie_private.set_creator_decision_at();

create function public.claim_creator_emails()
returns table (application_id uuid, event text, attempt integer, email text, recipient text)
language sql security definer set search_path = ''
as $$
  with due as (
    select j.application_id, j.event
    from bloomie_private.creator_email_jobs j
    where j.sent_at is null and j.attempts < 20 and j.next_attempt_at <= now()
    order by j.next_attempt_at
    limit 1 for update skip locked
  ), claimed as (
    update bloomie_private.creator_email_jobs j
    set attempts = j.attempts + 1, next_attempt_at = now() + make_interval(mins => least(60, 1 << least(j.attempts+1,6)))
    from due where j.application_id = due.application_id and j.event = due.event
    returning j.application_id, j.event, j.attempts
  )
  select c.application_id, c.event, c.attempts, a.contact_email, a.full_name
  from claimed c join public.creator_applications a on a.id = c.application_id;
$$;

create function public.mark_creator_email_sent(p_application_id uuid,p_event text,p_attempt integer)
returns void language sql security definer set search_path = ''
as $$
  update bloomie_private.creator_email_jobs set sent_at=now()
  where application_id=p_application_id and event=p_event and attempts=p_attempt and sent_at is null;
$$;

grant execute on function public.save_creator_registration(jsonb), public.update_creator_evidence(text,boolean) to authenticated;
revoke execute on function public.save_creator_registration(jsonb), public.update_creator_evidence(text,boolean) from public, anon;
revoke execute on function public.claim_creator_emails(), public.mark_creator_email_sent(uuid,text,integer) from public, anon, authenticated;
grant execute on function public.claim_creator_emails(), public.mark_creator_email_sent(uuid,text,integer) to service_role;
revoke execute on function bloomie_private.update_creator_status(), bloomie_private.set_creator_decision_at() from public, anon, authenticated;

do $configure$
begin
  if exists (select 1 from pg_extension where extname='pg_cron')
    and exists (select 1 from pg_extension where extname='pg_net')
    and to_regclass('vault.decrypted_secrets') is not null
  then
    perform cron.schedule('bloomie-creator-emails','* * * * *',$cron$
      select net.http_post(
        url := rtrim(btrim(endpoint), '/') || '?queue=creator',
        headers := jsonb_build_object('Authorization','Bearer ' || btrim(secret),'Content-Type','application/json'),
        timeout_milliseconds := 30000
      )
      from (
        select
          (select decrypted_secret from vault.decrypted_secrets where name='bloomie_order_email_job_url') as endpoint,
          (select decrypted_secret from vault.decrypted_secrets where name='bloomie_order_email_job_secret') as secret
      ) config
      where nullif(btrim(endpoint),'') is not null and nullif(btrim(secret),'') is not null
        and exists (select 1 from bloomie_private.creator_email_jobs j
          where j.sent_at is null and j.attempts < 20 and j.next_attempt_at <= now());
    $cron$);
  end if;
end;
$configure$;

commit;
