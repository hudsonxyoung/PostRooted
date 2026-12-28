alter table businesses add column if not exists physical_address text;
alter table businesses add column if not exists email_from_name text;
alter table businesses add column if not exists brand_color text not null default '#1f6b4a';

create table if not exists email_contacts (
  id text primary key,
  business_id text not null references businesses(id),
  email text not null,
  first_name text,
  last_name text,
  status text not null default 'subscribed',
  consent_source text,
  consented_at timestamptz,
  created_at timestamptz not null default now(),
  unique (business_id, email)
);

create table if not exists email_lists (
  id text primary key,
  business_id text not null references businesses(id),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists email_list_members (
  list_id text not null references email_lists(id),
  contact_id text not null references email_contacts(id),
  business_id text not null references businesses(id),
  primary key (list_id, contact_id)
);

create table if not exists email_tags (
  id text primary key,
  business_id text not null references businesses(id),
  name text not null,
  unique (business_id, name)
);

create table if not exists email_contact_tags (
  contact_id text not null references email_contacts(id),
  tag_id text not null references email_tags(id),
  business_id text not null references businesses(id),
  primary key (contact_id, tag_id)
);

create table if not exists email_suppressions (
  id text primary key,
  business_id text not null references businesses(id),
  email text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (business_id, email)
);

create table if not exists email_campaigns (
  id text primary key,
  business_id text not null references businesses(id),
  name text not null,
  subject text not null,
  preheader text,
  from_name text not null,
  reply_to text,
  list_id text references email_lists(id),
  tag_id text references email_tags(id),
  html text not null,
  status text not null default 'draft',
  scheduled_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists email_sends (
  id text primary key,
  campaign_id text not null references email_campaigns(id),
  business_id text not null references businesses(id),
  contact_id text not null references email_contacts(id),
  email text not null,
  status text not null default 'queued',
  provider_id text,
  error text,
  attempts integer not null default 0,
  sent_at timestamptz,
  delivered_at timestamptz,
  opened_at timestamptz,
  clicked_at timestamptz,
  unsubscribed_at timestamptz,
  unique (campaign_id, contact_id)
);

create table if not exists email_events (
  id text primary key,
  business_id text not null references businesses(id),
  campaign_id text,
  send_id text,
  kind text not null,
  detail text,
  created_at timestamptz not null default now()
);

create table if not exists email_domains (
  business_id text primary key references businesses(id),
  domain text not null,
  status text not null default 'pending',
  provider_id text,
  records_json text not null default '[]',
  updated_at timestamptz not null default now()
);

create table if not exists email_usage (
  business_id text not null references businesses(id),
  month text not null,
  sent integer not null default 0,
  primary key (business_id, month)
);

create index if not exists email_contacts_business_idx on email_contacts (business_id, status);
create index if not exists email_sends_campaign_idx on email_sends (campaign_id, status);
create index if not exists email_campaigns_due_idx on email_campaigns (status, scheduled_at);
create index if not exists email_events_campaign_idx on email_events (campaign_id, kind);
