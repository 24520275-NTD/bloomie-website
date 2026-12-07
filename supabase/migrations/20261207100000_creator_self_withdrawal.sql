begin;

alter table public.creator_applications
  add column if not exists withdrawn_at timestamptz;

-- Keep historical applications for settlement, while allowing one active
-- application per account after a withdrawal.
do $migration$
declare
  status_column smallint;
  user_column smallint;
  item record;
begin
  select attnum into status_column
  from pg_attribute
  where attrelid = 'public.creator_applications'::regclass
    and attname = 'status' and not attisdropped;
  select attnum into user_column
  from pg_attribute
  where attrelid = 'public.creator_applications'::regclass
    and attname = 'user_id' and not attisdropped;
  if status_column is null or user_column is null then
    raise exception 'Creator application schema is missing status or user_id';
  end if;

  for item in
    select conname from pg_constraint
    where conrelid = 'public.creator_applications'::regclass
      and contype = 'c' and conkey = array[status_column]::smallint[]
  loop
    execute format('alter table public.creator_applications drop constraint %I', item.conname);
  end loop;

  for item in
    select conname from pg_constraint
    where conrelid = 'public.creator_applications'::regclass
      and contype = 'u' and conkey = array[user_column]::smallint[]
  loop
    execute format('alter table public.creator_applications drop constraint %I', item.conname);
  end loop;

  for item in
    select i.indexrelid::regclass as index_name
    from pg_index i
    where i.indrelid = 'public.creator_applications'::regclass
      and i.indisunique and not i.indisprimary and i.indpred is null
      and i.indnkeyatts = 1 and i.indkey[0] = user_column
      and not exists (
        select 1 from pg_constraint c where c.conindid = i.indexrelid
      )
  loop
    execute format('drop index %s', item.index_name);
  end loop;
end;
$migration$;

alter table public.creator_applications
  add constraint creator_applications_status_check
  check (status in ('pending', 'reviewing', 'approved', 'rejected', 'withdrawn'));

alter table public.creator_applications
  add constraint creator_applications_withdrawn_at_check
  check ((status = 'withdrawn') = (withdrawn_at is not null));

create unique index creator_applications_one_active_per_user
  on public.creator_applications(user_id)
  where status <> 'withdrawn';

create or replace function bloomie_private.set_creator_decision_at()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if new.status in ('approved', 'rejected') then
      new.decision_at := now();
    elsif new.status <> 'withdrawn' then
      new.decision_at := null;
    end if;
  end if;
  return new;
end;
$$;

create or replace function bloomie_private.prevent_creator_reactivation()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if old.status = 'withdrawn' and new.status <> 'withdrawn' then
    raise exception 'Hồ sơ đã rút không thể kích hoạt lại.';
  end if;
  return new;
end;
$$;

create trigger creator_prevent_reactivation
before update of status on public.creator_applications
for each row execute function bloomie_private.prevent_creator_reactivation();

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

  select id into v_id from public.creator_applications where user_id = v_user and status <> 'withdrawn' for update;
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

create or replace function public.withdraw_creator_application(p_application_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Bạn cần đăng nhập.';
  end if;

  update public.creator_applications
  set status = 'withdrawn', withdrawn_at = now()
  where id = p_application_id and user_id = auth.uid()
    and status in ('pending', 'reviewing', 'approved', 'rejected');

  if not found then
    raise exception using errcode = 'P0001',
      message = 'Không tìm thấy hồ sơ còn hiệu lực của tài khoản này.';
  end if;
end;
$$;

create or replace function public.list_creator_evidence_details(
  p_application_id uuid
)
returns table (
  object_id uuid,
  file_type text,
  uploaded_at timestamptz,
  uploaded_by text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_creator_admin() is distinct from true then
    raise exception using errcode = '42501', message = 'Không có quyền xem minh chứng.';
  end if;

  return query
  select
    evidence.id,
    case lower(split_part(evidence.name, '.', -1))
      when 'pdf' then 'PDF'
      when 'jpg' then 'JPG'
      when 'jpeg' then 'JPG'
      when 'png' then 'PNG'
      else 'Tệp đính kèm'
    end,
    evidence.created_at,
    evidence.owner_id::text
  from public.creator_applications as application
  join storage.objects as evidence
    on split_part(evidence.name, '/', 1) = application.user_id::text
  where application.id = p_application_id
    and evidence.bucket_id = 'creator-evidence'
    and evidence.created_at >= application.created_at
    and (application.withdrawn_at is null or evidence.created_at < application.withdrawn_at)
  order by evidence.created_at desc
  limit 100;
end;
$$;

drop policy if exists creator_admin_evidence_reviews on public.creator_evidence_reviews;
create policy creator_admin_evidence_reviews
  on public.creator_evidence_reviews
  for all to authenticated
  using ((select public.is_creator_admin()))
  with check (
    (select public.is_creator_admin())
    and exists (
      select 1
      from storage.objects as evidence
      join public.creator_applications as application
        on application.user_id::text = split_part(evidence.name, '/', 1)
      where evidence.bucket_id = 'creator-evidence'
        and evidence.id = creator_evidence_reviews.object_id
        and application.id = creator_evidence_reviews.application_id
        and evidence.created_at >= application.created_at
        and (application.withdrawn_at is null or evidence.created_at < application.withdrawn_at)
    )
  );

revoke execute on function public.withdraw_creator_application(uuid)
  from public, anon, authenticated;
grant execute on function public.withdraw_creator_application(uuid)
  to authenticated;
revoke execute on function bloomie_private.prevent_creator_reactivation()
  from public, anon, authenticated;

commit;