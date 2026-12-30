-- Businesses waiting for sign-ups to open.
create table if not exists waitlist (
  id text primary key,
  email text not null unique,
  business text not null,
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
