-- site.sqlite: the site's database on its own server (step A of leaving Neon Postgres).
--
-- One fresh schema in place of the Postgres/Flyway history under db/migration. It holds the same
-- tables and columns as the Flyway-migrated database (PostgresToSqliteCopyTest pins this: a copy
-- of the migrated H2 dev database must leave nothing out), so the one-time copy
-- (ewshop.app.sitedb.PostgresToSqliteCopy) moves every row unchanged and the JSON imports keep working.
--
-- SQLite notes:
-- - "INTEGER PRIMARY KEY AUTOINCREMENT" is SQLite's identity column; ids are never reused, as in Postgres.
-- - Booleans are stored as 0/1; UUIDs as 36-character text; timestamps as text (date_class=TEXT in the URL).
-- - Foreign keys are enforced only with foreign_keys=true in the connection URL.
-- New changes go into new V<n>__*.sql files in this folder; never edit this file once deployed.

CREATE TABLE codex
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    export_kind VARCHAR(80) NOT NULL,
    entry_key VARCHAR(220) NOT NULL,
    display_name VARCHAR(400) NOT NULL,
    category VARCHAR(160),
    source_kind VARCHAR(160),
    facts_json TEXT,
    sections_json TEXT,
    svg_icon_source VARCHAR(120),
    svg_icon_key VARCHAR(300)
);

CREATE UNIQUE INDEX uq_codex_kind_key ON codex (export_kind, entry_key);

CREATE TABLE codex_description_lines
(
    codex_id BIGINT NOT NULL,
    line_index INTEGER NOT NULL,
    line VARCHAR(800) NOT NULL,
    PRIMARY KEY (codex_id, line_index),
    CONSTRAINT fk_codex_description_lines_codex FOREIGN KEY (codex_id) REFERENCES codex (id) ON DELETE CASCADE
);

CREATE INDEX idx_codex_description_lines_codex_id ON codex_description_lines (codex_id);

CREATE TABLE codex_public_context_keys
(
    codex_id BIGINT NOT NULL,
    context_index INTEGER NOT NULL,
    context_key VARCHAR(220) NOT NULL,
    PRIMARY KEY (codex_id, context_index),
    CONSTRAINT fk_codex_public_context_keys_codex FOREIGN KEY (codex_id) REFERENCES codex (id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX uq_codex_public_context_keys_key ON codex_public_context_keys (codex_id, context_key);
CREATE INDEX idx_codex_public_context_keys_codex_id ON codex_public_context_keys (codex_id);
CREATE INDEX idx_codex_public_context_keys_context_key ON codex_public_context_keys (context_key);

CREATE TABLE codex_reference_keys
(
    codex_id BIGINT NOT NULL,
    ref_index INTEGER NOT NULL,
    ref_key VARCHAR(220) NOT NULL,
    PRIMARY KEY (codex_id, ref_index),
    CONSTRAINT fk_codex_reference_keys_codex FOREIGN KEY (codex_id) REFERENCES codex (id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX uq_codex_reference_keys_key ON codex_reference_keys (codex_id, ref_key);
CREATE INDEX idx_codex_reference_keys_codex_id ON codex_reference_keys (codex_id);
CREATE INDEX idx_codex_reference_keys_ref_key ON codex_reference_keys (ref_key);

CREATE TABLE districts
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    district_key VARCHAR(220) NOT NULL,
    display_name VARCHAR(400) NOT NULL,
    category VARCHAR(200),
    unlock_technology_keys TEXT,
    level_up_target_district_key VARCHAR(255),
    level_up_required_adjacent_district_count INTEGER,
    placement_neighbour_operator VARCHAR(120),
    placement_neighbour_territory_constraint VARCHAR(120),
    placement_neighbour_ignore_cliff BOOLEAN,
    tier INTEGER,
    constructible_level INTEGER,
    construction_cost TEXT,
    descriptor_keys TEXT,
    reference_keys TEXT,
    is_faction_specific BOOLEAN,
    is_variant BOOLEAN,
    is_player_facing BOOLEAN,
    level_up_valid_neighbour_descriptor_keys TEXT,
    level_up_valid_neighbour_ui_mapper_key VARCHAR(255),
    level_up_required_faction_trait_keys TEXT,
    placement_terrain_constraint VARCHAR(120),
    placement_terrain_type_keys TEXT,
    placement_terrain_can_build_on_wasteland BOOLEAN,
    placement_terrain_can_build_on_mud BOOLEAN,
    placement_river_constraint VARCHAR(120),
    placement_point_of_interest_constraint VARCHAR(120),
    placement_point_of_interest_keys TEXT,
    faction_key VARCHAR(220)
);

CREATE UNIQUE INDEX uq_district_key ON districts (district_key);

CREATE TABLE district_description_lines
(
    district_id BIGINT NOT NULL,
    line_index INTEGER NOT NULL,
    line VARCHAR(800) NOT NULL,
    PRIMARY KEY (district_id, line_index),
    CONSTRAINT fk_district_description_lines_district FOREIGN KEY (district_id) REFERENCES districts (id) ON DELETE CASCADE
);

CREATE INDEX idx_district_description_lines_district_id ON district_description_lines (district_id);

CREATE TABLE factions
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    faction_key VARCHAR(255) NOT NULL,
    public_display_name VARCHAR(255) NOT NULL,
    lore TEXT,
    faction_kind VARCHAR(120),
    affinity_key VARCHAR(255),
    affinity_type VARCHAR(120),
    trait_keys TEXT,
    population_keys TEXT,
    unit_keys TEXT,
    base_unit_keys TEXT,
    hero_keys TEXT,
    gated_technology_keys TEXT,
    starting_faction_quest_key VARCHAR(255),
    specific_quest_keys TEXT,
    protectorate_trait_keys TEXT
);

CREATE UNIQUE INDEX uq_factions_faction_key ON factions (faction_key);
CREATE INDEX ix_factions_faction_key ON factions (faction_key);

CREATE TABLE hero_skill_defaults
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hero_key VARCHAR(255) NOT NULL,
    default_skill_keys TEXT,
    reference_keys TEXT,
    faction_key VARCHAR(255),
    class_key VARCHAR(255)
);

CREATE UNIQUE INDEX uq_hero_skill_defaults_hero_key ON hero_skill_defaults (hero_key);
CREATE INDEX ix_hero_skill_defaults_hero_key ON hero_skill_defaults (hero_key);

CREATE TABLE hero_skill_tiers
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tier_placement_key VARCHAR(255) NOT NULL,
    tier_key VARCHAR(255),
    tree_key VARCHAR(255),
    tree_type VARCHAR(120),
    tier_index INTEGER,
    level_prerequisite INTEGER,
    skill_keys TEXT,
    reference_keys TEXT
);

CREATE UNIQUE INDEX uq_hero_skill_tiers_placement ON hero_skill_tiers (tier_placement_key);
CREATE INDEX ix_hero_skill_tiers_placement ON hero_skill_tiers (tier_placement_key);

CREATE TABLE hero_skill_trees
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tree_key VARCHAR(255) NOT NULL,
    tree_type VARCHAR(120),
    is_hidden BOOLEAN,
    tier_placement_keys TEXT,
    tier_keys TEXT,
    skill_keys TEXT,
    reference_keys TEXT,
    class_prerequisite_key VARCHAR(255),
    faction_prerequisite_key VARCHAR(255)
);

CREATE UNIQUE INDEX uq_hero_skill_trees_tree_key ON hero_skill_trees (tree_key);
CREATE INDEX ix_hero_skill_trees_tree_key ON hero_skill_trees (tree_key);

CREATE TABLE hero_skills
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    skill_key VARCHAR(255) NOT NULL,
    entry_key VARCHAR(255),
    kind VARCHAR(120),
    display_name VARCHAR(255),
    public_display_name VARCHAR(255),
    primary_ability_key VARCHAR(255),
    description_lines TEXT,
    resolved_display_name VARCHAR(255),
    resolved_summary_lines TEXT,
    resolved_mechanic_kind VARCHAR(120),
    resolved_mechanic_tags TEXT,
    is_obsolete BOOLEAN,
    is_active BOOLEAN,
    is_passive BOOLEAN,
    placements TEXT,
    prerequisite_skill_keys TEXT,
    inhibited_by_skill_keys TEXT,
    locked_by_skill_keys TEXT,
    effects TEXT,
    unit_ability_keys TEXT,
    battle_skill_keys TEXT,
    battle_ability_keys TEXT,
    descriptor_keys TEXT,
    unit_ability_event_keys TEXT,
    reward_per_kill_in_battle_effect_keys TEXT,
    stat_affinity_names TEXT,
    default_for_hero_keys TEXT,
    reference_keys TEXT
);

CREATE UNIQUE INDEX uq_hero_skills_skill_key ON hero_skills (skill_key);
CREATE INDEX ix_hero_skills_skill_key ON hero_skills (skill_key);

CREATE TABLE import_runs
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_key VARCHAR(80) NOT NULL,
    trigger VARCHAR(80) NOT NULL,
    status VARCHAR(80) NOT NULL,
    started_at_utc TIMESTAMP NOT NULL,
    completed_at_utc TIMESTAMP NOT NULL,
    source_label VARCHAR(260),
    profile VARCHAR(160),
    file_count INTEGER NOT NULL DEFAULT 0,
    imported_file_count INTEGER NOT NULL DEFAULT 0,
    skipped_file_count INTEGER NOT NULL DEFAULT 0,
    failed_file_count INTEGER NOT NULL DEFAULT 0,
    received_count INTEGER NOT NULL DEFAULT 0,
    inserted_count INTEGER NOT NULL DEFAULT 0,
    updated_count INTEGER NOT NULL DEFAULT 0,
    unchanged_count INTEGER NOT NULL DEFAULT 0,
    deleted_count INTEGER NOT NULL DEFAULT 0,
    failed_count INTEGER NOT NULL DEFAULT 0,
    game VARCHAR(120),
    game_version VARCHAR(120),
    exporter_version VARCHAR(120),
    exported_at_utc VARCHAR(120),
    notes TEXT
);

CREATE UNIQUE INDEX uq_import_runs_run_key ON import_runs (run_key);
CREATE INDEX idx_import_runs_completed_at ON import_runs (completed_at_utc);

CREATE TABLE import_file_results
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    import_run_id BIGINT NOT NULL,
    file_order INTEGER NOT NULL,
    folder VARCHAR(80),
    filename VARCHAR(500) NOT NULL,
    source_path_hash VARCHAR(64),
    file_sha256 VARCHAR(64),
    export_kind VARCHAR(160),
    import_kind VARCHAR(160),
    game VARCHAR(120),
    game_version VARCHAR(120),
    exporter_version VARCHAR(120),
    exported_at_utc VARCHAR(120),
    schema_version VARCHAR(160),
    status VARCHAR(80) NOT NULL,
    skip_reason VARCHAR(260),
    error_message TEXT,
    received_count INTEGER NOT NULL DEFAULT 0,
    inserted_count INTEGER NOT NULL DEFAULT 0,
    updated_count INTEGER NOT NULL DEFAULT 0,
    unchanged_count INTEGER NOT NULL DEFAULT 0,
    deleted_count INTEGER NOT NULL DEFAULT 0,
    failed_count INTEGER NOT NULL DEFAULT 0,
    duration_ms BIGINT,
    CONSTRAINT fk_import_file_results_run FOREIGN KEY (import_run_id) REFERENCES import_runs (id) ON DELETE CASCADE
);

CREATE INDEX idx_import_file_results_run ON import_file_results (import_run_id);

CREATE TABLE improvements
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    constructible_key VARCHAR(255) NOT NULL,
    display_name VARCHAR(400) NOT NULL,
    category VARCHAR(200),
    unlock_technology_keys TEXT,
    placement_neighbour_operator VARCHAR(120),
    placement_neighbour_territory_constraint VARCHAR(120),
    placement_neighbour_ignore_cliff BOOLEAN,
    placement_terrain_constraint VARCHAR(120),
    placement_terrain_type_keys TEXT,
    placement_terrain_can_build_on_wasteland BOOLEAN,
    placement_terrain_can_build_on_mud BOOLEAN,
    placement_river_constraint VARCHAR(120),
    placement_point_of_interest_constraint VARCHAR(120),
    placement_point_of_interest_keys TEXT
);

CREATE UNIQUE INDEX uq_improvement_constructible_key ON improvements (constructible_key);
CREATE INDEX ix_improvements_constructible_key ON improvements (constructible_key);

CREATE TABLE improvement_description_lines
(
    improvement_id BIGINT NOT NULL,
    line_index INTEGER NOT NULL,
    line TEXT NOT NULL,
    PRIMARY KEY (improvement_id, line_index),
    CONSTRAINT fk_improvement_desc_lines_improvement FOREIGN KEY (improvement_id) REFERENCES improvements (id) ON DELETE CASCADE
);

CREATE TABLE quest_explorer_entries
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entry_key VARCHAR(300) NOT NULL,
    title VARCHAR(500) NOT NULL,
    quest_type VARCHAR(160),
    is_mandatory BOOLEAN,
    is_key_narrative_beat BOOLEAN
);

CREATE UNIQUE INDEX uq_quest_explorer_entries_entry_key ON quest_explorer_entries (entry_key);

CREATE TABLE quest_explorer_aliases
(
    entry_id BIGINT NOT NULL,
    alias_order INTEGER NOT NULL,
    alias VARCHAR(300) NOT NULL,
    CONSTRAINT fk_quest_explorer_alias_entry FOREIGN KEY (entry_id) REFERENCES quest_explorer_entries (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_aliases_alias ON quest_explorer_aliases (alias);

CREATE TABLE quest_explorer_branches
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entry_id BIGINT NOT NULL,
    branch_row_order INTEGER,
    branch_key VARCHAR(360) NOT NULL,
    choice_key VARCHAR(300),
    label VARCHAR(500) NOT NULL,
    order_index INTEGER,
    group_key VARCHAR(300),
    group_label VARCHAR(260),
    branch_step_order INTEGER,
    parent_branch_key VARCHAR(360),
    parent_choice_key VARCHAR(300),
    choice_group_key VARCHAR(360),
    convergence_group_key VARCHAR(360),
    section_role VARCHAR(80),
    revealed_by_branch_keys TEXT,
    revealed_by_choice_keys TEXT,
    revealed_by_branch_path_alternatives TEXT,
    CONSTRAINT fk_quest_explorer_branches_entry FOREIGN KEY (entry_id) REFERENCES quest_explorer_entries (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_branches_entry ON quest_explorer_branches (entry_id);
CREATE INDEX idx_quest_explorer_branches_section_role ON quest_explorer_branches (section_role);

CREATE TABLE quest_explorer_branch_conditions
(
    branch_id BIGINT NOT NULL,
    condition_order INTEGER NOT NULL,
    condition_text TEXT NOT NULL,
    CONSTRAINT fk_quest_explorer_branch_conditions FOREIGN KEY (branch_id) REFERENCES quest_explorer_branches (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_branch_conditions_branch ON quest_explorer_branch_conditions (branch_id);

CREATE TABLE quest_explorer_branch_convergence_entries
(
    branch_id BIGINT NOT NULL,
    link_order INTEGER NOT NULL,
    entry_key VARCHAR(300) NOT NULL,
    CONSTRAINT fk_quest_explorer_branch_convergence FOREIGN KEY (branch_id) REFERENCES quest_explorer_branches (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_branch_convergence_branch ON quest_explorer_branch_convergence_entries (branch_id);

CREATE TABLE quest_explorer_branch_failure_entries
(
    branch_id BIGINT NOT NULL,
    link_order INTEGER NOT NULL,
    entry_key VARCHAR(300) NOT NULL,
    CONSTRAINT fk_quest_explorer_branch_failure FOREIGN KEY (branch_id) REFERENCES quest_explorer_branches (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_branch_failure_branch ON quest_explorer_branch_failure_entries (branch_id);

CREATE TABLE quest_explorer_branch_next_entries
(
    branch_id BIGINT NOT NULL,
    link_order INTEGER NOT NULL,
    entry_key VARCHAR(300) NOT NULL,
    CONSTRAINT fk_quest_explorer_branch_next FOREIGN KEY (branch_id) REFERENCES quest_explorer_branches (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_branch_next_branch ON quest_explorer_branch_next_entries (branch_id);

CREATE TABLE quest_explorer_branch_outcome_preview_lines
(
    branch_id BIGINT NOT NULL,
    line_order INTEGER NOT NULL,
    line TEXT NOT NULL,
    CONSTRAINT fk_quest_explorer_branch_preview FOREIGN KEY (branch_id) REFERENCES quest_explorer_branches (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_branch_preview_branch ON quest_explorer_branch_outcome_preview_lines (branch_id);

CREATE TABLE quest_explorer_branch_prerequisite_keys
(
    branch_id BIGINT NOT NULL,
    key_order INTEGER NOT NULL,
    branch_key VARCHAR(360) NOT NULL,
    PRIMARY KEY (branch_id, key_order),
    CONSTRAINT fk_quest_explorer_branch_prereq_keys FOREIGN KEY (branch_id) REFERENCES quest_explorer_branches (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_branch_prereq_keys_branch ON quest_explorer_branch_prerequisite_keys (branch_id);

CREATE TABLE quest_explorer_branch_prerequisite_path
(
    branch_id BIGINT NOT NULL,
    path_order INTEGER NOT NULL,
    branch_key VARCHAR(360) NOT NULL,
    PRIMARY KEY (branch_id, path_order),
    CONSTRAINT fk_quest_explorer_branch_prereq_path FOREIGN KEY (branch_id) REFERENCES quest_explorer_branches (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_branch_prereq_path_branch ON quest_explorer_branch_prerequisite_path (branch_id);

CREATE TABLE quest_explorer_branch_requirements
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    branch_id BIGINT NOT NULL,
    requirement_order INTEGER,
    requirement_key TEXT NOT NULL,
    kind VARCHAR(160) NOT NULL,
    display_text TEXT NOT NULL,
    polarity VARCHAR(80),
    group_label VARCHAR(160),
    group_order INTEGER,
    target_role VARCHAR(160),
    target_label VARCHAR(500),
    required_count INTEGER,
    duration_turns INTEGER,
    state VARCHAR(160),
    reference_kind VARCHAR(160),
    reference_key VARCHAR(300),
    reference_display_name VARCHAR(500),
    codex_entry_key VARCHAR(300),
    CONSTRAINT fk_quest_explorer_branch_requirements_branch FOREIGN KEY (branch_id) REFERENCES quest_explorer_branches (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_branch_requirements_branch ON quest_explorer_branch_requirements (branch_id);

CREATE TABLE quest_explorer_branch_rewards
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    branch_id BIGINT NOT NULL,
    reward_order INTEGER,
    reward_key TEXT NOT NULL,
    kind VARCHAR(160) NOT NULL,
    display_text TEXT NOT NULL,
    amount NUMERIC(18, 4),
    group_label VARCHAR(160),
    group_order INTEGER,
    formula_text TEXT,
    asset_kind VARCHAR(160),
    asset_key VARCHAR(300),
    asset_display_name VARCHAR(500),
    reference_kind VARCHAR(160),
    reference_key VARCHAR(300),
    reference_display_name VARCHAR(500),
    codex_entry_key VARCHAR(300),
    target_scope_label VARCHAR(260),
    CONSTRAINT fk_quest_explorer_branch_rewards_branch FOREIGN KEY (branch_id) REFERENCES quest_explorer_branches (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_branch_rewards_branch ON quest_explorer_branch_rewards (branch_id);

CREATE TABLE quest_explorer_entry_summary_lines
(
    entry_id BIGINT NOT NULL,
    line_order INTEGER NOT NULL,
    line TEXT NOT NULL,
    CONSTRAINT fk_quest_explorer_summary_entry FOREIGN KEY (entry_id) REFERENCES quest_explorer_entries (id) ON DELETE CASCADE
);

CREATE TABLE quest_explorer_import_metadata
(
    id BIGINT NOT NULL,
    game_version VARCHAR(80),
    exporter_version VARCHAR(80),
    exported_at_utc VARCHAR(80),
    export_kind VARCHAR(80) NOT NULL,
    schema_version VARCHAR(80) NOT NULL,
    imported_at TIMESTAMP NOT NULL,
    chapter_root_evidence_json TEXT,
    PRIMARY KEY (id)
);

CREATE TABLE quest_explorer_lore_sections
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entry_id BIGINT NOT NULL,
    section_order INTEGER,
    section_key VARCHAR(360) NOT NULL,
    phase VARCHAR(80) NOT NULL,
    choice_key VARCHAR(300),
    step_index INTEGER,
    objective_key VARCHAR(360),
    revealed_by_branch_keys TEXT,
    revealed_by_choice_keys TEXT,
    revealed_by_branch_path_alternatives TEXT,
    CONSTRAINT fk_quest_explorer_lore_sections_entry FOREIGN KEY (entry_id) REFERENCES quest_explorer_entries (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_lore_sections_entry ON quest_explorer_lore_sections (entry_id);

CREATE TABLE quest_explorer_lore_lines
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id BIGINT NOT NULL,
    line_order INTEGER,
    speaker_label VARCHAR(260),
    role VARCHAR(80) NOT NULL,
    text TEXT NOT NULL,
    CONSTRAINT fk_quest_explorer_lore_lines_section FOREIGN KEY (section_id) REFERENCES quest_explorer_lore_sections (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_lore_lines_section ON quest_explorer_lore_lines (section_id);

CREATE TABLE quest_explorer_navigation
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entry_id BIGINT NOT NULL,
    faction_key VARCHAR(260),
    faction_name VARCHAR(260),
    quest_line_key VARCHAR(260),
    quest_line_name VARCHAR(260),
    chapter INTEGER,
    chapter_label VARCHAR(160),
    step INTEGER,
    step_label VARCHAR(160),
    sequence_index INTEGER NOT NULL,
    chapter_order INTEGER,
    step_order INTEGER,
    branch_group_key VARCHAR(300),
    branch_label VARCHAR(260),
    branch_order INTEGER,
    is_branch_start BOOLEAN,
    is_branch_end BOOLEAN,
    CONSTRAINT fk_quest_explorer_navigation_entry FOREIGN KEY (entry_id) REFERENCES quest_explorer_entries (id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX uq_quest_explorer_navigation_entry ON quest_explorer_navigation (entry_id);
CREATE INDEX idx_quest_explorer_navigation_entry ON quest_explorer_navigation (entry_id);
CREATE INDEX idx_quest_explorer_navigation_sequence ON quest_explorer_navigation (sequence_index);

CREATE TABLE quest_explorer_navigation_convergence_entries
(
    navigation_id BIGINT NOT NULL,
    link_order INTEGER NOT NULL,
    entry_key VARCHAR(300) NOT NULL,
    CONSTRAINT fk_quest_explorer_nav_convergence FOREIGN KEY (navigation_id) REFERENCES quest_explorer_navigation (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_nav_convergence_navigation ON quest_explorer_navigation_convergence_entries (navigation_id);

CREATE TABLE quest_explorer_navigation_failure_entries
(
    navigation_id BIGINT NOT NULL,
    link_order INTEGER NOT NULL,
    entry_key VARCHAR(300) NOT NULL,
    CONSTRAINT fk_quest_explorer_nav_failure FOREIGN KEY (navigation_id) REFERENCES quest_explorer_navigation (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_nav_failure_navigation ON quest_explorer_navigation_failure_entries (navigation_id);

CREATE TABLE quest_explorer_navigation_next_entries
(
    navigation_id BIGINT NOT NULL,
    link_order INTEGER NOT NULL,
    entry_key VARCHAR(300) NOT NULL,
    CONSTRAINT fk_quest_explorer_nav_next FOREIGN KEY (navigation_id) REFERENCES quest_explorer_navigation (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_nav_next_navigation ON quest_explorer_navigation_next_entries (navigation_id);

CREATE TABLE quest_explorer_navigation_previous_entries
(
    navigation_id BIGINT NOT NULL,
    link_order INTEGER NOT NULL,
    entry_key VARCHAR(300) NOT NULL,
    CONSTRAINT fk_quest_explorer_nav_previous FOREIGN KEY (navigation_id) REFERENCES quest_explorer_navigation (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_nav_previous_navigation ON quest_explorer_navigation_previous_entries (navigation_id);

CREATE TABLE quest_explorer_objectives
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entry_id BIGINT NOT NULL,
    objective_order INTEGER,
    objective_key VARCHAR(360),
    text TEXT NOT NULL,
    phase VARCHAR(120),
    revealed_by_branch_keys TEXT,
    revealed_by_choice_keys TEXT,
    revealed_by_branch_path_alternatives TEXT,
    choice_key VARCHAR(300),
    CONSTRAINT fk_quest_explorer_objectives_entry FOREIGN KEY (entry_id) REFERENCES quest_explorer_entries (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_objectives_entry ON quest_explorer_objectives (entry_id);

CREATE TABLE quest_explorer_objective_requirements
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    objective_id BIGINT NOT NULL,
    requirement_order INTEGER,
    requirement_key TEXT NOT NULL,
    kind VARCHAR(160) NOT NULL,
    display_text TEXT NOT NULL,
    polarity VARCHAR(80),
    group_label VARCHAR(160),
    group_order INTEGER,
    target_role VARCHAR(160),
    target_label VARCHAR(500),
    required_count INTEGER,
    duration_turns INTEGER,
    state VARCHAR(160),
    reference_kind VARCHAR(160),
    reference_key VARCHAR(300),
    reference_display_name VARCHAR(500),
    codex_entry_key VARCHAR(300),
    CONSTRAINT fk_quest_explorer_objective_requirements_objective FOREIGN KEY (objective_id) REFERENCES quest_explorer_objectives (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_objective_requirements_objective ON quest_explorer_objective_requirements (objective_id);

CREATE TABLE quest_explorer_objective_rewards
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    objective_id BIGINT NOT NULL,
    reward_order INTEGER,
    reward_key TEXT NOT NULL,
    kind VARCHAR(160) NOT NULL,
    display_text TEXT NOT NULL,
    amount NUMERIC(18, 4),
    group_label VARCHAR(160),
    group_order INTEGER,
    formula_text TEXT,
    asset_kind VARCHAR(160),
    asset_key VARCHAR(300),
    asset_display_name VARCHAR(500),
    reference_kind VARCHAR(160),
    reference_key VARCHAR(300),
    reference_display_name VARCHAR(500),
    codex_entry_key VARCHAR(300),
    target_scope_label VARCHAR(260),
    CONSTRAINT fk_quest_explorer_objective_rewards_objective FOREIGN KEY (objective_id) REFERENCES quest_explorer_objectives (id) ON DELETE CASCADE
);

CREATE INDEX idx_quest_explorer_objective_rewards_objective ON quest_explorer_objective_rewards (objective_id);

CREATE TABLE quest_explorer_quality_warnings
(
    entry_id BIGINT NOT NULL,
    warning_order INTEGER NOT NULL,
    warning TEXT NOT NULL,
    CONSTRAINT fk_quest_explorer_quality_entry FOREIGN KEY (entry_id) REFERENCES quest_explorer_entries (id) ON DELETE CASCADE
);

CREATE TABLE rich_heroes
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    unit_key VARCHAR(255) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    faction VARCHAR(255),
    faction_key VARCHAR(255),
    is_major_faction BOOLEAN,
    hero_key VARCHAR(255),
    hero_class_key VARCHAR(255),
    origin_kind VARCHAR(120),
    origin_faction_key VARCHAR(255),
    minor_faction_key VARCHAR(255),
    unit_class_key VARCHAR(255),
    attack_skill_key VARCHAR(255),
    own_ability_keys TEXT,
    ability_keys TEXT,
    combat_ability_keys TEXT,
    tactical_ability_keys TEXT,
    passive_ability_keys TEXT,
    mechanical_ability_keys TEXT,
    class_rule_ability_keys TEXT,
    hidden_helper_ability_keys TEXT,
    default_skill_keys TEXT,
    applicable_skill_tree_keys TEXT,
    description_lines TEXT,
    reference_keys TEXT
);

CREATE UNIQUE INDEX uq_rich_heroes_unit_key ON rich_heroes (unit_key);
CREATE INDEX ix_rich_heroes_unit_key ON rich_heroes (unit_key);

CREATE TABLE shared_tech_builds
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TIMESTAMP NOT NULL,
    name VARCHAR(255),
    uuid VARCHAR(36) NOT NULL,
    faction VARCHAR(255) NOT NULL
);

CREATE UNIQUE INDEX ux_shared_tech_builds_uuid ON shared_tech_builds (uuid);

CREATE TABLE shared_tech_build_techs
(
    build_id BIGINT NOT NULL,
    tech_id VARCHAR(255),
    CONSTRAINT fk_shared_tech_build FOREIGN KEY (build_id) REFERENCES shared_tech_builds (id)
);

CREATE INDEX ix_shared_tech_build_techs_build_id ON shared_tech_build_techs (build_id);

CREATE TABLE tech
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    x_pct DOUBLE PRECISION NOT NULL,
    y_pct DOUBLE PRECISION NOT NULL,
    era INTEGER NOT NULL,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(64) NOT NULL,
    excludes_id BIGINT,
    prereq_id BIGINT,
    tech_key VARCHAR(255),
    baseline_hash VARCHAR(64),
    lore TEXT,
    hidden BOOLEAN,
    CONSTRAINT fk_tech_prereq FOREIGN KEY (prereq_id) REFERENCES tech (id),
    CONSTRAINT fk_tech_excludes FOREIGN KEY (excludes_id) REFERENCES tech (id)
);

CREATE INDEX ix_tech_tech_key ON tech (tech_key);

CREATE TABLE tech_description_lines
(
    tech_id BIGINT NOT NULL,
    line_index INTEGER NOT NULL,
    line_text VARCHAR(4000) NOT NULL,
    PRIMARY KEY (tech_id, line_index),
    CONSTRAINT fk_tech_description_lines_tech FOREIGN KEY (tech_id) REFERENCES tech (id) ON DELETE CASCADE
);

CREATE TABLE tech_exclusive_prereq_key
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tech_id BIGINT NOT NULL,
    exclusive_prereq_tech_key VARCHAR(255) NOT NULL,
    CONSTRAINT fk_tech_exclusive_prereq_key_tech FOREIGN KEY (tech_id) REFERENCES tech (id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX ux_tech_exclusive_prereq_key ON tech_exclusive_prereq_key (tech_id, exclusive_prereq_tech_key);
CREATE INDEX ix_tech_exclusive_prereq_key_exclusive_prereq_tech_key ON tech_exclusive_prereq_key (exclusive_prereq_tech_key);
CREATE INDEX ix_tech_exclusive_prereq_key_tech_id ON tech_exclusive_prereq_key (tech_id);

CREATE TABLE tech_faction
(
    tech_id BIGINT NOT NULL,
    faction VARCHAR(64) NOT NULL
);

CREATE TABLE tech_prereq_key
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tech_id BIGINT NOT NULL,
    prereq_tech_key VARCHAR(255) NOT NULL,
    CONSTRAINT fk_tech_prereq_key_tech FOREIGN KEY (tech_id) REFERENCES tech (id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX ux_tech_prereq_key ON tech_prereq_key (tech_id, prereq_tech_key);
CREATE INDEX ix_tech_prereq_key_prereq_tech_key ON tech_prereq_key (prereq_tech_key);
CREATE INDEX ix_tech_prereq_key_tech_id ON tech_prereq_key (tech_id);

CREATE TABLE tech_unlocks
(
    tech_id BIGINT NOT NULL,
    order_index INTEGER NOT NULL,
    unlock_type VARCHAR(64) NOT NULL,
    unlock_key VARCHAR(255) NOT NULL,
    unlock_category VARCHAR(64),
    fallback_description_lines VARCHAR(4000),
    PRIMARY KEY (tech_id, order_index),
    CONSTRAINT fk_tech_unlocks_tech FOREIGN KEY (tech_id) REFERENCES tech (id) ON DELETE CASCADE
);

CREATE INDEX ix_tech_unlocks_unlock_key ON tech_unlocks (unlock_key);

CREATE TABLE units
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    unit_key VARCHAR(255) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    is_hero BOOLEAN NOT NULL,
    is_chosen BOOLEAN NOT NULL,
    spawn_type VARCHAR(64),
    previous_unit_key VARCHAR(255),
    evolution_tier_index INTEGER,
    unit_class_key VARCHAR(255),
    attack_skill_key VARCHAR(255),
    art_id VARCHAR(255),
    faction VARCHAR(64),
    is_major_faction BOOLEAN NOT NULL DEFAULT 1,
    unit_class_display_name VARCHAR(255)
);

CREATE UNIQUE INDEX uq_units_unit_key ON units (unit_key);
CREATE INDEX ix_units_unit_key ON units (unit_key);

CREATE TABLE unit_abilities
(
    unit_id BIGINT NOT NULL,
    ability_index INTEGER NOT NULL,
    ability_key VARCHAR(255) NOT NULL,
    PRIMARY KEY (unit_id, ability_index),
    CONSTRAINT fk_unit_abilities_unit FOREIGN KEY (unit_id) REFERENCES units (id) ON DELETE CASCADE
);

CREATE INDEX ix_unit_abilities_unit_id ON unit_abilities (unit_id);

CREATE TABLE unit_description_lines
(
    unit_id BIGINT NOT NULL,
    line_index INTEGER NOT NULL,
    line TEXT NOT NULL,
    PRIMARY KEY (unit_id, line_index),
    CONSTRAINT fk_unit_description_lines_unit FOREIGN KEY (unit_id) REFERENCES units (id) ON DELETE CASCADE
);

CREATE INDEX ix_unit_description_lines_unit_id ON unit_description_lines (unit_id);

CREATE TABLE unit_next_evolutions
(
    unit_id BIGINT NOT NULL,
    next_index INTEGER NOT NULL,
    next_unit_key VARCHAR(255) NOT NULL,
    PRIMARY KEY (unit_id, next_index),
    CONSTRAINT fk_unit_next_evolutions_unit FOREIGN KEY (unit_id) REFERENCES units (id) ON DELETE CASCADE
);

CREATE INDEX ix_unit_next_evolutions_unit_id ON unit_next_evolutions (unit_id);

CREATE TABLE unit_veterancy_progression_lines
(
    unit_id BIGINT NOT NULL,
    line_index INTEGER NOT NULL,
    line TEXT NOT NULL,
    PRIMARY KEY (unit_id, line_index),
    CONSTRAINT fk_unit_veterancy_progression_lines_unit FOREIGN KEY (unit_id) REFERENCES units (id) ON DELETE CASCADE
);

CREATE INDEX ix_unit_veterancy_progression_lines_unit_id ON unit_veterancy_progression_lines (unit_id);

