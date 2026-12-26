alter table users add column if not exists is_demo boolean not null default false;
alter table businesses add column if not exists is_demo boolean not null default false;
alter table businesses add column if not exists demo_reset_at timestamptz;
