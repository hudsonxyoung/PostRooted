alter table media_assets add column if not exists source text not null default 'upload';
alter table media_assets add column if not exists byte_size integer;
alter table media_assets add column if not exists duration_ms integer;
alter table media_assets add column if not exists width integer;
alter table media_assets add column if not exists height integer;
alter table media_assets add column if not exists thumb_mime text;
alter table media_assets add column if not exists thumb_bytes bytea;

create table if not exists cloud_connections (
  business_id text not null references businesses(id),
  provider text not null,
  access_token text not null,
  refresh_token text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (business_id, provider)
);

create table if not exists media_uploads (
  id text primary key,
  business_id text not null references businesses(id),
  filename text not null,
  mime text,
  source text not null default 'upload',
  received integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists media_upload_chunks (
  upload_id text not null references media_uploads(id),
  idx integer not null,
  bytes bytea not null,
  primary key (upload_id, idx)
);
