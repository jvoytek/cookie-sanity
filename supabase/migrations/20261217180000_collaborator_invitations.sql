create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  season_id bigint not null references public.seasons(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  created_at timestamptz not null default now(),
  used_at timestamptz,
  used_by uuid references public.profiles(id) on delete set null
);

alter table public.invitations enable row level security;

create policy "Owners can view invitations" on public.invitations
  for select to authenticated
  using (public.is_season_owner(season_id, (select auth.uid())));
create policy "Owners can create invitations" on public.invitations
  for insert to authenticated
  with check (public.is_season_owner(season_id, (select auth.uid())));
create policy "Owners can delete invitations" on public.invitations
  for delete to authenticated
  using (public.is_season_owner(season_id, (select auth.uid())));

-- Clients cannot choose the invitation ID or set the consumption metadata.
revoke all on public.invitations from public, anon, authenticated;
grant select, delete on public.invitations to authenticated;
grant insert (season_id, first_name, last_name) on public.invitations to authenticated;
grant all on public.invitations to service_role;

-- Existing season UPDATE policies also allow collaborators to update seasons.
-- Do not let them acquire ownership and thereby issue their own invitations.
create function public.protect_season_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated'
     and new.profile is distinct from old.profile
     and (select auth.uid()) is distinct from old.profile then
    raise exception 'Only the season owner can transfer ownership' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.protect_season_owner() from public;
create trigger protect_season_owner
  before update of profile on public.seasons
  for each row execute function public.protect_season_owner();

create function public.get_collaborator_invitation(invitation_id uuid)
returns table (season_id bigint, troop_number text, year integer, first_name text, last_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select i.season_id, s.troop_number::text, s.year, i.first_name, i.last_name
  from public.invitations i
  join public.seasons s on s.id = i.season_id
  where i.id = invitation_id and i.used_at is null;
$$;

create function public.redeem_collaborator_invitation(invitation_id uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.invitations%rowtype;
  season_owner uuid;
  caller uuid := auth.uid();
  inserted_id bigint;
begin
  if caller is null then
    raise exception 'Authentication required' using errcode = 'P0001';
  end if;

  select * into invitation from public.invitations
    where id = invitation_id and used_at is null for update;
  if not found then
    raise exception 'Invitation is unavailable' using errcode = 'P0001';
  end if;

  -- Keep the inviter's ownership stable until the membership is recorded.
  select profile into season_owner from public.seasons
    where id = invitation.season_id for share;
  if not found or season_owner = caller then
    raise exception 'Cannot redeem invitation for this season' using errcode = 'P0001';
  end if;

  insert into public.season_collaborators (season_id, profile_id, invited_by)
    values (invitation.season_id, caller, season_owner)
    on conflict (season_id, profile_id) do nothing
    returning id into inserted_id;
  if inserted_id is null then
    raise exception 'Already a collaborator' using errcode = 'P0001';
  end if;

  update public.invitations set used_at = now(), used_by = caller where id = invitation.id;
  return invitation.season_id;
end;
$$;

revoke all on function public.get_collaborator_invitation(uuid) from public, anon, authenticated;
revoke all on function public.redeem_collaborator_invitation(uuid) from public, anon, authenticated;
grant execute on function public.get_collaborator_invitation(uuid) to anon, authenticated;
grant execute on function public.redeem_collaborator_invitation(uuid) to authenticated;
