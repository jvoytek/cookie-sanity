alter table public.seasons
  add column publish_booth_sale_sign_ups boolean not null default false;

alter table public.booth_sales
  add column max_sellers integer,
  add constraint booth_sales_max_sellers_check check (max_sellers >= 0);

-- Only these narrowly scoped functions may modify booth signups anonymously.
revoke update on public.booth_sales from anon, public;

create or replace function public.booth_signup_has_no_recorded_sales(p_cookies_sold jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  quantity text;
  total numeric := 0;
begin
  if p_cookies_sold is null then return true; end if;
  if jsonb_typeof(p_cookies_sold) <> 'object' then return false; end if;
  for quantity in select value from jsonb_each_text(p_cookies_sold) loop
    total := total + coalesce(nullif(quantity, '')::numeric, 0);
  end loop;
  return total = 0;
exception when invalid_text_representation or numeric_value_out_of_range then
  return false;
end;
$$;
revoke all on function public.booth_signup_has_no_recorded_sales(jsonb) from public;

create or replace function public.get_public_booth_signup(p_season bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  perform 1 from public.seasons
    where id = p_season and publish_booth_sale_sign_ups for share;
  if not found then
    raise exception 'Booth signups are not published' using errcode = 'P0001';
  end if;

  select jsonb_build_object(
    'sellers', coalesce((
      select jsonb_agg(jsonb_build_object(
                         'id', s.id, 'first_name', s.first_name,
                         'preferred_name', s.preferred_name,
                         'last_initial', left(s.last_name, 1))
                       order by s.first_name, s.id)
      from public.sellers s where s.season = p_season
    ), '[]'::jsonb),
    'booths', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id, 'sale_date', b.sale_date, 'start_time', b.start_time,
        'end_time', b.end_time, 'location', b.location,
        'scouts_attending', coalesce((
          select jsonb_agg(to_jsonb(visible.id) order by visible.first_position)
          from (
            select s.id, min(a.ordinality) as first_position
            from jsonb_array_elements(
              case when jsonb_typeof(b.scouts_attending) = 'array'
                then b.scouts_attending else '[]'::jsonb end
            ) with ordinality as a(value, ordinality)
            join public.sellers s on s.season = p_season
              and a.value = to_jsonb(s.id)
            group by s.id
          ) visible
        ), '[]'::jsonb),
        'max_sellers', b.max_sellers
      ) order by b.sale_date, b.start_time, b.id)
      from public.booth_sales b
      where b.season = p_season and (b.status is null or b.status = 'committed')
        and b.sale_date >= (now() at time zone 'UTC')::date
        and public.booth_signup_has_no_recorded_sales(b.cookies_sold)
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

create or replace function public.save_public_booth_signups(
  p_season bigint, p_seller bigint, p_booth_ids bigint[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  booth record;
  attending jsonb;
  found_count integer := 0;
begin
  -- Keep publication and seller membership stable until the transaction ends.
  perform 1 from public.seasons
    where id = p_season and publish_booth_sale_sign_ups for share;
  if not found then
    raise exception 'Booth signups are not published' using errcode = 'P0001';
  end if;
  perform 1 from public.sellers
    where id = p_seller and season = p_season for share;
  if not found then
    raise exception 'Seller does not belong to this season' using errcode = 'P0001';
  end if;
  if p_booth_ids is null or array_position(p_booth_ids, null) is not null
    or cardinality(p_booth_ids) <> (select count(distinct id) from unnest(p_booth_ids) as ids(id))
  then
    raise exception 'Invalid or duplicate booth IDs' using errcode = 'P0001';
  end if;

  -- Lock in ID order so overlapping submissions cannot deadlock or overfill.
  for booth in
    select b.id, b.scouts_attending, b.max_sellers
    from public.booth_sales b
    where b.id = any(p_booth_ids) and b.season = p_season
      and (b.status is null or b.status = 'committed')
      and b.sale_date >= (now() at time zone 'UTC')::date
      and public.booth_signup_has_no_recorded_sales(b.cookies_sold)
    order by b.id for update
  loop
    found_count := found_count + 1;
    attending := coalesce(booth.scouts_attending, '[]'::jsonb);
    if attending = '{}'::jsonb then
      attending := '[]'::jsonb;
    end if;
    if jsonb_typeof(attending) <> 'array' then
      raise exception 'Invalid booth attendance data' using errcode = 'P0001';
    end if;
    select coalesce(jsonb_agg(to_jsonb(valid.id) order by valid.first_position), '[]'::jsonb)
    into attending
    from (
      select s.id, min(a.ordinality) as first_position
      from jsonb_array_elements(attending) with ordinality as a(value, ordinality)
      join public.sellers s on s.season = p_season and a.value = to_jsonb(s.id)
      group by s.id
    ) valid;
    if not attending @> jsonb_build_array(p_seller) then
      if booth.max_sellers is not null and jsonb_array_length(attending) >= booth.max_sellers then
        raise exception 'Booth is full' using errcode = 'P0001';
      end if;
      attending := attending || jsonb_build_array(p_seller);
    end if;
    if booth.scouts_attending is distinct from attending then
      update public.booth_sales set scouts_attending = attending where id = booth.id;
    end if;
  end loop;
  if found_count <> cardinality(p_booth_ids) then
    raise exception 'Invalid or unavailable booth' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.get_public_booth_signup(bigint) from public;
revoke all on function public.save_public_booth_signups(bigint, bigint, bigint[]) from public;
grant execute on function public.get_public_booth_signup(bigint) to anon, authenticated;
grant execute on function public.save_public_booth_signups(bigint, bigint, bigint[]) to anon, authenticated;
