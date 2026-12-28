create table if not exists conversion_goals (
  id text primary key,
  business_id text not null references businesses(id),
  name text not null,
  kind text not null,
  value_cents integer not null default 0,
  created_at timestamptz not null default now(),
  unique (business_id, name)
);

alter table conversions add column if not exists goal_id text;
alter table conversions add column if not exists post_id text;
alter table conversions add column if not exists campaign_id text;
alter table conversions add column if not exists account_id text;
alter table conversions add column if not exists platform text;
alter table conversions add column if not exists entry text not null default 'pixel';

create index if not exists conversions_goal_idx on conversions (business_id, goal);
create index if not exists conversion_goals_business_idx on conversion_goals (business_id);
