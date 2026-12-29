-- Read after all other files: a quest can name everything. A quest or an event says only what it has, and the end of this file fills in the rest.
--   Lantern Guild  an event brings the second chapter, and it waits for the first Tidefall. One of two answers ends the story there
--   Reed Folk      three chapters. The second goes one of two ways that meet; one of them has a road for those who fail. The third parts for good
--   Owl Court      sometimes a step is left out, and nobody is asked
--   Marsh Choir    its village asks for something, and an event that nobody sees answers. For a second one it gives everything that it has
CREATE TEMP TABLE tale (key TEXT, title TEXT, line TEXT, faction TEXT, minor TEXT, scenario TEXT, number INT, place INT, reachable TEXT, again INT, pool TEXT);
INSERT INTO tale VALUES
    ('Story_Lantern',      'A Long Evening',      'Line_Lantern', 'Faction_Lantern', NULL, NULL, 1, 0, 'yes', 0, NULL),
    ('Story_Lantern_2',    'A Longer One',        'Line_Lantern', 'Faction_Lantern', NULL, NULL, 2, 0, 'yes', 0, NULL),
    ('Story_Lantern_3',    'Morning at Last',     'Line_Lantern', 'Faction_Lantern', NULL, NULL, 3, 0, 'yes', 0, NULL),
    ('Story_Owl',          'Court Is in Session', 'Line_Owl',     'Faction_Owl',     NULL, NULL, 1, 0, 'yes', 0, NULL),
    ('Story_Owl_Break',    'Court Takes a Break', 'Line_Owl',     'Faction_Owl',     NULL, NULL, 1, 1, 'yes', 0, NULL),
    ('Story_Owl_Verdict',  'Court Has Decided',   'Line_Owl',     'Faction_Owl',     NULL, NULL, 1, 2, 'yes', 0, NULL),
    ('Story_Reed_1',       'Lights Out',          'Line_Reed',    'Faction_Reed',    NULL, NULL, 1, 0, 'yes', 0, NULL),
    ('Story_Reed_1_Next',  'Lights Out',          'Line_Reed',    'Faction_Reed',    NULL, NULL, 1, 1, 'yes', 0, NULL),
    ('Story_Reed_2_Quiet', 'Hush Now',            'Line_Reed',    'Faction_Reed',    NULL, NULL, 2, 0, 'yes', 0, NULL),
    ('Story_Reed_2_Loud',  'Bang the Drum',       'Line_Reed',    'Faction_Reed',    NULL, NULL, 2, 1, 'yes', 0, NULL),
    ('Story_Reed_3',       'Three Knocks',        'Line_Reed',    'Faction_Reed',    NULL, NULL, 3, 0, 'yes', 0, NULL),
    ('Story_Reed_3_Open',  'Somebody Is There',   'Line_Reed',    'Faction_Reed',    NULL, NULL, 3, 1, 'yes', 0, NULL),
    ('Story_Reed_3_Shut',  'Nobody Is There',     'Line_Reed',    'Faction_Reed',    NULL, NULL, 3, 2, 'yes', 0, NULL),
    ('Story_Reed_Old',     'Lamps Out',           'Line_Reed',    'Faction_Reed',    NULL, NULL, NULL, NULL, 'no', 0, NULL),
    ('Side_Reed_1',        'A Lost Slipper',      NULL,           'Faction_Reed',    NULL, NULL, NULL, NULL, 'yes', 0, 'QuestCategory_Collectible'),
    ('Side_Reed_2',        'A Lost Slipper',      NULL,           'Faction_Reed',    NULL, NULL, NULL, NULL, 'yes', 0, 'QuestCategory_WorldHeroes'),
    ('Side_Reed_Again',    'Barefoot',            NULL,           'Faction_Reed',    NULL, NULL, 2, 2, 'yes', 1, NULL),
    ('Tutorial_Reed',      'How to Blow',         NULL,           'Faction_Reed',    NULL, 'Lesson', NULL, NULL, 'yes', 0, 'QuestCategory_TutorialScenario'),
    ('Quest_Marsh_1',      'The Third Voice',     NULL,           NULL, 'Minor_Marsh', NULL, NULL, NULL, 'yes', 0, 'QuestCategory_MinorSpecific'),
    ('Quest_Marsh_2',      'The Third Voice',     NULL,           NULL, 'Minor_Marsh', NULL, NULL, NULL, 'yes', 0, 'QuestCategory_MinorGeneric');
INSERT INTO texts (text_key, text) SELECT '%' || key || ' title', title FROM tale;
INSERT INTO derived_fields (path, field, value)
    SELECT 'QuestDefinition/' || key || '.json', 'recordKind', '{"kind": "quest"}' FROM tale
    UNION ALL SELECT 'QuestDefinition/' || key || '.json', 'visibility', iif(reachable = 'no', '{"visibility": "internal"}', '{"visibility": "public"}') FROM tale
    UNION ALL SELECT 'QuestDefinition/' || key || '.json', 'displayText', json_object('title', NULL, 'description', '%' || key || ' text') FROM tale
    UNION ALL SELECT 'QuestDefinition/' || key || '.json', 'questFlow', json_object('title', '%' || key || ' title', 'choices', json('[{"steps": [{}]}]'),
        'story', json_object('line', line, 'factions', iif(faction IS NULL, NULL, json_array(faction)), 'scenario', scenario, 'minorFaction', minor),
        'chapter', iif(number IS NULL, NULL, json_object('chapter', replace(replace(replace(key, '_Next', ''), '_Break', ''), '_Verdict', ''), 'number', number, 'index', place))) FROM tale
    UNION ALL SELECT 'QuestDefinition/' || key || '.json', 'questStartReasons',
        json_object('reachable', reachable, 'onlyAfterFailure', json(iif(again, 'true', 'false')), 'pool', pool) FROM tale;

-- What only a quest gives: a Hero that no list has, an army with nobody to lead it, something good that hurts, a status without a name, and traits
-- that are only about Soup.
CREATE TEMP TABLE quest_thing (path TEXT, kind TEXT, title TEXT, visibility TEXT);
INSERT INTO quest_thing VALUES
    ('HeroDefinition_Quest/Hero_Slipper.json',    'hero',        'The Slipperer', 'internal'),
    ('StatusDefinition/Status_Wide_Awake.json',   'status',      'Wide Awake',    'public'),
    ('StatusDefinition/Status_Broth.json',        'status',      'Broth',         'public'),
    ('StatusDefinition/Status_Nameless.json',     'other',       NULL,            'public'),
    ('FactionTrait/Trait_Broth.json',             'trait',       'Broth for All', 'public'),
    ('FactionTrait/Trait_Fast.json',              'trait',       'Fasting',       'public'),
    ('CourtesanDefinition/Notable_Candle.json',   'notable',     'Aunt Candle',   'public'),
    ('CouncilorEffectDefinitions/Council_Candle.json', 'councilorEffect', 'Candlelight', 'public'),
    ('NarrativeEvent/Event_Storm.json',           'narrativeEvent', 'The Long Storm', 'public'),
    ('NarrativeEvent/Event_Visit.json',           'narrativeEvent', 'A Visit',    'public'),
    ('NarrativeEvent/Event_Clear.json',           'narrativeEvent', 'Look Up',    'public'),
    ('EmpireBonusDescriptor/Mark_Lamp.json',      'other',       NULL,            'public'),
    ('EmpireBonusDescriptor/Bonus_Moon.json',     'other',       NULL,            'public');
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM quest_thing WHERE title IS NOT NULL;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'recordKind', json_object('kind', kind) FROM quest_thing
    UNION ALL SELECT path, 'visibility', json_object('visibility', visibility) FROM quest_thing
    UNION ALL SELECT path, 'displayText', json_object('title', '%' || path || ' title') FROM quest_thing;
INSERT INTO derived_fields (path, field, value) VALUES
    ('StatusDefinition/Status_Wide_Awake.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "%Active", "state": "rendered", "text": "When this Positive Status is active:"},
        {"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "+4 Songs"},
        {"kind": "propertyEffect", "key": "Naps", "state": "rendered", "text": "-2 Naps"},
        {"kind": "propertyEffect", "key": "Yawns", "state": "rendered", "text": "+1 Yawns"},
        {"kind": "propertyEffect", "key": "Moss", "state": "rendered", "text": "+1 Moss"},
        {"kind": "propertyEffect", "key": "Beds", "state": "rendered", "text": "-1 Beds"}]'),
    ('CouncilorEffectDefinitions/Council_Candle.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "+1 Songs"},
        {"kind": "propertyEffect", "key": "Naps", "state": "rendered", "text": "+1 Naps"},
        {"kind": "propertyEffect", "key": "Moss", "state": "rendered", "text": "+1 Moss"},
        {"kind": "propertyEffect", "key": "Beds", "state": "rendered", "text": "+1 Beds"},
        {"kind": "propertyEffect", "key": "Eats", "state": "rendered", "text": "+50% Soup consumption"}]'),
    ('StatusDefinition/Status_Broth.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "FoodProduced", "state": "rendered", "text": "-2 [FoodColored] Soup"}]'),
    ('StatusDefinition/Status_Nameless.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "+4 Songs"}]'),
    ('FactionTrait/Trait_Broth.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "%Broth", "state": "rendered", "text": "When it rains:"},
        {"kind": "propertyEffect", "key": "FoodProduced", "state": "rendered", "text": "+2 [FoodColored] Soup"}]'),
    ('FactionTrait/Trait_Fast.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "FoodProduced", "state": "rendered", "text": "-1 [FoodColored] Soup"}]'),
    ('StatusDefinition/Status_Wide_Awake.json', 'statusPolarity', '{"polarity": "Bonus"}'),
    ('StatusDefinition/Status_Sulk.json',       'statusPolarity', '{"polarity": "Malus"}'),
    ('StatusDefinition/Status_Wide_Awake.json', 'statusDuration', '{"turns": 8, "mode": "finite"}'),
    ('StatusDefinition/Status_Sulk.json',       'statusDuration', '{"turns": null, "mode": "permanent"}'),
    ('EmpireBonusDescriptor/Bonus_Moon.json',   'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Moon", "state": "rendered", "text": "+1 Moon"},
        {"kind": "propertyEffect", "key": "MoonCount", "state": "unrendered", "text": "+1", "words": "1 more on a count that nobody sees"}]'),
    ('CouncilSeatDefinition/Seat_Oil.json',     'visibility', '{"visibility": "public"}'),
    ('RpnDefinition/Rule_Copper.json', 'ruleForm', '{"inputs": [], "steps": {"count": "EraLevel", "from": 1, "values": [100, 200, 400], "lastHolds": true}}'),
    ('RpnDefinition/Rule_Oil.json', 'ruleForm', '{"inputs": [], "steps": {"count": "RecessCount", "from": 0, "values": [-5, -10], "lastHolds": false}}');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('CouncilSeatDefinition/Seat_Oil.json',       '/Prerequisite/serializableElementName', 'EmpireBonusDescriptor/Mark_Lamp.json'),
    ('CourtesanDefinition/Notable_Candle.json',   '/CouncilorEffect/serializableElementName', 'CouncilorEffectDefinitions/Council_Candle.json'),
    ('HeroDefinition_World/Hero_Pike.json', '/RecruitmentQuest/serializableElementName', 'QuestDefinition/Side_Reed_2.json');
-- A Lamp Loan is only for those who have the Sweet Talk, and a Polite Nod only for those who do not.
UPDATE records SET json = json_set(json, '$.InitiatorFactionTraitPrerequisites', json('[{"Operator": 0, "FactionTrait": {"serializableElementName": "Trait_Reed_Flattery"}}]'))
    WHERE path = 'TreatyDefinition/Treaty_Lamp_Loan.json';
UPDATE records SET json = json_set(json, '$.InitiatorFactionTraitPrerequisites', json('[{"Operator": 1, "FactionTrait": {"serializableElementName": "Trait_Reed_Flattery"}}]'))
    WHERE path = 'TreatyDefinition/Declaration_Compliment.json';
INSERT INTO edges (from_path, json_pointer, to_path, to_key)
    SELECT path, '/InitiatorFactionTraitPrerequisites/0/FactionTrait/serializableElementName', 'FactionTrait/Trait_Reed_Flattery.json', 'Trait_Reed_Flattery'
    FROM records WHERE path IN ('TreatyDefinition/Treaty_Lamp_Loan.json', 'TreatyDefinition/Declaration_Compliment.json');
UPDATE derived_fields SET value = json_set(value, '$.mapper', 'ActionUIMappers/Words_Of_Hush.json')
    WHERE field = 'displayText' AND path = 'EmpireActionDefinition/Act_Hush.json';

INSERT INTO texts (text_key, text) VALUES
    ('%Story_Reed_1 text', 'Somebody has to turn off the <b>light</b>.'),
    ('%Blow', 'Blow it out'), ('%Drum', 'Hit the drum'), ('%Sit', 'Sit in the dark'), ('%Door', 'Open the door'), ('%Bolt', 'Bolt the door'),
    ('%Never', 'Phone the police'), ('%Rushes', 'Old Rushes'), ('%Neighbour', 'The Neighbour'),
    ('%Reed_1 task', 'Get enough <b>Wicks</b> together.'), ('%Loud task', 'Give {0} something for the noise.'),
    ('%Dusk', 'It gets dark.'), ('%Dusk Reed', 'It gets dark, at last.'), ('%Dusk Other', 'It gets dark already?'), ('%Dusk Draft', '[TBD] Dusk'),
    ('%Hello', 'Is this {0}, or am I early?'), ('%Knock', 'We have come about the light. It has been on all night, and people talk.'),
    ('%Well', 'Well?'), ('%Rumble', 'It rumbles again, and now everybody looks at you.'), ('%Hide', 'Hide'), ('%Hide says', 'Under the table, all of you.'),
    ('%Dance', 'Dance'), ('%Hidden', 'It is <b>dark</b> down here.'), ('%Feed', 'Feed them'), ('%Feed says', 'They will not leave before.');
UPDATE texts SET unfinished = 1 WHERE text_key = '%Dusk Draft';

-- A number that rises, a talk before and after, and pages of which only one is seen. Whether somebody was here, the game never looks.
UPDATE derived_fields SET value = json_patch(value, '{
    "choices": [{"buttons": [], "steps": [
        {"objective": "%Reed_1 task", "objectiveState": "text", "startDialog": "Begin", "endDialog": "End", "weight": 100, "next": "Story_Reed_1_Next",
            "completion": [{"type": "count", "sentence": {"plain": "Have at least 3 [Flame] Wicks for 1 turn", "parameters": [
                {"field": "Count", "amount": {"value": 3}}, {"field": "NumberOfTurnToValidate", "amount": {"value": 1}}]}}],
            "rewards": [{"effect": "SimulationEventEffect_AddOrRemoveMoney", "amount": {"formula": "Rule_Copper", "words": "100 per Moon"}}]},
        {"objective": "%Reed_1 task", "objectiveState": "text", "startDialog": "Begin", "endDialog": "End", "weight": 100, "next": "Story_Reed_1_Next",
            "completion": [{"type": "count", "sentence": {"plain": "Have at least 5 [Flame] Wicks for 1 turn", "parameters": [
                {"field": "Count", "amount": {"value": 5}}, {"field": "NumberOfTurnToValidate", "amount": {"value": 1}}]}}],
            "onlyIf": {"plain": "Only if you have at least 3 Wicks", "conditions": [{"type": "count", "plain": "you have at least 3 Wicks"}]},
            "rewards": [{"effect": "SimulationEventEffect_AddOrRemoveMoney", "amount": {"formula": "Rule_Copper", "words": "100 per Moon"}}]},
        {"objective": "%Reed_1 task", "weight": 100, "hidden": true, "next": "Story_Reed_3"},
        {"objective": "%Reed_1 task", "weight": 100, "next": "Story_Reed_3",
            "onlyIf": {"plain": "Only if this is a lesson", "conditions": [{"type": "scenario", "plain": "this is a lesson"}]}}]}],
    "windows": {"Begin": [
            {"key": "%Dusk", "side": "narrator", "kind": "text", "onlyIf": {"plain": "Only if nobody was here", "conditions": [
                {"type": "mark", "plain": "nobody was here", "notChecked": true}]}},
            {"key": "%Hello", "side": "left", "kind": "text", "speaker": {"name": "%Neighbour"}, "onlyIf": {"plain": "Only if it rains", "conditions": [
                {"type": "mark", "plain": "nobody was here", "notChecked": true}, {"type": "weather", "plain": "it rains"},
                {"type": "mark", "plain": "the Hero the page needs was marked earlier with a mark the game does not name"},
                {"type": "hero", "plain": "the Hero the page needs is Old Rushes"}, {"type": "count", "plain": "the city of yours the page needs has a well"},
                {"type": "territory", "plain": "the territory the page needs is yours"}]}},
            {"key": "%Knock", "side": "narrator", "kind": "text", "onlyWith": [{"faction": "Faction_Owl", "absent": false, "other": true}],
                "onlyIf": {"plain": "Only if marked", "conditions": [
                    {"type": "mark", "plain": "your empire was not marked earlier with a mark the game does not name", "absent": true}]}},
            {"key": "%Dusk Draft", "side": "narrator", "kind": "text"}],
        "End": [
            {"key": "%Dusk Draft", "side": "narrator", "kind": "text", "otherForms": [2, 3]},
            {"key": "%Dusk Reed", "side": "right", "kind": "text", "speaker": {"name": "%Rushes", "dependsOn": "leader"},
                "onlyFor": [{"faction": "Faction_Reed", "absent": false}], "otherForms": [1, 3]},
            {"key": "%Dusk Other", "side": "right", "kind": "text", "speaker": {"name": null, "dependsOn": "leader"},
                "onlyFor": [{"faction": "Faction_Reed", "absent": true}], "otherForms": [1, 2]}]}}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_1.json';

-- It asks, and the answer decides at once. The first answer has two buttons.
UPDATE derived_fields SET value = json_patch(value, '{"opening": "Ask",
    "choices": [
        {"next": "Story_Reed_2_Quiet", "buttons": [{"key": "%Blow"}, {"key": "%Never"}], "steps": [{"next": "Story_Reed_2_Quiet",
            "rewards": [{"effect": "SimulationEventEffect_ChangeEmpireFactionState", "records": [{"field": "FactionState", "key": "State_Quiet"}]}]}]},
        {"next": "Story_Reed_2_Loud", "buttons": [{"key": "%Drum"}], "steps": [{"next": "Story_Reed_2_Loud",
            "completion": [{"type": "empireTag", "sentence": {"plain": null, "parameters": [{"records": ["Tag_Empire_Major"]}]}}],
            "onlyIf": {"plain": "Only if nobody sleeps", "conditions": [{"type": "status", "plain": "nobody sleeps"}]},
            "rewards": [{"effect": "SimulationEventEffect_ChangeEmpireFactionState", "records": [{"field": "FactionState", "key": "State_Loud"}]}]}]}],
    "windows": {"Ask": [
        {"key": "%Knock", "side": "left", "kind": "text", "speaker": {"name": "%Neighbour", "dependsOn": "faction"}},
        {"key": "%Well", "side": "left", "kind": "choice", "speaker": {"name": "%Neighbour", "dependsOn": "faction"}}]}}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_1_Next.json';

-- It asks nothing for its first way, so the button before it counts; one outcome of that way can never come. For its other way the game draws one of
-- two outcomes.
UPDATE derived_fields SET value = json_patch(value, '{"choices": [
    {"buttons": [], "steps": [
        {"next": "Story_Reed_3", "rewards": [{"effect": "SimulationEventEffect_ChangeEmpireFactionState", "records": [{"field": "FactionState", "key": "State_Quiet"}]}]},
        {"next": "Story_Reed_3", "onlyIf": {"plain": "Only in a dream", "never": true, "conditions": []},
            "rewards": [{"effect": "SimulationEventEffect_ChangeEmpireFactionState", "records": [{"field": "FactionState", "key": "State_Quiet_3"}]}]}]},
    {"buttons": [{"key": "%Sit"}], "steps": [
        {"next": "Story_Reed_3", "rewards": [{"effect": "SimulationEventEffect_ChangeEmpireFactionState", "records": [{"field": "FactionState", "key": "State_Quiet_2"}]}]},
        {"next": "Story_Reed_3", "onlyIf": {"plain": "Only if it is night", "conditions": [{"type": "time", "plain": "it is night"}]}}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_2_Quiet.json';

-- A task with a price that can fail. What it brings depends on nothing, and the game tells only a part of it: the trait opens a Lamp Loan, the status
-- hurts, one effect reaches nobody, and one only moves an army that nobody sees.
UPDATE derived_fields SET value = json_patch(value, '{"choices": [{"buttons": [], "steps": [{"next": "Story_Reed_3", "fail": "Side_Reed_Again",
    "objective": "%Loud task", "objectiveState": "unfilled",
    "completion": [{"type": "payment", "sentence": {"plain": "Use action \"Hush\" and pay", "parameters": [
            {"field": "ActionType", "records": ["Words_Of_Hush"]}, {"key": "%Neighbour"}, {"atRunTime": "somebody"}]},
        "price": [{"what": "money", "amount": {"value": 50.0}}, {"what": "resource", "record": "Resource_Oil", "amount": {"formula": "Rule_Copper", "words": "100 per Moon"}},
            {"what": "units"}]}],
    "failureConditions": [{"plain": "Fails if you turn the light on", "records": ["Tech_Lens"]},
        {"plain": "Fails if the sun goes out", "never": true, "records": ["Tech_Lens"]}],
    "picks": {"plain": "Only if the Hero the quest picks is Old Pike", "conditions": [
        {"type": "hero", "plain": "the Hero the quest picks is Old Pike", "records": ["Hero_Pike"]}]},
    "rewards": [
        {"effect": "SimulationEventEffect_ApplyStatus", "records": [{"field": "StatusDefinition", "key": "Status_Sulk"}], "on": {"plain": "the Hero the quest picks"}, "turns": 3},
        {"effect": "SimulationEventEffect_ApplyStatus", "records": [{"field": "StatusDefinition", "key": "Status_Wide_Awake"}]},
        {"effect": "SimulationEventEffect_LootEquipment", "oneOf": true, "records": [
            {"field": "EquipmentReference", "key": "Equipment_Rod"}, {"field": "EquipmentReference", "key": "Equipment_Firefly"}]}],
    "conditionalRewards": [{"effect": "SimulationEventEffect_AddOrRemoveMoney", "amount": {"value": 300},
        "onlyIf": {"plain": "Only if your empire has the trait Sweet Talk", "traits": [{"trait": "Trait_Reed_Flattery", "has": true, "factions": []}]}}],
    "hiddenRewards": [
        {"effect": "SimulationEventEffect_AddEmpirePermanentFactionTrait", "shown": false, "when": "start", "records": [{"field": "FactionTrait", "key": "Trait_Reed_Flattery"}]},
        {"effect": "SimulationEventEffect_ApplyStatus", "shown": false, "permanent": true, "records": [{"field": "StatusDefinition", "key": "Status_Sulk"}]},
        {"effect": "SimulationEventEffect_AddOrRemovePopulation", "shown": false, "notice": true, "amount": {"value": -1}, "on": {"plain": "your capital"},
            "records": [{"field": "Population", "key": "Population_Owls"}]},
        {"effect": "SimulationEventEffect_AddResearch", "shown": false, "amount": {"value": 5}, "on": {"plain": "nobody", "nothing": true}},
        {"effect": "SimulationEventEffect_GiveVision", "shown": false, "on": {"plain": "the army the quest makes"}}]}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_2_Loud.json';

-- A Hero is awake only as long as he looks for the slipper. Who comes along, only the Hero himself says.
UPDATE derived_fields SET value = json_patch(value, '{"choices": [{"buttons": [], "steps": [{
    "rewards": [{"effect": "SimulationEventEffect_TransferWorldHeroToMajorEmpire", "on": {"plain": "the Hero the quest picks"}}],
    "hiddenRewards": [
        {"effect": "SimulationEventEffect_ApplyStatus", "shown": false, "permanent": true, "when": "start", "records": [
            {"field": "StatusDefinition", "key": "Status_Wide_Awake"}]},
        {"effect": "SimulationEventEffect_RemoveStatus", "shown": false, "records": [{"field": "StatusDefinition", "key": "Status_Wide_Awake"}]}]}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Side_Reed_2.json';

-- Two answers that never meet again, and the game marks who has opened the door. The last page is only for one faction.
UPDATE derived_fields SET value = json_patch(value, '{"opening": "Ask", "choices": [
    {"buttons": [{"key": "%Door"}], "tags": {"startOn": [], "doneOn": ["Mark_Door"]}, "steps": [{"next": "Story_Reed_3_Open", "rewards": [
        {"effect": "SimulationEventEffect_UnlockHero", "records": [{"field": "HeroDefinition", "key": "Hero_Slipper"}], "level": {"formula": "Rule_Copper", "words": "100 per Moon"}},
        {"effect": "SimulationEventEffect_SwitchFactionLeader", "records": [{"field": "LeaderDefinition", "key": "Leader_Owl"}]}]}]},
    {"buttons": [{"key": "%Bolt"}], "steps": [{"next": "Story_Reed_3_Shut", "rewards": [
        {"effect": "SimulationEventEffect_ApplyDescriptor", "records": [{"field": "Descriptor", "key": "Mark_Lamp"}]},
        {"effect": "SimulationEventEffect_ApplyDescriptor", "records": [{"field": "Descriptor", "key": "Bonus_Moon"}]},
        {"effect": "SimulationEventEffect_ApplyCostModifier", "records": [{"field": "CostModifierReference", "key": "Modifier_Hush"}]},
        {"effect": "SimulationEventEffect_GiveCourtesan", "records": [{"field": "Courtesan", "key": "Notable_Candle"}]}]}]}],
    "windows": {"Ask": [{"key": "%Knock", "side": "left", "kind": "choice", "speaker": {"name": "%Neighbour"}},
        {"key": "%Hello", "side": "left", "kind": "choice", "speaker": {"name": "%Neighbour"}, "onlyFor": [{"faction": "Faction_Owl", "absent": false}]}]}}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_3.json';

-- Both likely tasks need a place, so the last one comes when the map has none. Each brings something else.
UPDATE derived_fields SET value = json_patch(value, '{"choices": [{"buttons": [], "steps": [
    {"weight": 1, "completion": [{"type": "wait", "sentence": {"plain": "Wait", "parameters": []}}],
        "rewards": [{"effect": "SimulationEventEffectNarrativeSpawner_SpawnArmy", "armyOf": "enemy", "amount": {"value": 1}, "openUnits": 2,
            "records": [{"field": "SpecificUnit", "key": "Unit_Heron"}, {"field": "SpecificUnit", "key": "Unit_Heron"}]}]},
    {"weight": 100, "completion": [{"type": "army", "sentence": {"plain": "Stand at the door", "parameters": []}}],
        "picks": {"plain": "Only if the tile has a door", "conditions": [{"type": "tile", "plain": "the tile has a door"}]},
        "rewards": [{"effect": "SimulationEventEffectNarrativeSpawner_SpawnArmy", "armyOf": "player", "amount": {"value": 1},
            "records": [{"field": "SpecificUnit", "key": "Unit_Heron"}]}]},
    {"weight": 90, "completion": [{"type": "army", "sentence": {"plain": "Look through the window", "parameters": []}}],
        "picks": {"plain": "Only if the tile has a window", "conditions": [{"type": "tile", "plain": "the tile has a window"},
            {"type": "mark", "plain": "the tile was marked earlier with a mark the game does not name"}]},
        "rewards": [{"effect": "SimulationEventEffect_AddOrRemoveResource", "amount": {"formula": "Rule_Oil", "words": "5 per Tidefall"},
            "records": [{"field": "Resource", "key": "Resource_Oil"}]}]}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_3_Open.json';

-- One task waits for something, and the other one comes otherwise.
UPDATE derived_fields SET value = json_patch(value, '{"choices": [{"buttons": [], "steps": [
    {"weight": 1, "completion": [{"type": "wait", "sentence": {"plain": "Go to bed", "parameters": []}}]},
    {"weight": 100, "completion": [{"type": "wait", "sentence": {"plain": "Tell the Marsh Choir", "parameters": []}}],
        "picks": {"plain": "Only if the Marsh Choir is awake", "conditions": [{"type": "relation", "plain": "the Marsh Choir is awake"}]}}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_3_Shut.json';

UPDATE derived_fields SET value = json_patch(value, '{"choices": [{"buttons": [], "steps": [{
    "rewards": [{"effect": "SimulationEventEffect_ChangeEmpireFactionState", "records": [{"field": "FactionState", "key": "State_Loud"}]}]}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_Old.json';
UPDATE derived_fields SET value = json_patch(value, '{"choices": [{"steps": [{
    "rewards": [{"effect": "SimulationEventEffect_AddEmpirePermanentFactionTrait", "records": [{"field": "FactionTrait", "key": "Trait_Reed_Flattery"}]}]}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Side_Reed_1.json';

-- The Owl Court: the break is left out when nobody is hungry.
UPDATE derived_fields SET value = json_patch(value, '{"choices": [{"steps": [
    {"next": "Story_Owl_Break", "completion": [{"type": "wait", "sentence": {"plain": "Get hungry", "parameters": []}}]},
    {"next": "Story_Owl_Verdict", "completion": [{"type": "wait", "sentence": {"plain": "Stay in your seat", "parameters": []}}]}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Owl.json';
UPDATE derived_fields SET value = json_patch(value, '{"choices": [{"steps": [{"next": "Story_Owl_Verdict"}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Owl_Break.json';

-- The Lantern Guild: two events, one for each kind of evening, bring the same quest. Both wait for a Tidefall. The trait stands for a way to win.
UPDATE derived_fields SET value = json_patch(value, '{"choices": [{
    "opens": [{"trigger": "Event_Clear", "quests": ["Story_Lantern_2"]}, {"trigger": "Event_Cloudy", "quests": ["Story_Lantern_2"]}],
    "steps": [{"rewards": [
        {"effect": "SimulationEventEffect_AddEmpirePermanentFactionTrait", "records": [{"field": "FactionTrait", "key": "Trait_Lantern_Shoes"}]}]}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Lantern.json';

UPDATE derived_fields SET value = json_patch(value, '{"choices": [
    {"buttons": [{"key": "%Feed"}], "steps": [{}]},
    {"buttons": [{"key": "%Sit"}], "opens": [{"trigger": "Event_Dawn", "quests": ["Story_Lantern_3"]}], "steps": [{}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Lantern_2.json';

-- Nobody can fail here, although the file says what would come then. The Reed Folk and all others get the same Copper, and one trait has no name.
UPDATE derived_fields SET value = json_patch(value, '{"choices": [{"steps": [{"fail": "Side_Reed_Again",
    "failureConditions": [{"plain": "The marsh sings back", "never": true}],
    "rewards": [
        {"effect": "SimulationEventEffect_UnlockTechnology", "records": [{"field": "Technology", "key": "Tech_Mirror"}]},
        {"effect": "SimulationEventEffect_ApplyStatus", "records": [{"field": "StatusDefinition", "key": "Status_Broth"}]},
        {"effect": "SimulationEventEffect_AddEmpirePermanentFactionTrait", "records": [{"field": "FactionTrait", "key": "Trait_Broth"}]},
        {"effect": "SimulationEventEffect_AddEmpirePermanentFactionTrait", "records": [{"field": "FactionTrait", "key": "Trait_Fast"}]}],
    "conditionalRewards": [
        {"effect": "SimulationEventEffect_AddOrRemoveMoney", "amount": {"value": 20},
            "onlyIf": {"plain": "Only if your empire has the trait Reeds", "traits": [{"trait": "Trait_Reeds", "has": true, "factions": ["Faction_Reed"]}]}},
        {"effect": "SimulationEventEffect_AddOrRemoveInfluence", "amount": {"value": 4},
            "onlyIf": {"plain": "Only if your empire has a trait the game does not name", "traits": [{"trait": "Trait_Broth", "has": true, "factions": []}]}},
        {"effect": "SimulationEventEffect_AddOrRemoveMoney", "amount": {"value": 20}, "onlyIf": {
            "plain": "Only if your empire does not have the trait Reeds", "traits": [{"trait": "Trait_Reeds", "has": false, "factions": ["Faction_Reed"]}]}}],
    "hiddenRewards": [
        {"effect": "SimulationEventEffect_ApplyStatus", "shown": false, "when": "start", "records": [{"field": "StatusDefinition", "key": "Status_Nameless"}]},
        {"effect": "SimulationEventEffect_RemoveStatus", "shown": false, "records": [{"field": "StatusDefinition", "key": "Status_Nameless"}]}]}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Quest_Marsh_2.json';

-- The Marsh Choir: what the third voice sets off, nobody sees. The Reed Folk get something else out of it than all others.
UPDATE derived_fields SET value = json_patch(value, '{
    "story": {"customFaction": true, "factions": ["Faction_Lantern"], "endings": [
        {"result": "failed", "plain": "Somebody sings a wrong note"}, {"result": "cancelled", "plain": "The marsh dries up"}]},
    "choices": [{"steps": [{"rewards": [{"effect": "SimulationEventEffect_PacifyMinorFaction", "on": {"plain": "the choir that asks"}}],
        "hiddenRewards": [{"effect": "SimulationEventEffect_TriggerNarrativeEventConsequence", "shown": false,
            "records": [{"field": "NarrativeEventDefinition", "key": "Event_Echo"}]},
            {"effect": "SimulationEventEffect_TriggerNarrativeEventConsequence", "shown": false,
            "records": [{"field": "NarrativeEventDefinition", "key": "Event_Hum"}]}]}]}]}')
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Quest_Marsh_1.json';

-- The events. The first two open a window; the game answers the others itself, although one of them has a name.
INSERT INTO derived_fields (path, field, value) VALUES
    ('NarrativeEvent/Event_Storm.json', 'narrativeEvent', '{"opening": "Storm",
        "wait": {"fromStart": 20, "after": [{"category": "Weather", "turns": 6}, {"category": "Visits", "turns": 0}, {"category": "News", "turns": 9}]},
        "trigger": {
            "onlyIf": {"plain": "Only if all of it is so", "conditions": [
                {"type": "tag", "plain": "your empire does not have the trait Stare", "absent": true, "records": ["Stare"],
                    "factions": ["Faction_Owl"]},
                {"type": "self", "plain": "the empire is your empire"},
                {"type": "mark", "plain": "your empire was marked earlier with a mark the game does not name"}]},
            "picks": {"plain": "Only if you have a councilor with an Oil effect", "conditions": [
                {"type": "councilor", "plain": "you have a councilor with an Oil effect"}]}},
        "answers": [
            {"title": "%Hide", "description": "%Hide says", "dialog": "Under", "onlyIf": {"plain": "Only if both are so", "conditions": [
                    {"type": "tag", "plain": "your empire does not have the trait Stare", "absent": true, "factions": ["Faction_Owl"]},
                    {"type": "faction", "plain": "you do not play the Lantern Guild", "absent": true, "records": ["Faction_Lantern"]},
                    {"type": "technology", "plain": "you have not learned to hide yet", "absent": true, "closedTo": ["Faction_Reed"], "records": ["Tech_Lens"]},
                    {"type": "technology", "plain": "you have no chair", "absent": true, "notChecked": true},
                    {"type": "count", "plain": "you have a table"}]},
                "effects": [{"effect": "SimulationEventEffect_LootEquipment", "records": [{"field": "EquipmentReference", "key": "Equipment_Rod"}]}]},
            {"title": "%Never", "onlyIf": {"plain": "Never", "never": true, "conditions": [
                {"type": "technology", "plain": "you have the lens", "records": ["Tech_Lens"]}]}},
            {"title": "%Dance", "effects": [
                {"effect": "SimulationEventEffect_ApplyStatus", "records": [{"field": "StatusDefinition", "key": "Status_Sulk"}],
                    "on": {"plain": "the settlement of the event"}, "turns": 5},
                {"effect": "SimulationEventEffectNarrativeSpawner_SpawnArmy", "armyOf": "enemy", "amount": {"value": 1},
                    "records": [{"field": "SpecificUnit", "key": "Unit_Heron"}]}]},
            {"title": "%Sit", "onlyIf": {"plain": "Only if your empire has the trait Stare", "conditions": [
                {"type": "tag", "plain": "your empire has the trait Stare", "records": ["Stare"], "factions": ["Faction_Owl"]}]}}],
        "windows": {
            "Storm": [{"key": "%Dusk", "side": "narrator", "kind": "text"}, {"key": "%Rumble", "side": "narrator", "kind": "choice"}],
            "Under": [{"key": "%Hidden", "side": "left", "kind": "text", "speaker": {"dependsOn": "councilor"}}]}}'),
    ('NarrativeEvent/Event_Visit.json', 'narrativeEvent', '{"opening": "Visit", "again": "afterOthers",
        "trigger": {"event": "SimulationEvent_TormentedGaugeMaxReached", "raisedBy": {"factions": ["Faction_Reed"]},
            "onlyIf": {"plain": "Only if you play the Reed Folk", "conditions": [
                {"type": "faction", "plain": "you play the Reed Folk", "records": ["Faction_Reed"]}]}},
        "answers": [{"title": "%Feed", "description": "%Feed says", "effects": [
            {"effect": "SimulationEventEffect_AddFoodStock", "amount": {"value": -20}, "on": {"plain": "your capital"}},
            {"effect": "SimulationEventEffect_ApplyStatus", "records": [{"field": "StatusDefinition", "key": "Status_Sulk"}],
                "on": {"plain": "the territory of the settlement of the event"}},
            {"effect": "SimulationEventEffect_ApplyStatusOnEmpireSettlements", "records": [{"field": "StatusDefinition", "key": "Status_Sulk"}]},
            {"effect": "SimulationEventEffect_ApplyStatusOnArmyUnits", "records": [{"field": "StatusDefinition", "key": "Status_Sulk"}]}]}],
        "windows": {"Visit": [{"key": "%Well", "side": "narrator", "kind": "choice"}]}}'),
    ('NarrativeEvent/Event_Clear.json', 'narrativeEvent', '{"trigger": {"onlyIf": {"plain": "Only if at least 1 Tidefall has come and the sky is clear",
        "conditions": [{"type": "property", "plain": "at least 1 Tidefall has come"}, {"type": "sky", "plain": "the sky is clear"},
            {"type": "mark", "plain": "your empire was marked earlier with a mark the game does not name"}]}},
        "wait": {"fromStart": 10, "after": [{"category": "Evenings", "turns": 4}]}}'),
    ('NarrativeEvent/Event_Cloudy.json', 'narrativeEvent', '{"trigger": {"onlyIf": {"plain": "Only if at least 1 Tidefall has come and the sky is cloudy",
        "conditions": [{"type": "property", "plain": "at least 1 Tidefall has come"}, {"type": "sky", "plain": "the sky is cloudy"}]}},
        "wait": {"fromStart": 12, "after": [{"category": "Evenings", "turns": 4}]}}'),
    -- It opens no window, so nobody meets it. The site knows conditions by these words.
    ('NarrativeEvent/Event_Sentences.json', 'narrativeEvent', '{"trigger": {"onlyIf": {"plain": "Only if all of it holds", "conditions": [
        {"type": "any", "plain": "your empire has a trait the game does not name"},
        {"type": "any", "plain": "your empire does not have the trait Moonlight, which nothing in the game gives", "absent": true},
        {"type": "any", "plain": "the Lamp the event picked is at most 2 steps from the Owl the event picked"},
        {"type": "any", "plain": "\"Have 3 Lamps\" is done already"}, {"type": "any", "plain": "\"Do not have a Lamp\" is not done yet"},
        {"type": "any", "plain": "your empire is not played by the AI"}, {"type": "any", "plain": "you have less than 120 cities"},
        {"type": "any", "plain": "the empire the quest picks is not played by the AI"},
        {"type": "any", "plain": "the empire is your empire"}, {"type": "any", "plain": "the owner is your empire"},
        {"type": "any", "plain": "the territory the quest picks is marked earlier"},
        {"type": "any", "plain": "the territory of the minor faction that gives the quest is dark"},
        {"type": "any", "plain": "the territory of the natural wonder the quest picks is dark"},
        {"type": "any", "plain": "the natural wonder the quest picks is a Lighthouse"}]}}}'),
    ('NarrativeEvent/Event_Sentences.json', 'tooltipLines', '[{"kind": "propertyEffect", "key": "Lamps", "state": "rendered",
        "text": "Gains, Adds, Loses, Minimizes, cannot, cost, Upkeep, consumption, Penalty, odds"}]'),
    ('NarrativeEvent/Event_Dawn.json', 'narrativeEvent', '{"wait": {"fromStart": 10, "after": [{"category": "Evenings", "turns": 5}]}}'),
    ('NarrativeEvent/Event_Echo.json', 'narrativeEvent', '{"trigger": {
            "picks": {"plain": "Only if somebody listens", "conditions": [{"type": "count", "plain": "somebody listens"}]}},
        "answers": [
            {"onlyIf": {"plain": "Only if your faction has the affinity of the Reed Folk", "conditions": [
                {"type": "affinity", "plain": "your faction has the affinity of the Reed Folk", "records": ["Affinity_Reed"]}]},
                "effects": [{"effect": "SimulationEventEffect_AddOrRemoveMoney", "amount": {"value": 7}}]},
            {"onlyIf": {"plain": "Only if your faction does not have the affinity of the Reed Folk", "conditions": [
                {"type": "affinity", "plain": "your faction does not have the affinity of the Reed Folk", "absent": true, "records": ["Affinity_Reed"]}]},
                "effects": [{"effect": "SimulationEventEffect_AddOrRemoveMoney", "amount": {"value": 0.5, "share": true}}]}]}'),
    ('NarrativeEvent/Event_Hum.json', 'narrativeEvent', '{"answers": [
        {"onlyIf": {"plain": "Only if your faction does not have the affinity of the Reed Folk", "conditions": [
            {"type": "affinity", "plain": "your faction does not have the affinity of the Reed Folk", "absent": true, "records": ["Affinity_Reed"]}]},
            "effects": [{"effect": "SimulationEventEffect_AddOrRemoveInfluence", "amount": {"value": 3}}]}]}');

-- What an object in one of these lists has not said, and what a quest or an event itself has not said.
CREATE TEMP TABLE usual (list TEXT, name TEXT, value TEXT);
INSERT INTO usual VALUES
    ('choices', 'buttons', '[]'), ('choices', 'opens', '[]'),
    ('steps', 'objectiveState', '"none"'), ('steps', 'completion', '[]'), ('steps', 'weight', '100'), ('steps', 'hidden', 'false'),
    ('steps', 'failureConditions', '[]'), ('steps', 'rewards', '[]'), ('steps', 'conditionalRewards', '[]'), ('steps', 'hiddenRewards', '[]'),
    ('rewards', 'shown', 'true'), ('rewards', 'records', '[]'), ('conditionalRewards', 'shown', 'true'), ('conditionalRewards', 'records', '[]'),
    ('hiddenRewards', 'records', '[]'), ('answers', 'effects', '[]'), ('effects', 'shown', 'true'), ('effects', 'records', '[]'),
    ('conditions', 'absent', 'false'), ('conditions', 'records', '[]'), ('parameters', 'records', '[]');
UPDATE derived_fields SET value = json_patch('{"choices": [], "windows": {}}', value) WHERE field = 'questFlow';
UPDATE derived_fields SET value = json_patch('{"trigger": {"event": "SimulationEvent_TurnBegin"}, "again": "once", "answers": [], "windows": {}}', value) WHERE field = 'narrativeEvent';
CREATE TEMP TABLE gap AS
    SELECT said.path, said.field, part.fullkey || '.' || usual.name AS place, usual.value,
        row_number() OVER (PARTITION BY said.path ORDER BY part.id, usual.name) AS number
    FROM derived_fields said, json_tree(said.value) part JOIN usual ON part.path LIKE '%.' || usual.list
    WHERE said.field IN ('questFlow', 'narrativeEvent') AND part.type = 'object' AND json_type(said.value, part.fullkey || '.' || usual.name) IS NULL;
WITH RECURSIVE filled (path, field, number, value) AS (
    SELECT path, field, 0, value FROM derived_fields WHERE field IN ('questFlow', 'narrativeEvent')
    UNION ALL SELECT gap.path, gap.field, gap.number, json_set(filled.value, gap.place, json(gap.value))
        FROM filled JOIN gap ON gap.path = filled.path AND gap.field = filled.field AND gap.number = filled.number + 1)
UPDATE derived_fields SET value = (SELECT value FROM filled WHERE filled.path = derived_fields.path AND filled.field = derived_fields.field
    ORDER BY number DESC LIMIT 1) WHERE field IN ('questFlow', 'narrativeEvent');
UPDATE derived_fields SET value = json_set(value, '$.windows.Missing', NULL) WHERE field = 'questFlow' AND key = 'Story_Reed_1';

-- In a Nap the game chooses by itself.
INSERT INTO derived_fields (path, field, value)
    SELECT 'FactionAffinity/' || column1 || '.json', 'questStarts', '{"turns": [{"speed": "Speed_Nap", "choice": "hidden", "turn": 0},
        {"speed": "Speed_Night", "choice": "offered", "turn": 5}]}' FROM (VALUES ('Affinity_Lantern'), ('Affinity_Reed'), ('Affinity_Owl'));
INSERT INTO derived_links (path, field, place, to_path)
    SELECT 'FactionAffinity/' || column1 || '.json', 'questStarts', '$.quest', 'QuestDefinition/' || column2 || '.json'
        FROM (VALUES ('Affinity_Lantern', 'Story_Lantern'), ('Affinity_Reed', 'Story_Reed_1'), ('Affinity_Owl', 'Story_Owl'))
    UNION ALL SELECT path, 'questStarts', '$.turns[0].speed', 'GameSpeedDefinition/Speed_Nap.json' FROM derived_fields WHERE field = 'questStarts'
    UNION ALL SELECT path, 'questStarts', '$.turns[1].speed', 'GameSpeedDefinition/Speed_Night.json' FROM derived_fields WHERE field = 'questStarts';

-- The record behind every key.
INSERT INTO derived_links (path, field, place, to_path)
    SELECT said.path, said.field, part.fullkey, target.path
    FROM derived_fields said, json_tree(said.value) part
    JOIN (SELECT DISTINCT path, key FROM derived_fields WHERE field IN ('displayText', 'questFlow', 'narrativeEvent', 'ruleForm', 'costModifier', 'questStarts')) target ON target.key = part.value
    WHERE said.field IN ('questFlow', 'narrativeEvent', 'victoryPath') AND part.type = 'text'
    UNION ALL SELECT path, field, '$.choices[0].steps[0].completion[0].sentence.parameters[0].records[0]', 'ActionUIMappers/Words_Of_Hush.json'
        FROM derived_fields WHERE field = 'questFlow' AND key = 'Story_Reed_2_Loud';

-- The Storm sends its Herons after the army that waits. Who comes in the Reed Folk's third chapter is sent to nobody.
INSERT INTO records (path, json) VALUES
    ('NarrativeEvent/Event_Storm.json', '{"serializationData": {"SerializationNodes": [
        {"Name": "", "Data": "SimulationEventEffectNarrativeSpawner_SpawnArmy, Game"}, {"Name": "AITarget", "Data": "WaitingArmy"}]}}'),
    ('ChoiceDefinition/Story_Reed_3_Open.json', '{"serializationData": {"SerializationNodes": [
        {"Name": "", "Data": "SimulationEventEffectNarrativeSpawner_SpawnArmy, Game"}, {"Name": "AITarget", "Data": ""}]}}');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('QuestDefinition/Story_Reed_3_Open.json', '/ChoiceDefinitions/0/serializableElementName', 'ChoiceDefinition/Story_Reed_3_Open.json');
