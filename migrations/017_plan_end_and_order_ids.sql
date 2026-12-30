-- When a canceled plan runs out, so Billing can show it.
alter table businesses add column if not exists plan_ends_at timestamptz;

-- The shop's own order number. The same order can only count once per goal.
alter table conversions add column if not exists order_id text;
create unique index if not exists conversions_order_idx on conversions (business_id, goal, order_id) where order_id is not null;
