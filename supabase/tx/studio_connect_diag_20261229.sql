-- 29 Dec 2026: read-only look at why the Connect page's first call fails for a person who already had links.
-- Prints no ids, names or contents: only which step answers and how big things are.
create or replace function pg_temp.diag() returns text language plpgsql as $f$
declare u uuid; r text := ''; n bigint; j jsonb;
begin
  select uid into u from public.studio_connect_links order by created_at limit 1;
  if u is null then return 'no links at all'; end if;
  begin j := to_jsonb(public.studio_connect_state(u)); r := r || 'state ok keys=' || (select string_agg(k, ',') from jsonb_object_keys(j) k) || '; ';
  exception when others then r := r || 'state ERR ' || sqlstate || ' ' || sqlerrm || '; '; end;
  begin j := to_jsonb(public.studio_connect_links_list(u)); r := r || 'links ok n=' || jsonb_array_length(j) || '; ';
  exception when others then r := r || 'links ERR ' || sqlstate || ' ' || sqlerrm || '; '; end;
  begin j := to_jsonb(public.studio_connect_ask_mine(u)); r := r || 'asks ok type=' || jsonb_typeof(j) || '; ';
  exception when others then r := r || 'asks ERR ' || sqlstate || ' ' || sqlerrm || '; '; end;
  begin select count(*) into n from public.studio_cards_full; r := r || 'cards_full=' || n || '; ';
  exception when others then r := r || 'cards_full ERR ' || sqlerrm || '; '; end;
  begin select coalesce(max(octet_length(doc::text)), 0) into n from public.studio_accounts where user_id = u; r := r || 'doc_bytes=' || n || '; ';
  exception when others then r := r || 'doc ERR ' || sqlerrm || '; '; end;
  begin select count(*) into n from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = 'studio_connect_state'; r := r || 'state_overloads=' || n || '; ';
  exception when others then r := r || 'proc ERR; '; end;
  return r;
end $f$;
select pg_temp.diag() as diag;
