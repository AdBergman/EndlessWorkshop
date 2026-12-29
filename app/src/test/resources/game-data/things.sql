-- Everything with a name: one line each. The last lines are there because they must NOT come out.
CREATE TEMP TABLE thing (path TEXT, kind TEXT, title TEXT, description TEXT, lore TEXT);
INSERT INTO thing VALUES
    ('FactionDefinition/Faction_Lantern.json',      'other',         'Lantern Guild',  'They keep the lights on.', NULL),
    ('FactionDefinition/Faction_Reed.json',         'other',         'Reed Folk',      'They keep them off.', NULL),
    ('FactionDefinition/Faction_Owl.json',          'other',         'Owl Court',      'They were awake anyway.', NULL),
    ('MinorFactionDefinition/Minor_Marsh.json',     'minorFaction',  'Marsh Choir',    'They sing.', 'Nobody has heard them twice.'),
    ('MinorFactionDefinition/Minor_Bog.json',       'minorFaction',  'Bog Drummers',   'They drum.', 'Everybody has heard them.'),
    ('UnitClass_BaseClass/Class_Torch.json',        'other',         'Torchbearer',    NULL, NULL),
    ('UnitDefinition_Lantern/Unit_Spark.json',      'unit',          'Spark',          NULL, 'Small, and proud of it.'),
    ('UnitDefinition_Lantern/Unit_Beacon.json',     'unit',          'Beacon',         NULL, 'Costs more <a=GameDust>copper</a> than it looks.'),
    ('UnitDefinition_Lantern/Unit_Lighthouse.json', 'unit',          'Lighthouse',     NULL, NULL),
    ('UnitDefinition_Reed/Unit_Heron.json',         'unit',          'Heron',          NULL, 'Patient.'),
    ('UnitDefinition_Common/Unit_Drifter.json',     'unit',          'Drifter',        NULL, 'Nobody asked.'),
    ('UnitAbility/Ability_Glow.json',               'ability',       'Glow',           NULL, NULL),
    ('UnitAbility/Ability_Kindle.json',             'ability',       'Kindle',         NULL, NULL),
    ('UnitAbility/Ability_Kindle_Part.json',        'ability',       'Kindle, second half', NULL, NULL),
    ('UnitAbility/Ability_Upkeep.json',             'ability',       'Counts as a light', NULL, NULL),
    ('ResourceDefinition/Resource_Oil.json',        'resource',      'Lamp Oil',       'Burns.', NULL),
    ('ExoticResourcesDefinition/Resource_Moth.json', 'other',        'Moths',          'They come by themselves.', NULL),
    ('TechnologyDefinition/Tech_Lens.json',         'technology',    'Ground Lens',    NULL, 'Bigger is brighter.'),
    ('TechnologyDefinition/Tech_Rope.json',         'technology',    'Rope',           NULL, NULL),
    ('TechnologyDefinition/Tech_Mirror.json',       'technology',    'Twin Mirror',    NULL, 'Twice the light, half the lamp.'),
    ('TechnologyDefinition/Tech_Wick.json',         'technology',    'Endless Wick',   NULL, NULL),
    ('TechnologyDefinition/Tech_Owl.json',          'technology',    'Talking to Owls', NULL, NULL),
    ('EquipmentDefinition/Equipment_Snuffer.json',  'equipment',     'Silver Snuffer', NULL, NULL),
    ('ActionTypeUIMappers/Action_Dim.json',         'action',        'Dim the Lamps',  'The army waits in the dark.', NULL),
    ('ConverterDefinitions/Converter_Wax.json',     'other',         'Wax Works',      'Turns <a=GameIndustry>Labour</a> into candles.', NULL),
    ('EraEffectDefinition/Era_Heron.json',          'eraEffect',     'The Herons Return', NULL, NULL),
    ('EraEffectDefinition/Era_Evenings.json',       'eraEffect',     'Longer Evenings', NULL, NULL),
    ('EraEffectDefinition/Era_Loud.json',           'eraEffect',     'Loud Nights',    NULL, NULL),
    ('EraEffectDefinition/Era_Homemade.json',       'eraEffect',     'Home-made',      NULL, NULL),
    ('EraEffectDefinition/Era_Quiet.json',          'eraEffect',     'Quiet Hours',    NULL, NULL),
    ('FactionTrait/Trait_Lantern_Units.json',       'trait',         'First Lights',   NULL, NULL),
    ('FactionTrait/Trait_Bribe.json',               'trait',         NULL,             'Has no name in the game.', NULL),
    ('FactionTrait/Trait_Rope.json',                'trait',         'Born with Rope', NULL, NULL),
    ('EmpireFactionGaugeDefinition/Gauge_Oil.json', 'other',         'Oil Level',      'How much is left.', NULL),
    ('DeedDefinition/Deed_First.json',              'deed',          'First Light',    'Be the first to light {0} Beacons.', NULL),
    ('HeroDefinition/Hero_Nobody.json',             'hero',          'Old Wickman',    NULL, NULL),
    ('EraEffectDefinition/Era_Unused.json',         'eraEffect',     'Never Comes',    NULL, NULL),
    ('StatusDefinition_Archives/Status_Old.json',   'status',        'Old Status',     NULL, NULL),
    ('StatusDefinition/Status_Draft.json',          'status',        '[TBD] Status',   NULL, NULL),
    ('UIMapper/Ability_Glow.json',                  'presentation',  'Glow',           NULL, NULL),
    ('PopulationDefinition/Population_Owls.json',   'population',    'Night Owls',     NULL, NULL),
    ('ImprovementDefinition/Improvement_Soup.json', 'improvement',   'Soup Kitchen',   NULL, 'Open until the pot is empty.'),
    ('ImprovementDefinition/Improvement_Perch.json', 'improvement',  'Long Perch',     NULL, NULL),
    ('DistrictDefinition/District_Post.json',       'district',      'Lamp Post',      NULL, 'Moths meet here.'),
    ('DistrictDefinition/District_Post_2.json',     'district',      'Tall Lamp Post', NULL, NULL),
    ('DistrictDefinition/District_Post_4.json',     'district',      'Lamp Post to the Moon', NULL, NULL),
    ('DistrictDefinition/District_Torch.json',      'district',      'Reed Torch',     NULL, NULL),
    ('DistrictDefinition/District_HeroDen.json',    'other',         'Attic',          NULL, NULL),
    ('ResourceDefinition/Resource_Honey.json',      'resource',      'Night Honey',    'Tastes of nothing by day.', NULL),
    ('ExtractorDefinition/Extractor_Honey.json',    'extractor',     'Honey Press',    NULL, NULL),
    ('UnitAbility/Ability_Hunter.json',             'ability',       'Moth Hunter',    NULL, NULL),
    ('TerrainType/Terrain_Bog.json',                'terrain',       'Bog',            NULL, NULL),
    ('UnitDefinition_Common/Unit_Secret.json',      'unit',          'Secret',         NULL, NULL);
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM thing WHERE title IS NOT NULL;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' description', description FROM thing WHERE description IS NOT NULL;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' lore', lore FROM thing WHERE lore IS NOT NULL;
INSERT INTO derived_fields (path, field, value) SELECT path, 'recordKind', json_object('kind', kind) FROM thing;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'displayText', json_object('title', '%' || path || ' title', 'description', '%' || path || ' description',
        'lore', '%' || path || ' lore', 'mapper', CASE
            WHEN path = 'UnitAbility/Ability_Glow.json' THEN 'UIMapper/Ability_Glow.json'
            WHEN path = 'UnitClass_BaseClass/Class_Torch.json' THEN 'UIMapper/Class_Torch.json'
            WHEN path LIKE 'FactionDefinition/%' THEN replace(path, 'FactionDefinition', 'FactionUIMapper') END)
    FROM thing;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'visibility', CASE path
        WHEN 'UnitDefinition_Common/Unit_Secret.json' THEN '{"visibility": "internal"}'
        WHEN 'StatusDefinition/Status_Draft.json' THEN '{"visibility": "public", "unfinished": ["title"]}'
        WHEN 'UnitAbility/Ability_Upkeep.json' THEN '{"visibility": "public", "notListed": true}'
        ELSE '{"visibility": "public"}' END
    FROM thing;

-- A quest has its title in questFlow. The second record is only a chapter of it.
INSERT INTO derived_fields (path, field, value) VALUES
    ('QuestDefinition/Quest_Dark.json', 'recordKind', '{"kind": "quest"}'),
    ('QuestDefinition/Quest_Dark.json', 'visibility', '{"visibility": "public"}'),
    ('QuestDefinition/Quest_Dark.json', 'displayText', '{"title": null, "description": null}'),
    ('QuestDefinition/Quest_Dark.json', 'questFlow', '{"title": "%QuestDark", "story": {"line": null}, "choices": [
        {"choice": "A", "buttons": [{"key": "%QuestDarkCandle"}], "steps": [{}]}, {"choice": "B", "buttons": [{"key": "%QuestDarkBed"}], "steps": [{}]}]}'),
    ('QuestDefinition/Quest_Dark_Chapter.json', 'recordKind', '{"kind": "quest"}'),
    ('QuestDefinition/Quest_Dark_Chapter.json', 'visibility', '{"visibility": "public"}'),
    ('QuestDefinition/Quest_Dark_Chapter.json', 'displayText', '{"title": "%QuestDark"}');
INSERT INTO texts (text_key, text) VALUES ('%QuestDark', 'Afraid of the Dark'), ('%QuestDarkCandle', 'Light a candle'), ('%QuestDarkBed', 'Go to bed');

-- What keeps a thing out of the lists, and what keeps it from having a page.
INSERT INTO derived_fields (path, field, value) VALUES
    ('HeroDefinition/Hero_Nobody.json', 'sources', '{"state": "notFound", "from": [], "hidden": []}'),
    ('FactionTrait/Trait_Lantern_Units.json', 'councilorSources', '{"state": "found"}'),
    ('QuestDefinition/Quest_Dark.json', 'questStartReasons', '{"reachable": "yes"}'),
    ('UnitAbility/Ability_Glow.json', 'skillUse', '{"usesPerBattle": 1, "attackOf": []}'),
    ('UnitAbility/Ability_Kindle_Part.json', 'abilityParts',
        '{"named": true, "partOf": [{"path": "UnitAbility/Ability_Kindle.json", "key": "Ability_Kindle"}]}');

-- Whose it is: by affinity, or because one faction alone can have it. Rope is for all three.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionDefinition/Faction_Lantern.json', '/FactionAffinityReference/serializableElementName', 'FactionAffinity/Affinity_Lantern.json'),
    ('FactionDefinition/Faction_Reed.json', '/FactionAffinityReference/serializableElementName', 'FactionAffinity/Affinity_Reed.json'),
    ('FactionDefinition/Faction_Owl.json', '/FactionAffinityReference/serializableElementName', 'FactionAffinity/Affinity_Owl.json'),
    ('MinorFactionDefinition/Minor_Marsh.json', '/FactionAffinityReference/serializableElementName', 'FactionAffinity/Affinity_Marsh.json');
-- The Owl Court never eats, so the game hides everything about Soup from them. Of Copper it only hides what comes in.
INSERT INTO derived_fields (path, field, value) VALUES
    ('FactionAffinity/Affinity_Owl.json', 'gives', '[{"list": "Effects", "effects": [
        {"effect": "SimulationEventEffect_HideProperties", "names": [{"field": "HiddenPropertiesName", "name": "FoodProduced"},
            {"field": "HiddenPropertiesName", "name": "FoodGain"}, {"field": "HiddenPropertiesName", "name": "MoneyGain"}]}]}]');
INSERT INTO derived_fields (path, field, value) VALUES
    ('TechnologyDefinition/Tech_Lens.json', 'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": false, "Faction_Owl": false}}'),
    ('TechnologyDefinition/Tech_Rope.json', 'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": true, "Faction_Owl": true}}');

-- What things do. Glow has its lines on its tooltip, Kindle on itself, Ground Lens in what it gives and Lamp Oil on a nameless effect.
-- The Moth Hunter's condition names a Moth, but its Wings are not what the ability gives. The Bog has more lines than a tooltip.
-- The Night Owls and the Soup Kitchen have the same effect; what a population eats is not shown on the population itself.
INSERT INTO derived_fields (path, field, value) VALUES
    ('UIMapper/Ability_Glow.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%1", "state": "rendered", "text": "When it burns:"},
        {"kind": "mapperLine", "key": "%2", "state": "rendered", "text": "[DoubleArrow] Adds 3 [Flame] <a=BattleWick>Flames</a>"},
        {"kind": "mapperLine", "key": "%3", "state": "rendered", "text": "+2 [ColoredCoin] per Turn"},
        {"kind": "mapperLine", "key": "%4", "state": "rendered", "text": "When resting:"},
        {"kind": "mapperLine", "key": "%5", "state": "unrendered", "text": "[DoubleArrow] Sleeps {0} Turns"}]'),
    ('UnitAbility/Ability_Glow.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Hidden", "state": "rendered", "text": "The tooltip goes before this line."}]'),
    ('UIMapper/Class_Torch.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%8", "state": "rendered", "text": "When it is dark:\n[DoubleArrow] Is seen from afar"},
        {"kind": "mapperLine", "key": "%UnitAbility_TriggerPassive_AttackAfterMove", "state": "rendered", "text": "When attacking after moving at least 4 Tiles:"},
        {"kind": "mapperLine", "key": "%UnitAbility_Focus_NoCondition", "state": "rendered", "text": "[DoubleArrow] Adds 40% Critical Chance"},
        {"kind": "mapperLine", "key": "%UnitAbility_TriggerPassive_AdjacentEnemy", "state": "rendered", "text": "When adjacent to an enemy Unit:"},
        {"kind": "mapperLine", "key": "%UnitAbility_Damage_Decrease", "state": "rendered", "text": "[DoubleArrow] Loses 25% Damage"}]'),
    ('UnitAbility/Ability_Kindle.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Range", "state": "unrendered", "text": "+1 Range on", "words": "+1 Range on everybody"},
        {"kind": "propertyEffect", "key": "LandLeaderPriority", "state": "rendered", "text": "+1 Leader Priority"},
        {"kind": "propertyEffect", "key": "Speed", "state": "hidden", "text": null}]'),
    ('Descriptor/Effect_Oil.json', 'tooltipLines', '[
        {"kind": "synergyCondition", "key": "%6", "state": "rendered", "text": "for each Lamp"},
        {"kind": "synergyEffect", "key": "Light", "state": "rule", "text": "Light ×2 for each Lamp\nLight ×3 for each Lantern"}]'),
    ('Descriptor/Effect_Supper.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "PopulationFoodConsumption", "state": "rendered", "text": "-1 Supper eaten"},
        {"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "+2 Songs"}]'),
    ('Descriptor/Tag_Moth.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Wings", "state": "rendered", "text": "+2 Wings"}]'),
    ('Descriptor/Effect_Hunter.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Speed", "state": "rendered", "text": "+3 Speed"},
        {"kind": "propertyEffect", "key": "Light", "state": "rule", "text": "+1 Light per LampOilStock"}]'),
    ('Descriptor/Effect_Never.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Speed", "state": "rendered", "text": "+99 Speed"}]'),
    ('TerrainType/Terrain_Bog.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%7", "state": "rendered", "text": "One LampBot\nTwo\nThree\nFour\nFive\nAt night:\n[DoubleArrow] Seven"}]'),
    ('UnitAbility/Ability_Hunter.json', 'battleEffects', '{"groups": [
        {"onlyIf": {"conditions": [{"descriptor": "Tag_Moth", "plain": "the target is a Moth"}]}, "effects": [{"kind": "applyDescriptor", "receivers": {"code": 1}, "records": [{"key": "Effect_Hunter"}]}]},
        {"never": true, "effects": [{"kind": "applyDescriptor", "receivers": {"code": 1}, "records": [{"key": "Effect_Never"}]}]}]}'),
    ('TechnologyDefinition/Tech_Lens.json', 'gives', '[{"list": "Effects", "effects": [
        {"effect": "SimulationEventEffect_UnlockConstructible", "textKey": "%LensText", "records": [{"key": "Unit_Beacon"}]},
        {"effect": "SimulationEventEffect_AddEmpireUnitAbility", "sentence": "Unlocks [Hum]", "records": []},
        {"effect": "SimulationEventEffect_ApplyDescriptor", "records": [{"key": "Effect_Oil"}]},
        {"effect": "SimulationEventEffect_ApplyDescriptor", "shown": false, "sentence": "Nobody sees this", "records": []}]}]');
INSERT INTO texts (text_key, text) VALUES ('%LensText', 'Lets a Spark become a Beacon');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('UnitAbility/Ability_Hunter.json', 'battleEffects', '$.groups[0].onlyIf.conditions[0].descriptor', 'Descriptor/Tag_Moth.json'),
    ('UnitAbility/Ability_Hunter.json', 'battleEffects', '$.groups[0].effects[0].records[0].key', 'Descriptor/Effect_Hunter.json'),
    ('UnitAbility/Ability_Hunter.json', 'battleEffects', '$.groups[1].effects[0].records[0].key', 'Descriptor/Effect_Never.json'),
    ('TechnologyDefinition/Tech_Lens.json', 'gives', '$[0].effects[0].records[0].key', 'UnitDefinition_Lantern/Unit_Beacon.json'),
    ('TechnologyDefinition/Tech_Lens.json', 'gives', '$[0].effects[2].records[0].key', 'Descriptor/Effect_Oil.json');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('ResourceDefinition/Resource_Oil.json', '/BoosterEffect/serializableElementName', 'Descriptor/Effect_Oil.json'),
    ('HeroDefinition/Hero_Nobody.json', '/OwnDescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Oil.json'),
    ('UnitAbility/Ability_Hunter.json', '/serializationData/SerializationNodes/1/Data', 'Descriptor/Tag_Moth.json'),
    ('UnitAbility/Ability_Hunter.json', '/serializationData/SerializationNodes/2/Data', 'Descriptor/Effect_Hunter.json'),
    ('PopulationDefinition/Population_Owls.json', '/Descriptors/0/serializableElementName', 'Descriptor/Effect_Supper.json'),
    ('ImprovementDefinition/Improvement_Soup.json', '/DescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Supper.json');
