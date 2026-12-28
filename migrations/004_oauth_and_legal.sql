alter table social_accounts add column if not exists refresh_token text;
alter table social_accounts add column if not exists token_expires_at timestamptz;
alter table social_accounts add column if not exists provider_user_id text;

create table if not exists app_keys (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

create table if not exists oauth_states (
  state text primary key,
  business_id text not null references businesses(id),
  user_id text not null references users(id),
  platform text not null,
  code_verifier text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists oauth_pending (
  id text primary key,
  business_id text not null references businesses(id),
  user_id text not null references users(id),
  platform text not null,
  payload text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists data_deletion_requests (
  confirmation_code text primary key,
  provider_user_id text not null,
  status text not null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
