begin;

create table bloomie_private.creator_review_settings (
  singleton boolean primary key default true check (singleton),
  application_days integer check (application_days between 1 and 365),
  draft_days integer check (draft_days between 1 and 365)
);

alter table bloomie_private.creator_review_settings enable row level security;
revoke all on bloomie_private.creator_review_settings from public, anon, authenticated;

insert into bloomie_private.creator_review_settings default values;

create function public.get_creator_review_windows()
returns table (application_days integer, draft_days integer)
language sql
stable
security definer
set search_path = ''
as $$
  select settings.application_days, settings.draft_days
  from bloomie_private.creator_review_settings as settings
  where settings.singleton;
$$;

create function public.set_creator_review_windows(p_application_days integer, p_draft_days integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_creator_admin() is distinct from true then
    raise exception using errcode = '42501', message = 'Bạn không có quyền đổi thời hạn xét duyệt.';
  end if;

  update bloomie_private.creator_review_settings
  set application_days = p_application_days, draft_days = p_draft_days
  where singleton;
end;
$$;

revoke execute on function public.get_creator_review_windows(),
  public.set_creator_review_windows(integer, integer) from public, anon, authenticated;
grant execute on function public.get_creator_review_windows() to anon, authenticated;
grant execute on function public.set_creator_review_windows(integer, integer) to authenticated;

alter table public.creator_applications add constraint creator_sample_address_valid check (
  registration_details->'sample_address' is null
  or (
    jsonb_typeof(registration_details->'sample_address') = 'string'
    and char_length(registration_details->>'sample_address') <= 500
  )
) not valid;

commit;
