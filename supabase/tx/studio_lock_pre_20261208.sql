-- Read only, before the lock switch SQL: what is live right now. Yes/no answers only (the deploy log is public).
select position('members_only' in pg_get_functiondef('public.ai_take(text,text,int,int)'::regprocedure)) > 0 as limiter_refused_non_members,
       exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name = 'is_anonymous') as guests_are_marked,
       to_regclass('public.studio_settings') is not null as switch_already_there;
