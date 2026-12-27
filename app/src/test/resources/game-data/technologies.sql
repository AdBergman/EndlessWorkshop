-- Five technologies, each for a reason:
--   Ground Lens      of one faction; lets a unit evolve, and the game has a sentence for that (see things.sql). It excludes Twin Mirror
--   Rope             for everybody; opens something to build, a conversion without a page, and an action that the file names by its title only
--   Twin Mirror      in Era 3 with the price list of Era 2; needs Rope; gives a choice of Heroes and an item
--   Endless Wick     given by a quest, finished: open to nobody by itself, without an Era, and its price is never paid
--   Talking to Owls  researched, but only after a quest that the game keeps quiet about; gives Dust by a rule
INSERT INTO derived_fields (path, field, value) VALUES
    ('TechnologyDefinition/Tech_Lens.json',   'quadrant', '{"quadrant": "Discovery", "code": 8}'),
    ('TechnologyDefinition/Tech_Rope.json',   'quadrant', '{"quadrant": "Development", "code": 4}'),
    ('TechnologyDefinition/Tech_Mirror.json', 'quadrant', '{"quadrant": "Defense", "code": 1}'),
    ('TechnologyDefinition/Tech_Wick.json',   'quadrant', '{"quadrant": "Society", "code": 2}'),
    ('TechnologyDefinition/Tech_Owl.json',    'quadrant', '{"quadrant": "Society", "code": 2}'),
    ('TechnologyDefinition/Tech_Lens.json',   'technologyCost', '{"formula": "Cost_Era2", "prices": [31, 36, 44, 57]}'),
    ('TechnologyDefinition/Tech_Rope.json',   'technologyCost', '{"formula": "Cost_Era1", "prices": [12, 13, 17, 24]}'),
    ('TechnologyDefinition/Tech_Mirror.json', 'technologyCost', '{"formula": "Cost_Era2", "prices": [31, 36, 44, 57]}'),
    ('TechnologyDefinition/Tech_Wick.json',   'technologyCost', '{"formula": "Cost_Era3", "prices": [70, 77, 91, 118]}'),
    ('TechnologyDefinition/Tech_Owl.json',    'technologyCost', '{"formula": "Cost_Era3", "prices": [70, 77, 91, 118]}'),
    ('TechnologyDefinition/Tech_Mirror.json', 'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": false}}'),
    ('TechnologyDefinition/Tech_Wick.json',   'factionGate', '{"factions": {"Faction_Lantern": null, "Faction_Reed": null}}'),
    ('TechnologyDefinition/Tech_Owl.json',    'factionGate', '{"factions": {"Faction_Lantern": null, "Faction_Reed": null}}');

-- The first way to Rope is only for factions that players make. It must not turn into a way for everybody.
INSERT INTO derived_fields (path, field, value) VALUES
    ('TechnologyDefinition/Tech_Lens.json',   'sources', '{"state": "notLocked", "era": 2, "from": [], "hidden": []}'),
    ('TechnologyDefinition/Tech_Rope.json',   'sources', '{"state": "notLocked", "era": 1, "hidden": [], "from": [
        {"kind": "trait", "key": "Trait_Lantern_Units", "customFaction": true, "factions": []},
        {"kind": "quest", "key": "Quest_Dark", "drawn": {"steps": [1], "of": 2}, "factions": ["Faction_Reed"]}]}'),
    ('TechnologyDefinition/Tech_Mirror.json', 'sources', '{"state": "notLocked", "era": 3, "from": [], "hidden": []}'),
    ('TechnologyDefinition/Tech_Wick.json',   'sources', '{"state": "found", "era": null, "hidden": [], "from": [
        {"kind": "quest", "key": "Quest_Dark", "factions": ["Faction_Reed"]}]}'),
    ('TechnologyDefinition/Tech_Owl.json',    'sources', '{"state": "hidden", "era": null, "from": [], "hidden": [
        {"kind": "quest", "key": "Quest_Dark", "opens": "research", "factions": ["Faction_Lantern"]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('TechnologyDefinition/Tech_Rope.json', 'sources', '$.from[0].key',   'FactionTrait/Trait_Lantern_Units.json'),
    ('TechnologyDefinition/Tech_Rope.json', 'sources', '$.from[1].key',   'QuestDefinition/Quest_Dark.json'),
    ('TechnologyDefinition/Tech_Wick.json', 'sources', '$.from[0].key',   'QuestDefinition/Quest_Dark.json'),
    ('TechnologyDefinition/Tech_Owl.json',  'sources', '$.hidden[0].key', 'QuestDefinition/Quest_Dark.json');

INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('TechnologyDefinition/Tech_Mirror.json', '/TechnologyPrerequisite/SerializableTechnologyNames/0', 'TechnologyDefinition/Tech_Rope.json'),
    ('TechnologyDefinition/Tech_Mirror.json', '/ExclusiveTechnologyPrerequisite/SerializableTechnologyNames/0', 'TechnologyDefinition/Tech_Lens.json'),
    ('TechnologyDefinition/Tech_Lens.json',   '/ExclusiveTechnologyPrerequisite/SerializableTechnologyNames/0', 'TechnologyDefinition/Tech_Mirror.json');

INSERT INTO derived_fields (path, field, value) VALUES
    ('TechnologyDefinition/Tech_Rope.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_UnlockConstructible", "records": [{"key": "Improvement_Soup"}, {"key": "Converter_Wax"}]},
        {"effect": "SimulationEventEffect_UnlockAction", "records": [], "names": [{"name": "Dim", "title": "%ActionTypeUIMappers/Action_Dim.json title"}]}]}]'),
    ('TechnologyDefinition/Tech_Mirror.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_DrawHeroes", "amount": {"value": 5}, "level": {"value": 2}, "maxLevel": 4, "records": []},
        {"effect": "SimulationEventEffect_LootEquipment", "records": [{"key": "Equipment_Snuffer"}]}]}]'),
    ('TechnologyDefinition/Tech_Wick.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_AddEmpirePermanentFactionTrait", "records": [{"key": "Trait_Lantern_Units"}]}]}]'),
    ('TechnologyDefinition/Tech_Owl.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_AddOrRemoveMoney", "amount": {"formula": "Owl_Money", "words": "7 + 3 × Era"}, "records": []}]}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('TechnologyDefinition/Tech_Rope.json',   'gives', '$[0].effects[0].records[0].key', 'ImprovementDefinition/Improvement_Soup.json'),
    ('TechnologyDefinition/Tech_Rope.json',   'gives', '$[0].effects[0].records[1].key', 'ConverterDefinitions/Converter_Wax.json'),
    ('TechnologyDefinition/Tech_Mirror.json', 'gives', '$[0].effects[1].records[0].key', 'EquipmentDefinition/Equipment_Snuffer.json'),
    ('TechnologyDefinition/Tech_Wick.json',   'gives', '$[0].effects[0].records[0].key', 'FactionTrait/Trait_Lantern_Units.json');

-- The title of an action, and the game's one sentence for each kind of gift. The second has a hole that only the running game fills.
INSERT INTO edges (from_path, json_pointer, to_key) VALUES
    ('ActionTypeUIMappers/Action_Dim.json', '/RawTitle', '%ActionTypeUIMappers/Action_Dim.json title'),
    ('TechnologyUnlockUIMappers/SimulationEventEffect_DrawHeroes.json', '/Description', '%StrangersText'),
    ('TechnologyUnlockUIMappers/SimulationEventEffect_LootEquipment.json', '/Description', '%HandsOverText');
INSERT INTO texts (text_key, text) VALUES
    ('%StrangersText', 'Strangers offer to carry the lamp'),
    ('%HandsOverText', 'Hands over {0}');

-- Era 1 is there from the start.
INSERT INTO derived_fields (path, field, value) VALUES
    ('EraDefinition/Era1.json', 'eraIndex', '{"index": 1}'), ('EraDefinition/Era1.json', 'eraThreshold', '{"technologies": null}'),
    ('EraDefinition/Era2.json', 'eraIndex', '{"index": 2}'), ('EraDefinition/Era2.json', 'eraThreshold', '{"technologies": 2}'),
    ('EraDefinition/Era3.json', 'eraIndex', '{"index": 3}'), ('EraDefinition/Era3.json', 'eraThreshold', '{"technologies": 3}');

-- What the game calls the four fields. One of them has another name in the export.
INSERT INTO edges (from_path, json_pointer, to_key) VALUES
    ('TechnologyQuadrantUIMappers/TechnologyQuadrantDefense.json',     '/RawTitle', '%FieldDefense'),
    ('TechnologyQuadrantUIMappers/TechnologyQuadrantDevelopment.json', '/RawTitle', '%FieldDevelopment'),
    ('TechnologyQuadrantUIMappers/TechnologyQuadrantDiscovery.json',   '/RawTitle', '%FieldDiscovery'),
    ('TechnologyQuadrantUIMappers/TechnologyQuadrantSociety.json',     '/RawTitle', '%FieldSociety');
INSERT INTO texts (text_key, text) VALUES
    ('%FieldDefense', 'Shutters'), ('%FieldDevelopment', 'Trade'), ('%FieldDiscovery', 'Wonder'), ('%FieldSociety', 'Company');
