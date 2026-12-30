-- The sample workspace gets a plain name. Only the sample business is changed.
update businesses set name = 'Sample Coffee Shop', website = 'https://example.com',
  email_from_name = case when email_from_name = 'Harbor & Pine' then 'Sample Coffee Shop' else email_from_name end,
  physical_address = replace(physical_address, '18 Harbor Street', '18 Main Street')
where id = 'biz_harbor';
update businesses set slug = 'sample-coffee-shop'
where id = 'biz_harbor' and not exists (select 1 from businesses where slug = 'sample-coffee-shop');

update social_accounts set display_name = 'Sample Coffee Shop',
  handle = case when platform = 'google' then 'Sample Coffee Shop' else 'samplecoffeeshop' end
where business_id = 'biz_harbor' and handle ilike '%harbor%';
update bio_pages set headline = 'Sample Coffee Shop' where business_id = 'biz_harbor' and headline like 'Harbor & Pine%';
update link_clicks set referrer = 'https://postrooted.local/b/sample-coffee-shop'
where business_id = 'biz_harbor' and referrer like '%/b/harbor-pine';
update users set name = 'Sample author' where id = 'usr_demo_author';

update email_contacts set email = replace(email, '@harborandpine.example', '@samplecoffee.example') where business_id = 'biz_harbor';
update email_sends set email = replace(email, '@harborandpine.example', '@samplecoffee.example') where business_id = 'biz_harbor';
update email_suppressions set email = replace(email, '@harborandpine.example', '@samplecoffee.example') where business_id = 'biz_harbor';
update email_campaigns set subject = replace(subject, 'Harbor & Pine', 'Sample Coffee Shop'),
  from_name = replace(from_name, 'Harbor & Pine', 'Sample Coffee Shop'),
  reply_to = replace(reply_to, '@harborandpine.example', '@samplecoffee.example')
where business_id = 'biz_harbor';
update email_domains set domain = 'samplecoffee.example', records_json = replace(records_json::text, 'harborandpine', 'samplecoffee')
where business_id = 'biz_harbor' and domain = 'harborandpine.example';
