-- The sample posts all went out at the same hour, so the demo had no times to compare.
with hours (id, hour) as (
  values ('pst_latte', 13), ('pst_pastry', 13), ('pst_beans', 17), ('pst_review', 17), ('pst_hours', 22), ('pst_wholesale', 22)
)
update posts p
set published_at = date_trunc('day', p.published_at at time zone 'UTC') at time zone 'UTC' + hours.hour * interval '1 hour',
    scheduled_at = date_trunc('day', p.published_at at time zone 'UTC') at time zone 'UTC' + hours.hour * interval '1 hour'
from hours
where p.id = hours.id and p.business_id = 'biz_harbor' and p.status = 'published' and p.published_at is not null;

update post_targets t
set published_at = p.published_at
from posts p
where p.id = t.post_id and p.business_id = 'biz_harbor' and t.status = 'published'
  and p.id in ('pst_latte', 'pst_pastry', 'pst_beans', 'pst_review', 'pst_hours', 'pst_wholesale');
