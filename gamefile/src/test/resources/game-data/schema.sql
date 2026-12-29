-- The parts of Atelier's export that the site reads, with the export's own names. All rows in the other files are invented.
-- In the export, category and key are ordinary columns; here they follow from the path, so that a row is short.
CREATE TABLE manifest (name TEXT NOT NULL PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
CREATE TABLE texts (
    text_key TEXT NOT NULL PRIMARY KEY,
    text TEXT,
    unfinished INTEGER NOT NULL DEFAULT 0,
    ordinal INTEGER NOT NULL DEFAULT 0);
CREATE TABLE tokens (token TEXT NOT NULL PRIMARY KEY, print TEXT NOT NULL, word TEXT, forms TEXT NOT NULL);
CREATE TABLE records (
    path TEXT NOT NULL PRIMARY KEY,
    json TEXT,
    asset_type TEXT DEFAULT 'Game.Descriptor, Game, Version=0.0.0.0', -- of an effect; for anything else it does no harm
    category TEXT GENERATED ALWAYS AS (substr(path, 1, instr(path, '/') - 1)),
    key TEXT GENERATED ALWAYS AS (replace(substr(path, instr(path, '/') + 1), '.json', '')));
CREATE TABLE derived_fields (
    path TEXT NOT NULL,
    field TEXT NOT NULL,
    value TEXT NOT NULL,
    category TEXT GENERATED ALWAYS AS (substr(path, 1, instr(path, '/') - 1)),
    key TEXT GENERATED ALWAYS AS (replace(substr(path, instr(path, '/') + 1), '.json', '')),
    PRIMARY KEY (path, field));
CREATE TABLE derived_links (
    path TEXT NOT NULL,
    field TEXT NOT NULL,
    place TEXT NOT NULL,
    to_path TEXT NOT NULL,
    to_category TEXT GENERATED ALWAYS AS (substr(to_path, 1, instr(to_path, '/') - 1)),
    PRIMARY KEY (path, field, place));
CREATE TABLE edges (
    id INTEGER NOT NULL PRIMARY KEY,
    from_path TEXT NOT NULL,
    json_pointer TEXT NOT NULL,
    to_path TEXT,
    to_key TEXT,
    proof TEXT NOT NULL DEFAULT 'proven',
    to_category TEXT GENERATED ALWAYS AS (substr(to_path, 1, instr(to_path, '/') - 1)),
    from_category TEXT GENERATED ALWAYS AS (substr(from_path, 1, instr(from_path, '/') - 1)),
    from_key TEXT GENERATED ALWAYS AS (replace(substr(from_path, instr(from_path, '/') + 1), '.json', '')));
CREATE VIEW names AS
SELECT d.path, d.category, d.key,
    (SELECT json_extract(k.value, '$.kind') FROM derived_fields AS k WHERE k.path = d.path AND k.field = 'recordKind') AS kind,
    (SELECT json_extract(v.value, '$.visibility') FROM derived_fields AS v WHERE v.path = d.path AND v.field = 'visibility') AS visibility,
    t.text AS title, s.text AS description
FROM derived_fields AS d
    LEFT JOIN texts AS t ON t.text_key = json_extract(d.value, '$.title') AND t.ordinal = 0
    LEFT JOIN texts AS s ON s.text_key = json_extract(d.value, '$.description') AND s.ordinal = 0
WHERE d.field = 'displayText' AND (t.text IS NOT NULL OR s.text IS NOT NULL);
