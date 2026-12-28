create table if not exists cloud_import_jobs (
  id text primary key,
  business_id text not null references businesses(id),
  status text not null default 'running',
  received bigint not null default 0,
  total bigint not null default 0,
  media_ids text,
  warnings text,
  error text,
  created_at timestamptz not null default now()
);
