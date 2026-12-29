create table if not exists owner_requests (
  id text primary key,
  reply_key text not null unique,
  question text not null,
  source text not null,
  reply_email text,
  reply_verified boolean not null default false,
  created_at timestamptz not null default now(),
  notified_at timestamptz
);

create index if not exists owner_requests_pending_idx on owner_requests (created_at) where notified_at is null;
