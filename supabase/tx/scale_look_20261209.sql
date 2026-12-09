-- Read only, counts only (the deploy log is public): how heavy is the Community's start (index.html start(): up to 2,000 profiles,
-- 10,000 likes, 10,000 reactions)? Sizes in KB.
select (select count(*) from public.profiles where name <> '') as profiles_named,
       (select count(*) from public.profiles where avatar like 'data:%') as avatars_inline,
       (select coalesce(sum(length(avatar)), 0) / 1024 from public.profiles where name <> '') as avatar_kb,
       (select coalesce(sum(length(avatar)), 0) / 1024 from public.profiles where avatar like 'data:%') as inline_avatar_kb,
       (select count(*) from public.post_likes) as likes,
       (select count(*) from public.reactions) as reactions,
       (select count(*) from public.profiles where updated_at > now() - interval '1 day') as profiles_written_today;
