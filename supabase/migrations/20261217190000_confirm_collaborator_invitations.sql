-- Both the authenticated RPC and the confirmation trigger use the same locked
-- redemption path. The explicit user ID must never be supplied by a client.
create function public.redeem_collaborator_invitation_for_user(invitation_id uuid, user_id uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.invitations%rowtype;
  season_owner uuid;
  inserted_id bigint;
begin
  if user_id is null then
    raise exception 'Authentication required' using errcode = 'P0001';
  end if;

  select * into invitation from public.invitations
    where id = invitation_id for update;
  if not found then
    raise exception 'Invitation is unavailable' using errcode = 'P0001';
  end if;
  if invitation.used_at is not null then
    if invitation.used_by = user_id then
      perform 1 from public.season_collaborators
        where season_id = invitation.season_id and profile_id = user_id
        for key share;
      if found then
        return invitation.season_id;
      end if;
    end if;
    raise exception 'Invitation is unavailable' using errcode = 'P0001';
  end if;

  select profile into season_owner from public.seasons
    where id = invitation.season_id for share;
  if not found or season_owner = user_id then
    raise exception 'Cannot redeem invitation for this season' using errcode = 'P0001';
  end if;

  insert into public.season_collaborators (season_id, profile_id, invited_by)
    values (invitation.season_id, user_id, season_owner)
    on conflict (season_id, profile_id) do nothing
    returning id into inserted_id;
  if inserted_id is null then
    raise exception 'Already a collaborator' using errcode = 'P0001';
  end if;

  update public.invitations set used_at = now(), used_by = user_id where id = invitation.id;
  return invitation.season_id;
end;
$$;

revoke all on function public.redeem_collaborator_invitation_for_user(uuid, uuid) from public, anon, authenticated;

create or replace function public.redeem_collaborator_invitation(invitation_id uuid)
returns bigint
language sql
security definer
set search_path = ''
as $$
  select public.redeem_collaborator_invitation_for_user(invitation_id, auth.uid());
$$;

create or replace function public.get_collaborator_invitation(invitation_id uuid)
returns table (season_id bigint, troop_number text, year integer, first_name text, last_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select i.season_id, s.troop_number::text, s.year, i.first_name, i.last_name
  from public.invitations i
  join public.seasons s on s.id = i.season_id
  where i.id = invitation_id
    and (i.used_at is null or (
      auth.uid() is not null and i.used_by = auth.uid()
      and exists (
        select 1 from public.season_collaborators c
        where c.season_id = i.season_id and c.profile_id = i.used_by
      )
    ));
$$;

create function public.redeem_collaborator_invitation_on_confirmation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation_text text;
begin
  invitation_text := new.raw_user_meta_data ->> 'collaborator_invitation_id';
  if invitation_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    begin
      perform public.redeem_collaborator_invitation_for_user(invitation_text::uuid, new.id);
    exception when others then
      -- Redemption is optional; roll back its changes without blocking confirmation.
      null;
    end;
  end if;
  return new;
end;
$$;

revoke all on function public.redeem_collaborator_invitation_on_confirmation() from public, anon, authenticated;

create trigger redeem_collaborator_invitation_on_confirmation
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.redeem_collaborator_invitation_on_confirmation();
