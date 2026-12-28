alter table social_accounts drop constraint if exists social_accounts_business_id_platform_key;
create unique index if not exists social_accounts_business_platform_handle
  on social_accounts (business_id, platform, handle);

alter table businesses add column if not exists report_emailed_on date;
alter table posts add column if not exists approval_note text;

update businesses set plan = 'pro' where id = 'biz_harbor';
