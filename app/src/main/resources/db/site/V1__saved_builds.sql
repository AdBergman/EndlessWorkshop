CREATE TABLE tech_build (
    id         INTEGER PRIMARY KEY,
    uuid       TEXT NOT NULL UNIQUE,
    name       TEXT NOT NULL,
    faction    TEXT NOT NULL,
    created_at TEXT NOT NULL
) STRICT;

CREATE TABLE tech_build_technology (
    build_id       INTEGER NOT NULL REFERENCES tech_build (id) ON DELETE CASCADE,
    position       INTEGER NOT NULL,
    technology_key TEXT NOT NULL,
    PRIMARY KEY (build_id, position)
) STRICT, WITHOUT ROWID;

CREATE INDEX tech_build_by_day ON tech_build (created_at);
