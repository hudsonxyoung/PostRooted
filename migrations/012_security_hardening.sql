create table if not exists stripe_events (
  id text primary key,
  received_at timestamptz not null default now()
);

alter table businesses add column if not exists email_verified_at timestamptz;
