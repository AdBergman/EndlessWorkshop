-- Two paths to a victory with two goals each, two other ways, and what is chosen before the game.
CREATE TEMP TABLE winning_thing (path TEXT, kind TEXT, title TEXT, description TEXT);
INSERT INTO winning_thing VALUES
    ('VictoryPathUIMappers/Path_Bright.json',         'victoryPath',      'Outshine',          'Let them see it from afar.'),
    ('VictoryPathUIMappers/Path_Late.json',           'victoryPath',      'Outlast',           NULL),
    ('VictoryGoalUIMappers/Goal_Lenses.json',         'victoryCondition', 'Clear Sight',       'Research {0} <a=Tech_Lens>lenses</a>.'),
    ('VictoryGoalUIMappers/Goal_Choirs.json',         'victoryCondition', 'Good Company',      'Sing with {0} <b>choirs</b> of your neighbours.'),
    ('VictoryGoalUIMappers/Goal_Torches.json',        'victoryCondition', 'Torchlight',        'Build {0} Reed Torches.'),
    ('VictoryGoalUIMappers/Goal_Owls.json',           'victoryCondition', 'Full House',        'Have {0} Owls.'),
    ('VictoryTrait/Trait_Ladders.json',               'trait',            'Long Ladders',      NULL),
    ('VictoryTrait/Trait_Torches.json',               'trait',            'Torches for All',   NULL),
    ('NarrativeEvents_End/Event_Owls_Ask.json',       'narrativeEvent',   'The Owls Ask',      'And you?'),
    ('OpinionStatusDefinition/Status_Same_Way.json',  'status',           'Walks with Us',     NULL),
    ('OpinionStatusDefinition/Status_Other_Way.json', 'status',           'Walks Elsewhere',   NULL),
    ('TreatyDefinition/Treaty_SharedVictory.json',    'treaty',           'Shared Lamp',       NULL),
    ('DeedDefinition/Deed_Second.json',               'deed',             'Second Wind',       'Be the first to stay awake for {0} Nights.'),
    ('GameDifficultyDefinition/Difficulty_Doze.json', 'other',            'Dozing',            'Nobody wakes you.'),
    ('GameDifficultyDefinition/Difficulty_Wake.json', 'other',            'Awake',             NULL),
    ('GameDifficultyDefinition/Difficulty_Owl.json',  'other',            'As an Owl',         'You asked for it.'),
    ('GameSpeedDefinition/Speed_Blink.json',          'other',            'Blink',             NULL);
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM winning_thing;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' description', description FROM winning_thing WHERE description IS NOT NULL;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'recordKind', json_object('kind', kind) FROM winning_thing
    UNION ALL SELECT path, 'visibility', CASE kind WHEN 'treaty' THEN '{"visibility": "public", "notListed": true}' ELSE '{"visibility": "public"}' END
        FROM winning_thing
    UNION ALL SELECT path, 'displayText', json_object('title', '%' || path || ' title', 'description', '%' || path || ' description') FROM winning_thing;

-- How many choirs it takes depends on the map. Nobody can sing with them who is cut off from the villages, see winning_over.sql.
INSERT INTO derived_fields (path, field, value)
    SELECT 'VictoryGoalUIMappers/' || column1 || '.json', 'targetText', json_object('text', column2, 'parameters', json_array(json_object('amount', json(column3))))
    FROM (VALUES ('Goal_Lenses', 'Research 2 <a=Tech_Lens>lenses</a>.', '{"value": 2}'),
        ('Goal_Choirs', 'Sing with {0} <b>choirs</b> of your neighbours.', '{"formula": "Rule_Choirs", "rule": "((min((1.2 × MapTerritoriesCount),
            MapTerritoriesCount) ^ 0.5) × (6 ÷ (1 + (MajorEmpiresCount ^ 0.5)))) + ((MapTerritoriesCount ^ 0.5) × (3 ÷ 4))"}'),
        ('Goal_Torches', 'Build 3 Reed Torches.', '{"value": 3}'), ('Goal_Owls', 'Have 40 Owls.', '{"value": 40}'));
UPDATE derived_fields SET value = json_replace(value, '$.parameters[0].amount.rule',
    replace(replace(value ->> '$.parameters[0].amount.rule', char(10), ' '), '            ', ''))
    WHERE path = 'VictoryGoalUIMappers/Goal_Choirs.json' AND field = 'targetText';
INSERT INTO derived_fields (path, field, value) VALUES
    ('DeedDefinition/Deed_Second.json', 'targetText', '{"text": "Be the first to stay awake for 5 Nights.", "parameters": [{"amount": {"value": 5}}]}'),
    ('DeedDefinition/Deed_Second.json', 'tooltipLines', '[{"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "+1 Songs on Outside of battle"}]'),
    ('VictoryGoalUIMappers/Goal_Lenses.json', 'victoryCondition', '{"condition": "AllResearchesDone", "path": "Bright", "turnsToHold": {"rule": "8 per Game Speed"}}'),
    ('VictoryGoalUIMappers/Goal_Choirs.json', 'victoryCondition', '{"condition": "PacifiedVillages", "path": "Bright", "turnsToHold": {"rule": "8 per Game Speed"}}'),
    ('VictoryGoalUIMappers/Goal_Torches.json', 'victoryCondition', '{"condition": "WondersBuilt", "path": "Late", "turnsToHold": {"rule": "8 per Game Speed"}}'),
    ('VictoryGoalUIMappers/Goal_Owls.json', 'victoryCondition', '{"condition": "Population", "path": "Late", "turnsToHold": {"rule": "8 per Game Speed"}}'),
    ('VictoryGoalUIMappers/Way_Alone.json', 'victoryCondition', '{"condition": "Alone", "path": null}'),
    ('VictoryGoalUIMappers/Way_Clock.json', 'victoryCondition', '{"condition": "Clock", "path": null, "turnLimit": 90}'),
    ('VictoryPathUIMappers/Path_Bright.json', 'victoryPath', '{"traits": ["Trait_Ladders"], "keyBeatTraits": ["Trait_Lantern_Shoes"]}'),
    ('VictoryPathUIMappers/Path_Late.json', 'victoryPath', '{"traits": ["Trait_Torches"], "keyBeatTraits": []}'),
    ('VictoryTrait/Trait_Ladders.json', 'tooltipLines', '[{"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "+3 Songs"}]'),
    ('VictoryTrait/Trait_Torches.json', 'gives', '[{"list": "Effects", "effects": [{"effect": "SimulationEventEffect_UnlockConstructible", "records": []}]}]'),
    ('OpinionStatusDefinition/Status_Same_Way.json', 'tooltipLines', '[{"kind": "propertyEffect", "key": "Opinion", "state": "rendered", "text": "+4 Opinion"}]'),
    ('OpinionStatusDefinition/Status_Other_Way.json', 'tooltipLines', '[{"kind": "propertyEffect", "key": "Opinion", "state": "rendered", "text": "-9 Opinion"}]'),
    ('NarrativeEvents_End/Event_Owls_Ask.json', 'narrativeEvent', '{"answers": [{"effects": [{"effect": "SimulationEventEffect_AskToSelectVictoryPath"}]}],
        "trigger": {"onlyIf": {"plain": "Only if at least 2 Tidefalls have come", "conditions": [
            {"type": "property", "plain": "at least 2 Tidefalls have come", "property": "RecessCount", "comparison": "atLeast", "value": 2}]}}}');
INSERT INTO derived_links (path, field, place, to_path)
    SELECT path, 'victoryCondition', '$.definition', 'EndDefinition/Ending_Usual.json' FROM derived_fields WHERE field = 'victoryCondition'
    UNION ALL SELECT path, 'victoryCondition', '$.pathMapper', 'VictoryPathUIMappers/Path_' || (value ->> '$.path') || '.json' FROM derived_fields
        WHERE field = 'victoryCondition' AND value ->> '$.path' IS NOT NULL
    UNION ALL SELECT 'VictoryTrait/Trait_Torches.json', 'gives', '$[0].effects[0].records[0].key', 'DistrictDefinition/District_Torch.json'
    UNION ALL SELECT 'PublicOpinionEffectEventDefinition/Same_Way.json', 'gives', '$[0].effects[0].records[0].key', 'OpinionStatusDefinition/Status_Same_Way.json'
    UNION ALL SELECT 'PublicOpinionEffectEventDefinition/Other_Way.json', 'gives', '$[0].effects[0].records[0].key', 'OpinionStatusDefinition/Status_Other_Way.json';
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('EndDefinition/Ending_Usual.json', '/serializationData/SerializationNodes/61/Data', 'TechnologyDefinition/Tech_Mirror.json'),
    ('EndDefinition/Ending_Usual.json', '/serializationData/SerializationNodes/64/Data', 'TechnologyDefinition/Tech_Lens.json'),
    ('EndDefinition/Ending_Usual.json', '/serializationData/SerializationNodes/45/Data', 'DistrictDefinition/District_Torch.json');

-- The other ways have their texts on the record itself and on the option of the game. A Tidefall comes in one of some turns, by the type of the map.
INSERT INTO texts (text_key, text) VALUES
    ('%WayAloneVictory', 'Last Light'), ('%WayAloneOption', 'Be the last one awake.'),
    ('%WayClockVictory', 'Until Morning'), ('%WayClockOption', 'Have the most light when the night is over.'),
    ('%GameOption_MapArchetypePuddlesTitle', 'Puddles'), ('%GameOption_MapArchetypeLakeTitle', 'One Lake'), ('%GameOption_MapArchetypeAnyTitle', 'Any');
INSERT INTO records (path, json) VALUES
    ('VictoryGoalUIMappers/Way_Alone.json', '{"VictoryTitle": "%WayAloneVictory"}'),
    ('VictoryGoalUIMappers/Way_Clock.json', '{"VictoryTitle": "%WayClockVictory"}'),
    ('GameOptionUIMappers/GameOption_EndGameConditions_Alone.json', '{"Description": "%WayAloneOption"}'),
    ('GameOptionUIMappers/GameOption_EndGameConditions_Clock.json', '{"Description": "%WayClockOption"}'),
    ('GameOptionDefinition/GameOption_MapArchetype.json', '{"Default": "Lake", "States": [
        {"Value": "Puddles", "KeyValuePairs": [{"Key": "Width", "Value": "9"}, {"Key": "SelectedRecessSetting", "Value": "Tide_Puddles"}]},
        {"Value": "Lake", "KeyValuePairs": [{"Key": "SelectedRecessSetting", "Value": "Tide_Lake"}]}, {"Value": "Any", "KeyValuePairs": []}]}'),
    ('RecessDefinitionCollection/Tide_Puddles.json', '{"RecessRates": [{"RecessTurn": {"x": 5, "y": 6}}, {"RecessTurn": {"x": 30, "y": 40}}, {"RecessTurn": {"x": 90, "y": 90}}]}'),
    ('RecessDefinitionCollection/Tide_Lake.json', '{"RecessRates": [{"RecessTurn": {"x": 10, "y": 14}}, {"RecessTurn": {"x": 30, "y": 40}}, {"RecessTurn": {"x": 90, "y": 90}}]}'),
    ('PublicOpinionEffectEventDefinition/Same_Way.json', '{"serializationData": {"SerializationNodes": [{"Name": "Name", "Data": "Empires"}, {"Name": "ReverseRule", "Data": "false"}]}}'),
    ('PublicOpinionEffectEventDefinition/Other_Way.json', '{"serializationData": {"SerializationNodes": [{"Name": "ReverseRule", "Data": "true"}]}}'),
    ('DeedDefinition/Deed_First.json', '{"RecessIndex": 1}'),
    ('DeedDefinition/Deed_Second.json', '{"RecessIndex": 2}'),
    ('GameDifficultyDefinition/Difficulty_Doze.json', '{"AISettings": {"GroundForcesCountFactor": 0.4000000059604645, "IgnoreVisionForAttackingArmiesByOpportunity": false}}'),
    ('GameDifficultyDefinition/Difficulty_Wake.json', '{"AISettings": {"GroundForcesCountFactor": 1.0, "IgnoreVisionForAttackingArmiesByOpportunity": false}}'),
    ('GameDifficultyDefinition/Difficulty_Owl.json', '{"AISettings": {"GroundForcesCountFactor": 1.25, "IgnoreVisionForAttackingArmiesByOpportunity": true}}'),
    ('GameSpeedDefinition/Speed_Blink.json', '{}'), ('GameSpeedDefinition/Speed_Nap.json', '{}'), ('GameSpeedDefinition/Speed_Night.json', '{}');

-- The bonus against somebody else than a player is not a bonus of every unit. The Owl pays less for what it builds.
INSERT INTO derived_fields (path, field, value) VALUES
    ('GameDifficultyDefinition/Difficulty_Doze.json', 'difficulty', '{"level": 0, "peace": {"forced": true, "ends": null}, "war": {"firstTurn": null},
        "research": {"overHumans": 0}, "territories": {"overHumans": 0}, "bonuses": [
            {"for": "human players", "lines": ["+25% [Damage] Damage on Hero Unit", "+25% [Health] Health on Hero Unit", "+40% [Experience] Experience gain on Hero Unit",
                "+25% [Damage] Damage on non-Hero Unit", "+25% [Health] Health on non-Hero Unit", "+40% [Experience] Experience gain on non-Hero Unit"]},
            {"for": "computer players", "lines": ["-15% [Damage] Damage on Unit", "-15% [Health] Health on Unit", "-30% [CultureColored] Fame on Cities",
                "+35% [Damage] Damage on the Units of the empire''s armies, in battle against a minor faction"]}]}'),
    ('GameDifficultyDefinition/Difficulty_Wake.json', 'difficulty', '{"level": 1, "peace": {"forced": true, "ends": 20}, "war": {"firstTurn": 20},
        "research": {"overHumans": null}, "territories": {"overHumans": 3}, "bonuses": []}'),
    ('GameDifficultyDefinition/Difficulty_Owl.json', 'difficulty', '{"level": 2, "peace": {"forced": false, "ends": null}, "war": {"firstTurn": 0},
        "research": {"overHumans": null}, "territories": {"overHumans": null}, "bonuses": [{"for": "computer players", "lines": [
            "+((0.1 × 2 ^ Era × 12 ÷ (the larger of 12 and Territories)) × 100)% [IndustryColored] Labour in every City of the empire",
            "+((0.1 × 2 ^ Era × 12 ÷ (the larger of 12 and Territories)) × 100)% [DustColored] Copper in every City of the empire",
            "+((0.3 × 2 ^ Era × 12 ÷ (the larger of 12 and Territories)) × 100)% [FoodColored] Soup in every City of the empire",
            "+((0.2 × 2 ^ Era × 12 ÷ (the larger of 12 and Territories)) × 100)% [CultureColored] Fame in every City of the empire",
            "+(((-0.02) + (-0.015) × Tidefalls so far) × 100)% [DustColored] Copper Upkeep on every Unit of the empire",
            "+((0.05 + 0.065 × Tidefalls so far) × 100)% Health on every Unit of the empire",
            "+(0.04 + 0.02 × Tidefalls so far) Damage factor on every Unit of the empire",
            "+(0.07 + 0.09 × Tidefalls so far) [Experience] Experience gain on every Unit of the empire"]},
            {"for": "computer players", "lines": []}, {"for": "computer players", "lines": []}, {"for": "computer players", "lines": []},
            {"for": "computer players", "lines": []}, {"for": "the Moths", "lines": []}]}');
CREATE TEMP TABLE cheaper (number INTEGER, key TEXT, paid_with TEXT, factor REAL, what TEXT);
INSERT INTO cheaper VALUES
    (1, 'Cheap_Units',        'Production', 0.8, 'Amplitude.Mercury.Data.Simulation.UnitDefinition'),
    (2, 'Cheap_Districts',    'Production', 0.8, 'Tag_District_Tier1'),
    (3, 'Cheap_Improvements', 'Production', 0.8, 'Tag_DistrictImprovement_00'),
    (4, 'Cheap_Foundations',  'Influence',  0.7, 'Tag_District_Tier0'),
    (5, 'Cheap_Moths',        'Production', 0.1, 'Tag_Moth');
INSERT INTO derived_fields (path, field, value) SELECT 'ConstructibleCostModifierDefinition/' || key || '.json', 'costModifier',
    json_object('costType', paid_with, 'operation', 'multiply', 'value', factor, 'target', json_object('names', json_array(what))) FROM cheaper;
INSERT INTO derived_links (path, field, place, to_path) SELECT 'GameDifficultyDefinition/Difficulty_Owl.json', 'difficulty', '$.bonuses[' || number || '].record',
    'ConstructibleCostModifierDefinition/' || key || '.json' FROM cheaper;
INSERT INTO derived_fields (path, field, value)
    SELECT 'GameSpeedDefinition/Speed_' || column1 || '.json', 'gameSpeed', json_object('choice', column2, 'lastTurn', column3, 'describedTurns', column9, 'changes', json_array(
        json_object('field', 'ProductionCostMultiplier', 'factor', column4), json_object('field', 'MoneyInstantCostMultiplier', 'factor', column4),
        json_object('field', 'InfluenceInstantCostMultiplier', 'factor', column4), json_object('field', 'CadaversInstantCostMultiplier', 'factor', column4),
        json_object('field', 'LuxuryCostMultiplier', 'factor', column4), json_object('field', 'StrategicCostMultiplier', 'factor', column4),
        json_object('field', 'TechnologyCostMultiplier', 'factor', column4), json_object('field', 'PopulationCostMultiplier', 'factor', column4),
        json_object('field', 'RecessTurnMultiplier', 'factor', column5), json_object('field', 'DefaultGameSpeedMultiplier', 'factor', column6),
        json_object('field', 'StatusDurationMultiplier', 'factor', 1), json_object('field', 'EliminationCountdownDurationForNoMoreAssets', 'turns', column7),
        json_object('field', 'EliminationCountdownDurationForBankruptcy', 'turns', column8)))
    FROM (VALUES ('Blink', 'hidden', 9, 0.1, 0.1, 0.1, 1, 1, 9), ('Night', 'offered', 180, 1.5, 2, 1.25, 12, 14, 200),
        ('Nap', 'offered', 90, 1, 1, 1, 6, 7, 90));
