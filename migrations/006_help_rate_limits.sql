create table if not exists help_hits (
  id text primary key,
  client_key text not null,
  created_at timestamptz not null default now()
);

create index if not exists help_hits_key_idx on help_hits (client_key, created_at);
