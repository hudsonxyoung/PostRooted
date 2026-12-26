alter table users add column if not exists credentials_rotated_at timestamptz;
alter table businesses add column if not exists secrets_rotated_at timestamptz;
