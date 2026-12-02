begin;

create sequence if not exists bloomie_private.creator_referral_code_seq
  as bigint maxvalue 999999999999999999;

revoke all on sequence bloomie_private.creator_referral_code_seq from public, anon, authenticated;

create or replace function bloomie_private.assign_creator_referral_code()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_number text;
  v_code text;
begin
  if tg_op = 'UPDATE' and new.status = 'approved' and new.referral_code is null then
    new.referral_code := old.referral_code;
  end if;

  if new.referral_code is not null then
    -- Serialize a custom assignment with automatic allocation of the same code.
    perform pg_advisory_xact_lock(hashtextextended('creator-referral:' || new.referral_code, 0));
  elsif new.status = 'approved' then
    loop
      v_number := nextval('bloomie_private.creator_referral_code_seq')::text;
      v_code := 'BL' || lpad(v_number, greatest(6, length(v_number)), '0');
      perform pg_advisory_xact_lock(hashtextextended('creator-referral:' || v_code, 0));
      exit when not exists (
        select 1 from public.creator_applications where referral_code = v_code
      );
    end loop;
    new.referral_code := v_code;
  end if;

  return new;
end;
$$;

revoke execute on function bloomie_private.assign_creator_referral_code() from public, anon, authenticated;

drop trigger if exists creator_assign_referral_code on public.creator_applications;
create trigger creator_assign_referral_code
before insert or update of status, referral_code on public.creator_applications
for each row execute function bloomie_private.assign_creator_referral_code();

-- Assign short codes to older approvals without re-enqueuing approval emails.
update public.creator_applications
set referral_code = null
where status = 'approved' and referral_code is null;

commit;
