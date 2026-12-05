delete from public.tx_jobs where note = 'test' or title = '@mkbhd (test)' or source = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'; select count(*) as jobs_left from public.tx_jobs;
