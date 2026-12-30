-- What asks for a thing, and the numbers of the file that the words for a player say in another way. It speaks of things from all other files.
INSERT INTO texts (text_key, text) VALUES ('%Ability_Bully', 'Unkind Word'), ('%Ability_Bully_Low', 'Rude Word');
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'recordKind', '{"kind": "ability"}' FROM (SELECT 'UnitAbility/Ability_Bully.json' AS path UNION ALL SELECT 'UnitAbility/Ability_Bully_Low.json')
    UNION ALL VALUES
    ('UnitAbility/Ability_Bully.json',     'visibility',  '{"visibility": "public"}'),
    ('UnitAbility/Ability_Bully_Low.json', 'visibility',  '{"visibility": "public"}'),
    ('UnitAbility/Ability_Bully.json',     'displayText', '{"title": "%Ability_Bully"}'),
    ('UnitAbility/Ability_Bully_Low.json', 'displayText', '{"title": "%Ability_Bully_Low"}');

-- It hurts whoever is badly dazzled and has no Wide Hat. What never holds and what never happens is no condition. Whoever is not badly dazzled is so
-- afterwards, and the entry of that status says it already.
INSERT INTO derived_fields (path, field, value) VALUES
    ('UnitAbility/Ability_Bully.json', 'abilityEffects', '{"parts": [{"type": "battleAbility", "key": "Part_Bully"}]}'),
    ('BattleAbility/Part_Bully.json',  'battleEffects', '{"groups": [
        {"event": {"plain": "when attacking"}, "mainTarget": {"code": 3}, "onlyIf": {"operator": "all", "conditions": [
            {"plain": "the target has the status Dazzled, badly", "not": false}, {"plain": "Wide Hat is not on the target", "not": true},
            {"plain": "never, because nobody has a Rumour", "here": "never"}]},
            "effects": [{"kind": "damage", "receivers": {"code": 1}}]},
        {"event": {"plain": "when attacking"}, "mainTarget": {"code": 3}, "never": true, "onlyIf": {"conditions": [{"plain": "the target is Forgotten"}]},
            "effects": [{"kind": "damage", "receivers": {"code": 1}}]},
        {"event": {"plain": "when attacking"}, "mainTarget": {"code": 3}, "onlyIf": {"conditions": [{"plain": "the target does not have the status Dazzled, badly", "not": true}]},
            "effects": [{"kind": "addStatus", "receivers": {"code": 1}, "lasts": "battle", "records": [{"key": "Status_Dazzled_2"}]}]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('UnitAbility/Ability_Bully.json', 'abilityEffects', '$.parts[0].key', 'BattleAbility/Part_Bully.json'),
    ('BattleAbility/Part_Bully.json',  'battleEffects', '$.groups[0].onlyIf.conditions[0].status',     'UnitStatusDefinition_Battle/Status_Dazzled_2.json'),
    ('BattleAbility/Part_Bully.json',  'battleEffects', '$.groups[0].onlyIf.conditions[1].descriptor', 'Descriptor/Mark_Hat.json'),
    ('BattleAbility/Part_Bully.json',  'battleEffects', '$.groups[0].onlyIf.conditions[2].status',     'StatusDefinition/Status_Rumour.json'),
    ('BattleAbility/Part_Bully.json',  'battleEffects', '$.groups[1].onlyIf.conditions[0].status',     'StatusDefinition/Status_Forgotten.json'),
    ('BattleAbility/Part_Bully.json',  'battleEffects', '$.groups[2].onlyIf.conditions[0].status',     'UnitStatusDefinition_Battle/Status_Dazzled_2.json'),
    ('BattleAbility/Part_Bully.json',  'battleEffects', '$.groups[2].effects[0].records[0].key',       'UnitStatusDefinition_Battle/Status_Dazzled_2.json'),
    ('QuestDefinition/Side_Reed_1.json',       'questFlow', '$.story.closedBy[0]', 'FactionTrait/Trait_Anybody.json');

-- Only the Hat has its mark, and both unkind abilities have the other one. The better one switches the lower one off.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('UnitAbility/Ability_Hat.json',         '/DescriptorReferences/0/serializableElementName', 'Descriptor/Mark_Hat.json'),
    ('UnitAbility/Ability_Bully.json',       '/DescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Bully.json'),
    ('UnitAbility/Ability_Bully_Low.json',   '/DescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Bully.json'),
    ('UnitAbility/Ability_Bully.json',       '/DisabledLowerAbilities/0/serializableElementName', 'UnitAbility/Ability_Bully_Low.json'),
    ('StatusDefinition/Status_Night_Shift.json', '/Descriptor/serializableElementName', 'Descriptor/Effect_Night_Shift.json'),
    ('StatusDefinition/Status_Rumour.json',  '/Descriptor/serializableElementName', 'Descriptor/Effect_Rumour.json'),
    ('Descriptor/Effect_Rumour.json',        '/Effects/0/Path/Validations/0/serializableElementName', 'Descriptor/Effect_Night_Shift.json'),
    ('Descriptor/Effect_Rumour.json',        '/Effects/0/Path/Validations/1/serializableElementName', 'Descriptor/Effect_Bully.json');

-- One line for each number: the same number, a share, a rule, one that the game hides, and one that another record has.
INSERT INTO records (path, json) VALUES ('Descriptor/Effect_Night_Shift.json', '{"Effects": [
    {"PropertyEffects": [
        {"TargetProperty": "Yawns", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 1200000}]},
        {"TargetProperty": "Songs", "ToTargetOperation": 4, "RpnOperationStack": [], "ConstantStack": [{"RawValue": -200}]}]},
    {"PropertyEffects": [
        {"TargetProperty": "Light", "ToTargetOperation": 1, "RpnOperationStack": [10, 9, 10, 1, 8, 7, 2], "ConstantStack": [{"RawValue": 500}, {"RawValue": 1000}],
            "PropertyLocalName": ["OwlCount", "LampCount"]},
        {"TargetProperty": "Naps", "ToTargetOperation": 6, "RpnOperationStack": [8], "ConstantStack": [], "PropertyLocalName": ["LampCount"]},
        {"TargetProperty": "Sleep", "ToTargetOperation": 2, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 0}]}]}]}');
INSERT INTO derived_fields (path, field, value) VALUES
    ('Descriptor/Effect_Night_Shift.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Yawns", "state": "rendered", "text": "+1,200 Yawns"},
        {"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "-20% Songs"},
        {"kind": "propertyEffect", "key": "Light", "state": "rendered", "text": "-0.5 Light for each Owl with a Lamp"},
        {"kind": "propertyEffect", "key": "Naps", "state": "rendered", "text": "At least one Nap for each Lamp"},
        {"kind": "propertyEffect", "key": "Sleep", "state": "hidden", "text": "No Sleep"}]');

-- An effect without a line. The ability says two of its numbers in a sentence, and nothing of the third.
INSERT INTO records (path, json) VALUES ('Descriptor/Effect_Bully.json', '{"Effects": [{"PropertyEffects": [
    {"TargetProperty": "Hurt", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 250}]},
    {"TargetProperty": "Hurt", "ToTargetOperation": 0, "RpnOperationStack": [10, 8, 2], "ConstantStack": [{"RawValue": 30}], "PropertyLocalName": ["Rank"]},
    {"TargetProperty": "Grudge", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 7000}]}]}]}');
INSERT INTO derived_fields (path, field, value) VALUES
    ('UnitAbility/Ability_Bully_Low.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "Bully", "state": "rendered", "text": "Hurts 25% more, and 3% more for each Rank"}]');

-- The Lantern Swing says "2 per Patience". A hero skill gives this ability.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('UnitAbility/Ability_Swing.json', '/DescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Swing.json');
INSERT INTO records (path, json) VALUES ('Descriptor/Effect_Swing.json', '{"Effects": [{"PropertyEffects": [
    {"TargetProperty": "Flames", "ToTargetOperation": 0, "RpnOperationStack": [10, 8, 2], "ConstantStack": [{"RawValue": 2000}],
        "PropertyLocalName": ["Determination"]}]}]}');

-- A price that is a rule.
UPDATE derived_fields SET value = json_patch(value, '{"state": "rule", "text": "25 + (75 × (Moon ^ 2)) - OwlCount",
    "inputs": [{"property": "EraLevel", "word": "Moon"}, {"property": "OwlCount", "atelierWord": "Owls"}]}')
    WHERE path = 'RpnDefinition/Rule_Copper.json' AND field = 'ruleForm';
-- The price of a unit is one too, and so is an amount of an event and of a minor faction. Their pages say that the files have more.
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('UnitDefinition_Reed/Unit_Heron.json',     'productionCost',    '$.formula', 'RpnDefinition/Rule_Copper.json'),
    ('NarrativeEvent/Event_Storm.json',         'narrativeEvent',    '$.formula', 'RpnDefinition/Rule_Copper.json'),
    ('MinorFactionDefinition/Minor_Marsh.json', 'minorFactionTerms', '$.formula', 'RpnDefinition/Rule_Copper.json');
