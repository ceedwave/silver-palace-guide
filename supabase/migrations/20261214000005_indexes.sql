-- =============================================================
-- 0005. 핵심 인덱스 (docs/db_schema.md §6.1)
-- =============================================================

create index idx_characters_filter      on public.characters (status, element, role, identity);
create index idx_characters_aliases     on public.characters using gin (aliases);
create index idx_motives_identity       on public.motives (status, identity, rarity);
create index idx_party_presets_status   on public.party_presets (status, tier_type);
create index idx_redeem_codes_active    on public.redeem_codes (is_active, expires_at);
create index idx_user_party_builds_share on public.user_party_builds (share_code) where is_public = true;
create index idx_story_cases_order      on public.story_cases (status, case_type, sort_order);
create index idx_story_nodes_case       on public.story_nodes (case_id, parent_node_id, sort_order);
create index idx_story_clues_case       on public.story_clues (case_id, clue_type, sort_order);
create index idx_user_story_nodes_case  on public.user_story_node_states (user_id, case_id);
create index idx_user_clues_case        on public.user_clue_states (user_id, case_id);
create index idx_user_custom_cases_user on public.user_custom_cases (user_id, updated_at desc);
