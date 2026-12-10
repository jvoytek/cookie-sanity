-- Run in a disposable, empty PostgreSQL database with: psql -v ON_ERROR_STOP=1 -f tests/database/public-booth-signups.sql
\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create table public.seasons (id bigint primary key);
create table public.sellers (
  id bigint primary key, season bigint not null, first_name text not null, last_name text,
  email text, preferred_name text
);
create table public.booth_sales (
  id bigint primary key, season bigint not null, sale_date date not null,
  start_time time, end_time time, location text not null, scouts_attending jsonb,
  status text, notes text, cookies_sold jsonb
);
grant update on public.booth_sales to anon;
insert into public.seasons values (1), (2);
insert into public.sellers values
  (1, 1, 'Alice', 'Private', 'alice@example.invalid', 'Al'),
  (2, 1, 'Bob', 'Private', 'bob@example.invalid', null),
  (3, 2, 'Other', 'Private', 'other@example.invalid', null);
insert into public.booth_sales (id, season, sale_date, start_time, end_time, location, scouts_attending, status, notes) values
  (10, 1, '2030-01-01', null, null, 'Store', '{}', null, 'private'),
  (11, 1, '2030-01-02', null, null, 'Store', '[2,2]', 'committed', 'private'),
  (12, 1, '2030-01-03', null, null, 'Store', null, 'archived', 'private'),
  (13, 1, '2030-01-04', null, null, 'Store', null, 'recorded', 'private'),
  (14, 2, '2030-01-05', null, null, 'Other', null, null, 'private'),
  (15, 1, '2030-01-06', null, null, 'Store', '[3, "private"]', null, 'private');
insert into public.booth_sales (id, season, sale_date, location, cookies_sold)
values (16, 1, (now() at time zone 'UTC')::date - 1, 'Past', null),
       (17, 1, (now() at time zone 'UTC')::date, 'Recorded', '{"cookie": 1}');

\ir ../../supabase/migrations/20261209210000_public_booth_signups.sql

create function public.assert_true(value boolean, message text) returns void language plpgsql as $$
begin
  if value is not true then raise exception 'Assertion failed: %', message; end if;
end $$;
create function public.expect_failure(statement text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when sqlstate 'P0001' then return;
  end;
  raise exception 'Expected failure: %', statement;
end $$;

select public.assert_true(not has_table_privilege('anon', 'public.booth_sales', 'update'), 'no anonymous update');
select public.expect_failure('select public.get_public_booth_signup(1)');
select public.expect_failure('select public.save_public_booth_signups(1, 1, array[10]::bigint[])');
update public.seasons set publish_booth_sale_sign_ups = true where id = 1;
update public.booth_sales set max_sellers = 1 where id in (10, 11, 15);

set local role anon;
select public.assert_true(
  (public.get_public_booth_signup(1)->'sellers') = '[{"id":1,"first_name":"Alice","preferred_name":"Al","last_initial":"P"},{"id":2,"first_name":"Bob","preferred_name":null,"last_initial":"P"}]'::jsonb,
  'only minimal seller labels are exposed');
select public.assert_true(jsonb_array_length(public.get_public_booth_signup(1)->'booths') = 3, 'eligible booths only');
select public.assert_true(
  (public.get_public_booth_signup(1)->'booths'->0->'scouts_attending') = '[]'::jsonb,
  'legacy empty objects are normalized');
select public.assert_true(
  (public.get_public_booth_signup(1)->'booths'->2->'scouts_attending') = '[]'::jsonb,
  'foreign IDs and arbitrary JSON are not exposed');
select public.assert_true(
  (public.get_public_booth_signup(1)->'booths'->1->'scouts_attending') = '[2]'::jsonb,
  'duplicate attendee IDs are displayed once');
select public.assert_true(
  not ((public.get_public_booth_signup(1)->'booths'->0) ? 'notes'),
  'private booth fields are not exposed');
select public.expect_failure('select public.save_public_booth_signups(1, 3, array[10]::bigint[])');
select public.expect_failure('select public.save_public_booth_signups(1, 1, array[10,10]::bigint[])');
select public.expect_failure('select public.save_public_booth_signups(1, 1, array[10,null]::bigint[])');
select public.expect_failure('select public.save_public_booth_signups(1, 1, null)');
select public.expect_failure('select public.save_public_booth_signups(1, 1, array[10,11]::bigint[])');
select public.expect_failure('select public.save_public_booth_signups(1, 1, array[10,12]::bigint[])');
select public.expect_failure('select public.save_public_booth_signups(1, 1, array[10,13]::bigint[])');
select public.expect_failure('select public.save_public_booth_signups(1, 1, array[10,14]::bigint[])');
select public.expect_failure('select public.save_public_booth_signups(1, 1, array[10,16]::bigint[])');
select public.expect_failure('select public.save_public_booth_signups(1, 1, array[10,17]::bigint[])');
select public.assert_true(
  public.get_public_booth_signup(1)->'booths'->0->'scouts_attending' = '[]'::jsonb,
  'failed multi-booth requests roll back');
select public.save_public_booth_signups(1, 1, array[]::bigint[]);
select public.save_public_booth_signups(1, 1, array[10]::bigint[]);
select public.save_public_booth_signups(1, 1, array[10]::bigint[]);
select public.assert_true(
  public.get_public_booth_signup(1)->'booths'->0->'scouts_attending' = '[1]'::jsonb,
  'retry is idempotent even at capacity');
select public.expect_failure('select public.save_public_booth_signups(1, 2, array[10]::bigint[])');
select public.save_public_booth_signups(1, 1, array[15]::bigint[]);
select public.assert_true(
  public.get_public_booth_signup(1)->'booths'->2->'scouts_attending' = '[1]'::jsonb,
  'capacity ignores the same invalid IDs omitted from the public response');
select public.expect_failure('select public.save_public_booth_signups(1, 2, array[15]::bigint[])');
reset role;
select public.assert_true(
  (select scouts_attending = '[1]'::jsonb from public.booth_sales where id = 15),
  'saving normalizes invalid IDs in stored attendance');
update public.booth_sales set max_sellers = 2 where id = 11;
set local role anon;
select public.save_public_booth_signups(1, 1, array[11]::bigint[]);
select public.assert_true(
  public.get_public_booth_signup(1)->'booths'->1->'scouts_attending' = '[2,1]'::jsonb,
  'capacity counts distinct valid attendees');
reset role;
select public.assert_true(
  (select scouts_attending = '[2,1]'::jsonb from public.booth_sales where id = 11),
  'saving normalizes duplicate IDs in stored attendance');
do $$ begin
  begin
    update public.booth_sales set max_sellers = -1 where id = 10;
    raise exception 'negative capacity accepted';
  exception when check_violation then null;
  end;
end $$;
rollback;
