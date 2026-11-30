-- 30 Nov 2026 (Emmanuel: "I should be able to write my grandma, great-grandma, and ... great-great-grandma"):
-- three more relations in the Tree of Life. Nothing else changes (rules, keepers and the release stay as in life_tree_20261129.sql).
alter table public.life_tree drop constraint if exists life_tree_rel_check;
alter table public.life_tree add constraint life_tree_rel_check check (rel in ('parent','child','sibling','partner','grandparent','grandchild','aunt_uncle','cousin','niece_nephew','other_family','friend','great_grandparent','great_great_grandparent','great_grandchild'));
