alter table posts add column if not exists media_ids text;
alter table posts add column if not exists cover_media_id text;
alter table posts add column if not exists trim_start integer;
alter table posts add column if not exists trim_end integer;
