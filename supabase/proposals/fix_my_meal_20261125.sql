-- 25 Nov 2026 (Emmanuel: "sometimes it does it wrong, and then it gives us an option to just talk to the AI and tell it how we prepared it,
-- and then it changes the verdict, the stats, and fills it in accordingly"). The author of a meal photo in the chat may correct it after
-- it was shared: the dish name and spike label in the body's #fragment, the caption, and the meal details (messages.meal). The picture
-- (the link before '#') and the 🍽 mark never change, and nobody can change anyone else's message.
create or replace function public.fix_my_meal(msg_id text, new_body text, new_meal jsonb)
returns boolean language plpgsql security definer set search_path to '' as $$
declare old text; mark constant text := U&'\+01F37D' || ' ';
begin
  select body into old from public.messages where id = msg_id and user_id = (select auth.uid());
  if old is null then raise exception 'not allowed' using errcode = '42501'; end if;
  if new_body is null or length(new_body) > 600 then raise exception 'bad body' using errcode = '22023'; end if;
  if new_meal is not null and (jsonb_typeof(new_meal) <> 'object' or length(new_meal::text) > 8000) then raise exception 'bad meal' using errcode = '22023'; end if;
  if left(old, 2) <> mark or left(new_body, 2) <> mark
     or split_part(split_part(old, ' ', 2), '#', 1) = ''
     or split_part(split_part(old, ' ', 2), '#', 1) <> split_part(split_part(new_body, ' ', 2), '#', 1) then
    raise exception 'only the meal may change' using errcode = '22023';
  end if;
  update public.messages set body = new_body, meal = coalesce(new_meal, meal) where id = msg_id and user_id = (select auth.uid());
  return true;
end $$;
revoke all on function public.fix_my_meal(text, text, jsonb) from public, anon;
grant execute on function public.fix_my_meal(text, text, jsonb) to authenticated;
notify pgrst, 'reload schema';
