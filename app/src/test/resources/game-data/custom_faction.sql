-- What a player can put a faction together from. The records have the names that the reader asks for; the rest is invented.
--   Heavy Boots         its tooltip leaves out for whom and one whole effect, and one of its lines counts the wrong things. It says that it closes
--                       the Lamp Post, and only the affinity of the Reed Folk does
--   No Lamps            gives points back, and closes the Lamp Post and the Soup Kitchen. Of the two Evensongs it closes one and opens the other
--   Rope at Once        gives a technology that everybody can research; Twin Mirrors only the Lantern Guild can
--   Borrowed Stare      stands for the Stare of the Owl Court, whose affinity brings that one along
--   A Chair at the Top  opens a seat in the Council for which the Owl Court has to finish a quest
--   Sleepy              only says how the computer plays
-- The Lantern Guild opens the Twin Mirror. The Reed Folk close the Lamp Post, with its next level, and have a Soup Kitchen of their own.
CREATE TEMP TABLE part (path TEXT, title TEXT, description TEXT, place TEXT, points INTEGER, windows TEXT);
INSERT INTO part VALUES
    ('FactionTraitCustom/Trait_Boots.json',   'Heavy Boots',        NULL,                       'FactionTraitCategory_Kitchen', 5,  '["empire", "lobby", "customFaction"]'),
    ('FactionTraitCustom/Trait_NoLamps.json', 'No Lamps',           'It is dark at home.',      'FactionTraitCategory_Kitchen', -5, '["empire", "lobby", "customFaction"]'),
    ('FactionTraitCustom/Trait_AtOnce.json',  'Rope at Once',       NULL,                       'FactionTraitCategory_School',  10, '["empire", "lobby", "customFaction"]'),
    ('FactionTraitCustom/Trait_Mirrors.json', 'Twin Mirrors',       NULL,                       'FactionTraitCategory_School',  10, '["empire", "lobby", "customFaction"]'),
    ('FactionTraitCustom/Trait_Borrowed.json', 'Borrowed Stare',    'It has to go back.',       'FactionTraitCategory_OfOwls',  20, '["lobby", "customFaction"]'),
    ('FactionTraitCustom/Trait_Chair.json',   'A Chair at the Top', 'Somebody else may sit.',   'FactionTraitCategory_OfOwls',  10, '["lobby", "customFaction"]'),
    ('FactionTraitCustom/Trait_Rushes.json',  'Rushes',             'They whisper back.',       'FactionTraitCategory_OfReeds', 0,  '["lobby", "customFaction"]'),
    ('FactionTraitCustom/Trait_Sleepy.json',  'Sleepy',             'It forgets its turn.',     'FactionTraitCategory_Mood',    0,  '["lobbyAi", "customFaction"]'),
    ('FactionTrait/Trait_Lantern_Crew.json',  'Lamp Crew',          'Enables Lantern Units.',   'FactionTraitCategory_Units',   10, '[]'),
    ('FactionTrait/Trait_Reed_Crew.json',     'Bird Crew',          'Enables Reed Units.',      'FactionTraitCategory_Units',   10, '[]'),
    ('FactionTrait/Trait_Lantern_Battle.json', 'Night Eyes',        'They see you first.',      'FactionTraitCategory_BattleAffinity', 10, '["empire"]'),
    ('FactionTrait/Trait_Quest_Battle.json',  'Late Prize',         'Only after a long night.', 'FactionTraitCategory_BattleAffinity', 10, '["empire"]');
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM part;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' description', description FROM part WHERE description IS NOT NULL;
INSERT INTO records (path, json) SELECT path, json_object('Cost', points, 'IsAvailableForCustomFaction', json('true'),
    'Category', json_object('serializableElementName', place)) FROM part;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'recordKind', '{"kind": "trait"}' FROM part
    UNION ALL SELECT path, 'visibility', '{"visibility": "public"}' FROM part
    UNION ALL SELECT path, 'traitWindows', json_object('windows', json(windows)) FROM part
    UNION ALL SELECT path, 'displayText', json_object('title', '%' || path || ' title', 'description', '%' || path || ' description',
        'mapper', iif(title = 'Heavy Boots', 'FactionTraitUIMappers/Trait_Boots.json', NULL)) FROM part;

INSERT INTO records (path, json) VALUES
    ('CustomFactionSettingsDefinition/Settings.json', '{"MaxPointAvailable": 60}'),
    ('FactionTraitCategory/FactionTraitCategory_Kitchen.json', '{"RawTitle": "%Kitchen", "SortPriority": 0}'),
    ('FactionTraitCategory/FactionTraitCategory_School.json',  '{"RawTitle": "%School", "SortPriority": 1}'),
    ('FactionTraitCategory/FactionTraitCategory_OfReeds.json', '{"RawTitle": "%OfReeds", "SortPriority": 10}'),
    ('FactionTraitCategory/FactionTraitCategory_OfOwls.json',  '{"RawTitle": "%OfOwls", "SortPriority": 10}'),
    ('FactionTraitCategory/FactionTraitCategory_Mood.json',    '{"RawTitle": "%Mood", "SortPriority": 11}'),
    ('FactionAffinity/Affinity_Lantern.json', '{"Cost": 20, "IsAvailableForCustomFaction": true}'),
    ('FactionAffinity/Affinity_Reed.json',    '{"Cost": 10, "IsAvailableForCustomFaction": true}'),
    ('FactionAffinity/Affinity_Owl.json',     '{"Cost": 15, "IsAvailableForCustomFaction": true}'),
    ('DistrictDefinition/District_Post.json', '{"FactionTraitPrerequisites": [{"Operator": 1, "FactionTrait": {"serializableElementName": "Trait_NoLamps"}},
        {"Operator": 1, "FactionTrait": {"serializableElementName": "Affinity_Reed"}}]}'),
    ('TechnologyDefinition/Tech_Mirror.json', '{"FactionTraitPrerequisites": [{"Operator": 0, "FactionTrait": {"serializableElementName": "Affinity_Lantern"}}]}'),
    ('ImprovementDefinition/Improvement_Soup.json', '{"FactionTraitPrerequisites": [{"Operator": 1, "FactionTrait": {"serializableElementName": "Affinity_Reed"}}]}'),
    ('ImprovementDefinition/Improvement_Reed_Soup.json', '{"FactionTraitPrerequisites": [{"Operator": 0, "FactionTrait": {"serializableElementName": "Affinity_Reed"}}]}'),
    ('ProtectorateTrait/Trait_Choir_1.json',  '{"FactionTraitPrerequisites": [{"Operator": 1, "FactionTrait": {"serializableElementName": "Trait_NoLamps"}}]}'),
    ('ProtectorateTrait/Trait_Choir_2.json',  '{"FactionTraitPrerequisites": [{"Operator": 0, "FactionTrait": {"serializableElementName": "Trait_NoLamps"}}]}'),
    ('PopulationDefinition/Population_Wicks.json', '{"CustomFactionCost": 0, "IsAvailableForCustomFaction": true}'),
    ('PopulationDefinition/Population_Toads.json', '{"CustomFactionCost": 0, "IsAvailableForCustomFaction": true}'),
    ('PopulationDefinition/Population_Owls.json',  '{"CustomFactionCost": 0, "IsAvailableForCustomFaction": false}'),
    ('LeaderDefinition/Leader_Lantern.json', '{"IsAvailableForCustomFaction": true}'),
    ('LeaderDefinition/Leader_Reed.json',    '{"IsAvailableForCustomFaction": true}'),
    ('LeaderDefinition/Leader_Owl.json',     '{"IsAvailableForCustomFaction": false}');
INSERT INTO texts (text_key, text) VALUES
    ('%Kitchen', 'Kitchen'), ('%School', 'School'), ('%OfReeds', 'Kindred - Reed Folk'), ('%OfOwls', 'Kindred - Owl court'), ('%Mood', 'Mood'),
    ('%FactionQuestAreNotAvailableForCustomFaction', 'Nobody tells a story about you.'),
    ('%AboutLanterns', 'Lantern Guild keeps the [Flame] light on.
They also sell matches.');
INSERT OR REPLACE INTO derived_fields (path, field, value) VALUES
    ('FactionAffinity/Affinity_Lantern.json', 'displayText', '{"description": "%AboutLanterns"}');

INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('FactionAffinity/Affinity_Owl.json',      '/BoundFactionTrait/0/serializableElementName',     'FactionTrait/Trait_Owl_Stare.json', NULL),
    ('FactionAffinity/Affinity_Owl.json',      '/ForbiddenFactionTrait/0/serializableElementName', 'FactionTraitCustom/Trait_Borrowed.json', NULL),
    ('FactionAffinity/Affinity_Owl.json',      '/ForbiddenFactionTrait/1/serializableElementName', 'FactionTraitCustom/Trait_Mirrors.json', NULL),
    ('FactionTraitCustom/Trait_Mirrors.json',  '/ForbiddenFactionTrait/0/serializableElementName', 'FactionAffinity/Affinity_Owl.json', NULL),
    ('FactionTraitCustom/Trait_AtOnce.json',   '/ForbiddenFactionTrait/0/serializableElementName', 'FactionAffinity/Affinity_Reed.json', NULL),
    ('FactionTraitCustom/Trait_NoLamps.json',  '/ForbiddenFactionTrait/0/serializableElementName', 'FactionTraitCustom/Trait_AtOnce.json', NULL),
    ('FactionTraitCustom/Trait_NoLamps.json',  '/ForbiddenFactionTrait/1/serializableElementName', 'FactionAffinity/Affinity_Lantern.json', NULL),
    ('FactionTraitCustom/Trait_Rushes.json',   '/MandatoryFactionAffinity/serializableElementName', 'FactionAffinity/Affinity_Reed.json', NULL),
    ('FactionTrait/Trait_Reed_Crew.json',      '/MandatoryFactionAffinity/serializableElementName', 'FactionAffinity/Affinity_Reed.json', NULL),
    ('FactionTrait/Trait_Lantern_Crew.json',   '/ForbiddenFactionTrait/0/serializableElementName', 'FactionAffinity/Affinity_Reed.json', NULL),
    ('FactionDefinition/Faction_Lantern.json', '/Population/0/serializableElementName', 'PopulationDefinition/Population_Wicks.json', NULL),
    ('FactionDefinition/Faction_Lantern.json', '/TraitReferences/30/serializableElementName', 'FactionTrait/Trait_Lantern_Crew.json', NULL),
    ('FactionDefinition/Faction_Reed.json',    '/TraitReferences/30/serializableElementName', 'FactionTrait/Trait_Reed_Crew.json', NULL),
    ('FactionDefinition/Faction_Lantern.json', '/TraitReferences/31/serializableElementName', 'FactionTrait/Trait_Lantern_Battle.json', NULL),
    ('FactionTraitCustom/Trait_Boots.json',    '/serializationData/SerializationNodes/9/Data', 'Descriptor/Effect_Boots.json', NULL),
    ('DistrictDefinition/District_Post.json',  '/FactionTraitPrerequisites/0/FactionTrait/serializableElementName', 'FactionTraitCustom/Trait_NoLamps.json', 'Trait_NoLamps'),
    ('DistrictDefinition/District_Post.json',  '/FactionTraitPrerequisites/1/FactionTrait/serializableElementName', 'FactionAffinity/Affinity_Reed.json', 'Affinity_Reed'),
    ('TechnologyDefinition/Tech_Mirror.json',  '/FactionTraitPrerequisites/0/FactionTrait/serializableElementName', 'FactionAffinity/Affinity_Lantern.json', 'Affinity_Lantern'),
    ('ImprovementDefinition/Improvement_Soup.json',      '/FactionTraitPrerequisites/0/FactionTrait/serializableElementName', 'FactionAffinity/Affinity_Reed.json', 'Affinity_Reed'),
    ('ImprovementDefinition/Improvement_Reed_Soup.json', '/FactionTraitPrerequisites/0/FactionTrait/serializableElementName', 'FactionAffinity/Affinity_Reed.json', 'Affinity_Reed'),
    ('ProtectorateTrait/Trait_Choir_1.json',   '/FactionTraitPrerequisites/0/FactionTrait/serializableElementName', 'FactionTraitCustom/Trait_NoLamps.json', 'Trait_NoLamps'),
    ('ProtectorateTrait/Trait_Choir_2.json',   '/FactionTraitPrerequisites/0/FactionTrait/serializableElementName', 'FactionTraitCustom/Trait_NoLamps.json', 'Trait_NoLamps');
INSERT INTO derived_fields (path, field, value) VALUES
    ('FactionTraitUIMappers/Trait_Boots.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%60", "state": "rendered", "text": "- 2 Songs"},
        {"kind": "mapperLine", "key": "%61", "state": "rendered", "text": "+4 Moss per Neighbour"},
        {"kind": "mapperLine", "key": "%62", "state": "rendered", "text": "Unable to build Lamp Post"}]'),
    ('Descriptor/Effect_Boots.json', 'tooltipLines', '[{"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "-2 Songs on Dancers"},
        {"kind": "propertyEffect", "key": "Moss", "state": "rendered", "text": "+4 Moss per open Window"},
        {"kind": "propertyEffect", "key": "MostLadders", "state": "rule", "text": "Ladders at most 2"}]'),
    ('FactionTraitCustom/Trait_NoLamps.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_ProhibitConstructibles", "shown": true, "records": [{"key": "Improvement_Soup"}]}]}]'),
    ('FactionTraitCustom/Trait_AtOnce.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_UnlockTechnology", "shown": true, "records": [{"key": "Tech_Rope"}]}]}]'),
    ('FactionTraitCustom/Trait_Mirrors.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_UnlockTechnology", "shown": true, "records": [{"key": "Tech_Mirror"}]}]}]'),
    ('FactionTraitCustom/Trait_Borrowed.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_AddEmpirePermanentFactionTrait", "shown": false, "records": [{"key": "Trait_Owl_Stare"}]}]}]'),
    ('FactionTraitCustom/Trait_Chair.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_ApplyDescriptor", "shown": true, "textKey": "%AfterTheQuest", "records": [{"key": "Tag_Dream"}]}]}]');
INSERT INTO texts (text_key, text) VALUES ('%AfterTheQuest', 'Ask nicely three times');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('DistrictDefinition/District_Post_2.json', 'factionGate', '$.excluded.Faction_Reed.unlockedBy[0].key', 'DistrictDefinition/District_Post.json'),
    ('FactionTraitCustom/Trait_NoLamps.json',  'gives', '$[0].effects[0].records[0].key', 'ImprovementDefinition/Improvement_Soup.json'),
    ('FactionTraitCustom/Trait_AtOnce.json',   'gives', '$[0].effects[0].records[0].key', 'TechnologyDefinition/Tech_Rope.json'),
    ('FactionTraitCustom/Trait_Mirrors.json',  'gives', '$[0].effects[0].records[0].key', 'TechnologyDefinition/Tech_Mirror.json'),
    ('FactionTraitCustom/Trait_Borrowed.json', 'gives', '$[0].effects[0].records[0].key', 'FactionTrait/Trait_Owl_Stare.json'),
    ('FactionTraitCustom/Trait_Chair.json',    'gives', '$[0].effects[0].records[0].key', 'Descriptor/Tag_Dream.json'),
    ('CouncilSeatDefinition/Seat_Dream.json',  'seatAccess', '$.customFaction[0]', 'FactionTraitCustom/Trait_Chair.json'),
    ('CouncilSeatDefinition/Seat_Dream.json',  'seatAccess', '$.opens[1].mark', 'Descriptor/Tag_Dream.json');
