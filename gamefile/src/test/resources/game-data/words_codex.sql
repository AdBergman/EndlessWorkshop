-- What only the Codex asks: who has a thing, what brings it and what needs it. It is read last, because it speaks of things from all other files.
CREATE TEMP TABLE codex_thing (path TEXT, kind TEXT, title TEXT, description TEXT);
INSERT INTO codex_thing VALUES
    ('UnitAbility/Ability_Flash.json',                     'ability',          'Sudden Flash', 'Dazzles its target.'),
    ('UnitAbility/Ability_Mirror.json',                    'ability',          'Hand Mirror',  'Nobody nearby stays dazzled.'),
    ('UnitAbility/Ability_Hat.json',                       'ability',          'Wide Hat',     NULL),
    ('UnitAbility/Ability_Lost.json',                      'ability',          'Lost Trick',   NULL),
    ('BattleAbility/Rule_Fog.json',                        'ability',          'Fog',          NULL),
    ('BattleAbility/Rule_Mute.json',                       'ability',          'Mute',         NULL),
    ('PublicOpinionStatusDefinition/Grudge.json',          'status',           'Grudge',   NULL),
    ('ActiveSkillDefinition/Attack_Poke.json',             'battleSkill',      'Poke',         NULL),
    ('UnitStatusDefinition_Battle/Status_Dazzled.json',    'status',           'Dazzled',      NULL),
    ('UnitStatusDefinition_Battle/Status_Dazzled_2.json',  'status',           'Dazzled, badly', NULL),
    ('UnitStatusDefinition_Battle/Status_Shaded.json',     'status',           'Shaded',       NULL),
    ('UnitStatusDefinition_Battle/Status_Long_Stride.json', 'status',          'Long Stride',  NULL),
    ('StatusDefinition/Status_Night_Shift.json',           'status',           'Night Shift',  'Somebody has to.'),
    ('StatusDefinition/Status_Forgotten.json',             'status',           'Forgotten',    'Nobody remembers.'),
    ('StatusDefinition/Status_Rumour.json',                'status',           'Rumour',       NULL),
    ('ActionTypeUIMappers/Action_Medal.json',              'action',           'Medal',        NULL),
    ('EndGameConditionUIMappers/Win_Light.json',           'victoryCondition', 'Every Lamp Lit', NULL),
    ('EndGameConditionUIMappers/Win_Nap.json',             'victoryCondition', 'Longest Nap',  NULL);
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM codex_thing;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' description', description FROM codex_thing WHERE description IS NOT NULL;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'recordKind', json_object('kind', kind) FROM codex_thing
    UNION ALL SELECT path, 'visibility', '{"visibility": "public"}' FROM codex_thing
    UNION ALL SELECT path, 'displayText', json_object('title', '%' || path || ' title', 'description', '%' || path || ' description') FROM codex_thing;
INSERT INTO records (path, asset_type) VALUES
    ('BattleAbility/Rule_Fog.json',       'Game.Simulation.BattleAbilityDefinition, Game, Version=0.0.0.0'),
    ('BattleAbility/Rule_Mute.json',      'Game.Simulation.BattleAbilityDefinition, Game, Version=0.0.0.0'),
    ('UnitAbility/Ability_Flash.json',    'Game.Simulation.UnitAbilityDefinition, Game, Version=0.0.0.0');

-- The Flash dazzles its target and everybody beside it. Whoever it hits again passes that on. What stands behind "never" does not count, and
-- what asks for the bad kind does not bring it. The Mirror takes it away from friends, and the Hat gives shade. Every unit has the rule that the
-- Fog and the end of the round are in; the Fog has a page, the end of the round has none.
INSERT INTO derived_fields (path, field, value) VALUES
    ('UnitAbility/Ability_Flash.json',  'abilityEffects', '{"parts": [{"type": "battleAbility", "key": "Part_Flash"}, {"type": "battleAbility", "key": "Part_Pass"}]}'),
    ('UnitAbility/Ability_Mirror.json', 'abilityEffects', '{"parts": [{"type": "battleAbility", "key": "Part_Mirror"}]}'),
    ('UnitAbility/Ability_Hat.json',    'abilityEffects', '{"parts": [{"type": "battleAbility", "key": "Part_Hat"}]}'),
    ('UnitAbility/Ability_Lost.json',   'abilityEffects', '{"parts": [{"type": "battleAbility", "key": "Part_Lost"}]}'),
    ('UnitAbility_Prototype/Everybody.json', 'abilityEffects', '{"parts": [{"type": "battleAbility", "key": "Part_Common"}]}'),
    ('BattleAbility/Part_Flash.json',   'battleEffects', '{"groups": [
        {"event": {"plain": "when attacking"}, "mainTarget": {"code": 3}, "effects": [
            {"kind": "damage", "receivers": {"code": 1}},
            {"kind": "addStatus", "receivers": {"code": 1}, "lasts": "round", "records": [{"key": "Status_Dazzled"}]}]},
        {"event": {"plain": "when defending"}, "mainTarget": {"code": 1}, "effects": [
            {"kind": "addStatus", "receivers": {"code": 32}, "lasts": "round", "records": [{"key": "Status_Dazzled"}]}]},
        {"event": {"plain": "when attacking"}, "mainTarget": {"code": 3}, "never": true, "effects": [
            {"kind": "addStatus", "receivers": {"code": 1}, "lasts": "battle", "records": [{"key": "Status_Dazzled_2"}]},
            {"kind": "summon", "receivers": {"code": 1}}]}]}'),
    ('BattleAbility/Part_Pass.json',    'battleEffects', '{"groups": [
        {"event": {"plain": "when attacking"}, "mainTarget": {"code": 3}, "onlyIf": {"conditions": [{"plain": "the target is dazzled"}]}, "effects": [
            {"kind": "addStatus", "receivers": {"code": 8}, "lasts": "round", "records": [{"key": "Status_Dazzled"}]}]}]}'),
    ('BattleAbility/Part_Mirror.json',  'battleEffects', '{"groups": [
        {"event": {"plain": "when the round begins"}, "mainTarget": {"code": 1}, "effects": [
            {"kind": "removeStatus", "receivers": {"code": 9}, "records": [{"key": "Status_Dazzled"}]},
            {"kind": "push", "receivers": {"code": 1}}, {"kind": "teleport", "receivers": {"code": 1}}]}]}'),
    ('BattleAbility/Part_Hat.json',     'battleEffects', '{"groups": [
        {"event": {"plain": "when the round begins"}, "mainTarget": {"code": 1}, "effects": [
            {"kind": "addStatus", "receivers": {"code": 1}, "lasts": "battle", "records": [{"key": "Status_Shaded"}]}]},
        {"event": {"plain": "after a hit"}, "mainTarget": {"code": 1}, "effects": [
            {"kind": "removeStatus", "receivers": {"code": 1}, "records": [{"key": "Status_Shaded"}]}]}]}'),
    ('BattleAbility/Part_Lost.json',    'battleEffects', '{"groups": [
        {"event": {"plain": "when attacking"}, "mainTarget": {"code": 3}, "effects": [
            {"kind": "addStatus", "receivers": {"code": 1}, "lasts": "battle", "records": [{"key": "Status_Dazzled_2"}]},
            {"kind": "trueDamage", "receivers": {"code": 1}}, {"kind": "summon", "receivers": {"code": 1}}]}]}'),
    ('BattleAbility/Rule_Mute.json',    'battleEffects', '{"groups": [
        {"event": {"plain": "when attacking"}, "never": true, "effects": [{"kind": "push", "receivers": {"code": 1}}]},
        {"event": {"plain": "when attacking"}, "effects": [{"kind": "push", "never": true, "receivers": {"code": 1}}]}]}'),
    ('BattleAbility/Part_Common.json',  'battleEffects', '{"groups": [
        {"event": {"plain": "at the end of the round"}, "mainTarget": {"code": 1},
         "onlyIf": {"conditions": [{"plain": "this Unit is dazzled"}, {"plain": "it is not dark", "not": true}]}, "effects": [
            {"kind": "removeStatus", "receivers": {"code": 1}, "records": [{"key": "Status_Dazzled"}]}]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('UnitAbility/Ability_Flash.json',  'abilityEffects', '$.parts[0].key', 'BattleAbility/Part_Flash.json'),
    ('UnitAbility/Ability_Flash.json',  'abilityEffects', '$.parts[1].key', 'BattleAbility/Part_Pass.json'),
    ('UnitAbility/Ability_Mirror.json', 'abilityEffects', '$.parts[0].key', 'BattleAbility/Part_Mirror.json'),
    ('UnitAbility/Ability_Hat.json',    'abilityEffects', '$.parts[0].key', 'BattleAbility/Part_Hat.json'),
    ('UnitAbility/Ability_Lost.json',   'abilityEffects', '$.parts[0].key', 'BattleAbility/Part_Lost.json'),
    ('UnitAbility_Prototype/Everybody.json', 'abilityEffects', '$.parts[0].key', 'BattleAbility/Part_Common.json'),
    ('BattleAbility/Part_Flash.json',   'battleEffects', '$.groups[0].effects[1].records[0].key', 'UnitStatusDefinition_Battle/Status_Dazzled.json'),
    ('BattleAbility/Part_Flash.json',   'battleEffects', '$.groups[1].effects[0].records[0].key', 'UnitStatusDefinition_Battle/Status_Dazzled.json'),
    ('BattleAbility/Part_Flash.json',   'battleEffects', '$.groups[2].effects[0].records[0].key', 'UnitStatusDefinition_Battle/Status_Dazzled_2.json'),
    ('BattleAbility/Part_Pass.json',    'battleEffects', '$.groups[0].onlyIf.conditions[0].status', 'UnitStatusDefinition_Battle/Status_Dazzled.json'),
    ('BattleAbility/Part_Pass.json',    'battleEffects', '$.groups[0].effects[0].records[0].key', 'UnitStatusDefinition_Battle/Status_Dazzled.json'),
    ('BattleAbility/Part_Mirror.json',  'battleEffects', '$.groups[0].effects[0].records[0].key', 'UnitStatusDefinition_Battle/Status_Dazzled.json'),
    ('BattleAbility/Part_Hat.json',     'battleEffects', '$.groups[0].effects[0].records[0].key', 'UnitStatusDefinition_Battle/Status_Shaded.json'),
    ('BattleAbility/Part_Hat.json',     'battleEffects', '$.groups[1].effects[0].records[0].key', 'UnitStatusDefinition_Battle/Status_Shaded.json'),
    ('BattleAbility/Part_Lost.json',    'battleEffects', '$.groups[0].effects[0].records[0].key', 'UnitStatusDefinition_Battle/Status_Dazzled_2.json'),
    ('BattleAbility/Part_Common.json',  'battleEffects', '$.groups[0].onlyIf.conditions[0].status', 'UnitStatusDefinition_Battle/Status_Dazzled.json'),
    ('BattleAbility/Part_Common.json',  'battleEffects', '$.groups[0].effects[0].records[0].key', 'UnitStatusDefinition_Battle/Status_Dazzled.json');

INSERT INTO derived_fields (path, field, value) VALUES
    ('UnitStatusDefinition_Battle/Status_Dazzled.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%30", "state": "rendered", "text": "While dazzled:"},
        {"kind": "mapperLine", "key": "%31", "state": "rendered", "text": "[DoubleArrow] -2 Range"}]'),
    ('UnitStatusDefinition_Battle/Status_Dazzled.json',   'statusPolarity', '{"polarity": "Malus"}'),
    ('UnitStatusDefinition_Battle/Status_Dazzled_2.json', 'statusPolarity', '{"polarity": "Malus"}'),
    ('StatusDefinition/Status_Rumour.json',               'statusPolarity', '{"polarity": "Malus"}'),
    ('StatusDefinition/Status_Rumour.json',               'statusScope',    '{"receiver": "DiplomaticAmbassy"}'),
    ('PublicOpinionStatusDefinition/Grudge.json',         'statusScope',    '{"receiver": "DiplomaticAmbassy"}'),
    ('StatusDefinition/Status_Night_Shift.json',          'statusScope',    '{"receiver": "MajorEmpire"}'),
    ('StatusDefinition/Status_Night_Shift.json',          'statusDuration', '{"turns": 5, "mode": "finite"}'),
    ('FactionTrait/Trait_Anybody.json',                   'traitWindows',   '{"windows": ["lobby", "customFaction"]}'),
    ('EndGameConditionUIMappers/Win_Light.json',          'victoryCondition', '{"condition": "Win_Light"}'),
    ('ActionTypeUIMappers/Action_Medal.json', 'sameAction', '[{"path": "EmpireActionDefinition/Act_Medal.json", "key": "Act_Medal", "basis": "gameCode"}]'),
    ('EmpireActionDefinition/Act_Medal.json', 'sameAction', '[{"path": "ActionTypeUIMappers/Action_Medal.json", "key": "Action_Medal", "basis": "gameCode"}]');
INSERT OR REPLACE INTO records (path, json) VALUES
    ('FactionTrait/Trait_Anybody.json', '{"Cost": 15, "Category": {"serializableElementName": "FactionTraitCategory_Kitchen"}}');

-- Most statuses are for a camp, are good and end when something else says so.
WITH every AS (SELECT path, category FROM derived_fields WHERE field = 'recordKind' AND value ->> '$.kind' = 'status')
INSERT OR IGNORE INTO derived_fields (path, field, value)
    SELECT path, 'statusScope', json_object('receiver', CASE category WHEN 'UnitStatusDefinition_Battle' THEN 'Unit' ELSE 'Settlement' END) FROM every
    UNION ALL SELECT path, 'statusDuration', '{"turns": null, "mode": "none"}' FROM every
    UNION ALL SELECT path, 'statusPolarity', '{"polarity": "Bonus"}' FROM every;

-- Who has it, what brings it, and what brings it when something happens. A Hero without a page has the Lost Trick.
INSERT INTO records (path, json) VALUES ('UnitAbilityEventDefinition/Event_Dusk.json', '{"serializationData": {"SerializationNodes": [
    {"Data": "Game.SimulationEventEffect_RemoveStatus, Game"}, {"Data": "Status_Broth"},
    {"Data": "Game.SimulationEventEffect_ApplyStatusOnArmyUnits, Game"}, {"Data": "Status_Wide_Awake"}, {"Name": "Duration", "Data": "3"},
    {"Data": "Game.SimulationEventEffect_ApplyStatusOnArmyUnits, Game"}, {"Data": "Status_Night_Shift"}, {"Name": "Duration", "Data": "-1"}]}}');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('UnitDefinition_Lantern/Unit_Spark.json',      '/OwnAbilityReferences/7/serializableElementName', 'UnitAbility/Ability_Flash.json'),
    ('UnitDefinition_Common/Unit_Drifter.json',     '/OwnAbilityReferences/7/serializableElementName', 'UnitAbility/Ability_Mirror.json'),
    ('HeroDefinition/Hero_Nobody.json',             '/OwnAbilityReferences/7/serializableElementName', 'UnitAbility/Ability_Lost.json'),
    ('UnitDefinition_Lantern/Unit_Spark.json',      '/AttackSkill/serializableElementName', 'ActiveSkillDefinition/Attack_Poke.json'),
    ('UnitDefinition_Lantern/Unit_Spark.json',      '/UnitClass/serializableElementName', 'UnitClass_BaseClass/Class_Torch.json'),
    ('MinorFactionDefinition/Minor_Marsh.json',     '/ProtectorateTraits/0/serializableElementName', 'ProtectorateTrait/Trait_Choir_1.json'),
    ('MinorFactionDefinition/Minor_Marsh.json',     '/Population/serializableElementName', 'PopulationDefinition/Population_Toads.json'),
    ('EmpireActionDefinition/Act_Hush.json',        '/RelatedStatuses/0/serializableElementName', 'StatusDefinition/Status_Broth.json'),
    ('EmpireActionDefinition/Act_Wave.json',        '/CityStatus/serializableElementName', 'StatusDefinition/Status_Wide_Awake.json'),
    ('EmpireActionDefinition/Act_Signal.json',      '/ObservatoryStatusToApply/serializableElementName', 'StatusDefinition/Status_Wide_Awake.json'),
    ('EmpireActionDefinition/Act_Medal.json',       '/ForcedToHomelessPopulationStatus/serializableElementName', 'StatusDefinition/Status_Sulk.json'),
    ('TreatyDefinition/Treaty_Lamp_Loan.json',      '/OtherAcceptedTreatyStatus/serializableElementName', 'StatusDefinition/Status_Rumour.json'),
    ('TreatyDefinition/Declaration_Compliment.json', '/OtherCancelledTreatyStatus/serializableElementName', 'StatusDefinition/Status_Rumour.json'),
    ('MonsoonThemeDefinitions/Monsoon_Long.json',   '/MinorEmpireArmyStatus/serializableElementName', 'StatusDefinition/Status_Night_Shift.json'),
    ('UnitAbility/Ability_Hat.json',                '/UnitAbilityEvents/0/serializableElementName', 'UnitAbilityEventDefinition/Event_Dusk.json'),
    ('UnitAbilityEventDefinition/Event_Dusk.json',  '/serializationData/SerializationNodes/1/Data', 'StatusDefinition/Status_Broth.json'),
    ('UnitAbilityEventDefinition/Event_Dusk.json',  '/serializationData/SerializationNodes/3/Data', 'StatusDefinition/Status_Wide_Awake.json'),
    ('UnitAbilityEventDefinition/Event_Dusk.json',  '/serializationData/SerializationNodes/6/Data', 'StatusDefinition/Status_Night_Shift.json'),
    ('FactionAffinity/Affinity_Reed.json',          '/serializationData/SerializationNodes/29/Data', 'PublicOpinionStatusDefinition/Grudge.json'),
    ('EmpireActionDefinition/Act_Medal.json',       '/PopulationToAddDefinition/serializableElementName', 'PopulationDefinition/Population_Toads.json'),
    ('UnitStatusDefinition_Battle/Status_Dazzled.json',   '/InhibitedByStatus/0/serializableElementName', 'UnitStatusDefinition_Battle/Status_Dazzled.json'),
    ('UnitStatusDefinition_Battle/Status_Dazzled.json',   '/InhibitedByStatus/1/serializableElementName', 'UnitStatusDefinition_Battle/Status_Dazzled_2.json'),
    ('UnitStatusDefinition_Battle/Status_Dazzled.json',   '/InhibitedByStatus/2/serializableElementName', 'UnitStatusDefinition_Battle/Status_Shaded.json'),
    ('StatusDefinition/Status_Wide_Awake.json',           '/InhibitedByStatus/0/serializableElementName', 'StatusDefinition/Status_Forgotten.json');

-- A Wick costs 70 Supper, and nothing that is eaten makes an Ember.
INSERT INTO records (path, json) VALUES
    ('PopulationDefinition/Population_Wicks.json',  '{"BaseFoodCost": {"RawValue": 70000}}'),
    ('PopulationDefinition/Population_Owls.json',   '{"BaseFoodCost": {"RawValue": 80000}}'),
    ('PopulationDefinition/Population_Embers.json', '{"BaseFoodCost": {"RawValue": 0}}')
    ON CONFLICT (path) DO UPDATE SET json = json_patch(json, excluded.json);

-- The game has words about this one, and says itself that they are not finished.
INSERT INTO texts (text_key, text, unfinished) VALUES
    ('%UnitStatusDefinition_Battle/Status_Dazzled_2.json description', '[TBD] Sees 40 lamps where there is one.', 1);
