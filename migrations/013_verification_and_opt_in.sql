alter table users add column if not exists email_verified_at timestamptz;
update users set email_verified_at = coalesce(email_verified_at, now()) where email_verified_at is null;

create table if not exists email_verify_tokens (
  token_hash text primary key,
  user_id text not null references users(id),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table email_contacts add column if not exists confirm_token_hash text;
