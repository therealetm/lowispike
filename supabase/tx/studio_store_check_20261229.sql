-- 29 Dec 2026: read only. What the private store of the assistant's files takes (no names, no files).
select json_build_object('public', public, 'limit_mb', round(file_size_limit / 1048576.0), 'takes', allowed_mime_types) as result from storage.buckets where id = 'studio-assistant';
