create table if not exists users (
  id text primary key,
  email text not null unique,
  name text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id text primary key,
  user_id text not null references users(id),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists businesses (
  id text primary key,
  name text not null,
  slug text not null unique,
  website text,
  timezone text not null default 'America/New_York',
  plan text,
  plan_status text not null default 'none',
  stripe_customer_id text,
  stripe_subscription_id text,
  conversion_key text not null,
  report_token text not null,
  created_at timestamptz not null default now()
);

create table if not exists memberships (
  business_id text not null references businesses(id),
  user_id text not null references users(id),
  role text not null,
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);

create table if not exists invites (
  id text primary key,
  business_id text not null references businesses(id),
  email text not null,
  role text not null,
  token text not null unique,
  invited_by text references users(id),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists social_accounts (
  id text primary key,
  business_id text not null references businesses(id),
  platform text not null,
  handle text not null,
  display_name text not null,
  mode text not null default 'mock',
  status text not null default 'connected',
  external_id text,
  access_token text,
  followers integer not null default 0,
  connected_at timestamptz not null default now(),
  unique (business_id, platform)
);

create table if not exists media_assets (
  id text primary key,
  business_id text not null references businesses(id),
  filename text not null,
  mime text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists posts (
  id text primary key,
  business_id text not null references businesses(id),
  author_id text references users(id),
  caption text not null,
  brief text,
  media_id text references media_assets(id),
  media_kind text not null default 'none',
  scheduled_at timestamptz,
  status text not null,
  created_at timestamptz not null default now(),
  published_at timestamptz
);

create table if not exists post_targets (
  id text primary key,
  post_id text not null references posts(id),
  business_id text not null references businesses(id),
  platform text not null,
  social_account_id text references social_accounts(id),
  status text not null,
  remote_id text,
  remote_url text,
  error text,
  published_at timestamptz
);

create table if not exists post_metrics (
  id text primary key,
  post_target_id text not null references post_targets(id),
  business_id text not null references businesses(id),
  captured_at timestamptz not null default now(),
  likes integer not null default 0,
  comments integer not null default 0,
  shares integer not null default 0,
  saves integer not null default 0,
  reach integer not null default 0,
  impressions integer not null default 0,
  views integer not null default 0,
  interactions integer not null default 0
);

create table if not exists follower_snapshots (
  id text primary key,
  social_account_id text not null references social_accounts(id),
  business_id text not null references businesses(id),
  captured_on date not null,
  followers integer not null,
  unique (social_account_id, captured_on)
);

create table if not exists short_links (
  id text primary key,
  business_id text not null references businesses(id),
  code text not null unique,
  destination_url text not null,
  label text not null,
  post_id text references posts(id),
  source text not null default 'manual',
  created_at timestamptz not null default now()
);

create table if not exists link_clicks (
  id text primary key,
  link_id text not null references short_links(id),
  business_id text not null references businesses(id),
  source text not null,
  post_id text,
  clicked_at timestamptz not null default now(),
  user_agent text,
  referrer text
);

create table if not exists bio_pages (
  business_id text primary key references businesses(id),
  headline text not null,
  bio text not null,
  accent text not null default '#1f6b4a'
);

create table if not exists bio_links (
  id text primary key,
  business_id text not null references businesses(id),
  link_id text not null references short_links(id),
  label text not null,
  sort_order integer not null default 0
);

create table if not exists conversions (
  id text primary key,
  business_id text not null references businesses(id),
  link_id text references short_links(id),
  click_id text,
  goal text not null,
  value_cents integer not null default 0,
  source text,
  created_at timestamptz not null default now()
);

create table if not exists jobs (
  id text primary key,
  kind text not null,
  payload text not null default '{}',
  run_at timestamptz not null,
  status text not null default 'queued',
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now()
);

create index if not exists posts_business_schedule_idx on posts (business_id, scheduled_at);
create index if not exists posts_status_schedule_idx on posts (status, scheduled_at);
create index if not exists post_targets_post_idx on post_targets (post_id);
create index if not exists link_clicks_link_idx on link_clicks (link_id, clicked_at);
create index if not exists conversions_business_idx on conversions (business_id, created_at);
create index if not exists sessions_user_idx on sessions (user_id);
