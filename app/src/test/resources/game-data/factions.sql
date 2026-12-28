-- The three factions of the players and two that live in villages, each with something of its own:
--   Lantern Guild  a gauge that opens an action, two kinds of people and a seat in the Council
--   Reed Folk      stances that their story puts them into; they cannot have what most can; the computer plays them moody
--   Owl Court      a version of the Reed Folk
--   Marsh Choir    gentle; its two traits for an ally do the same; its people stay away from the Reed Folk
--   Bog Drummers   grumpy; the same trait has two names; they have no unit, no Hero and no quest, and nobody knows what they eat
CREATE TEMP TABLE faction_thing (path TEXT, kind TEXT, title TEXT, description TEXT);
INSERT INTO faction_thing VALUES
    ('LeaderDefinition/Leader_Lantern.json',             'other',         'Keeper Oda',       NULL),
    ('LeaderDefinition/Leader_Reed.json',                'other',         'Old Rushes',       NULL),
    ('LeaderDefinition/Leader_Owl.json',                 'other',         'Judge Hoo',        NULL),
    ('FactionTrait/Trait_Reed_Whisper.json',             'trait',         'Whispers',         'They hear everything.'),
    ('FactionTrait/Trait_Reed_Dark.json',                'trait',         'Dark Nights',      NULL),
    ('FactionTrait/Trait_Reed_Moody.json',               'trait',         'Moody',            'Never says why.'),
    ('FactionTrait/Trait_Reed_Moss.json',                'trait',         'Moss Beds',        NULL),
    ('FactionTrait/Trait_Reed_Feet.json',                'trait',         'Cold Feet',        NULL),
    ('FactionTrait/Trait_Reed_Supper.json',              'trait',         'Late Supper',      NULL),
    ('FactionTrait/Trait_Owl_Stare.json',                'trait',         'Stare',            'Nobody looks away first.'),
    ('FactionTrait/Trait_Lantern_Embers.json',           'trait',         'Embers',           'They glow for whoever is near.'),
    ('FactionTrait/Trait_Lantern_Shoes.json',            'trait',         'New Shoes',        NULL),
    ('FactionTrait/Trait_Reed_Flattery.json',            'trait',         'Sweet Talk',       NULL),
    ('FactionTrait/Trait_Anybody.json',                  'trait',         'Anything Goes',    'Only for factions that players make.'),
    ('ProtectorateTrait/Trait_Choir_1.json',             'trait',         'Evensong',         NULL),
    ('ProtectorateTrait/Trait_Choir_2.json',             'trait',         'Evensong',         NULL),
    ('ProtectorateTrait/Trait_Drum_1.json',              'trait',         'Long Beat',        NULL),
    ('ProtectorateTrait/Trait_Drum_2.json',              'trait',         'Short Beat',       NULL),
    ('ElderCourtesanDefinition/Elder_Marsh.json',        'notable',       'Mother Midge',     NULL),
    ('ElderCourtesanDefinition/Elder_Bog.json',          'notable',       'Uncle Thump',      NULL),
    ('PartnerEffectDefinition/Partner_Hum.json',         'partnerEffect', 'Humming',          NULL),
    ('PartnerEffectDefinition/Partner_Tap.json',         'partnerEffect', 'Tapping',          NULL),
    ('PopulationDefinition/Population_Wicks.json',       'population',    'Wicks',            NULL),
    ('PopulationDefinition/Population_Embers.json',      'population',    'Embers',           NULL),
    ('PopulationDefinition/Population_Toads.json',       'population',    'Toads',            NULL),
    ('EmpireActionDefinition/Act_Signal.json',           'factionAction', 'Signal Fire',      'Calls somebody in.'),
    ('EmpireActionDefinition/Act_Hush.json',             'factionAction', 'Hush',             'Everybody is quiet.'),
    ('EmpireActionDefinition/Act_Wave.json',             'factionAction', 'Wave',             'Somebody waves back.'),
    ('EmpireActionDefinition/Act_Medal.json',            'factionAction', 'Medal',            'Nobody gets one.'),
    ('EmpireFactionStateDefinition/State_Start.json',    'other',         'Undecided',        'Nobody may do anything yet.'),
    ('EmpireFactionStateDefinition/State_Quiet.json',    'other',         'Hushed',            NULL),
    ('EmpireFactionStateDefinition/State_Quiet_2.json',  'other',         'Hushed',            NULL),
    ('EmpireFactionStateDefinition/State_Quiet_3.json',  'other',         'Hushed',            NULL),
    ('EmpireFactionStateDefinition/State_Loud.json',     'other',         'Loud',             NULL),
    ('StatusDefinition/Status_Sulk.json',                'status',        'Sulking',          'It passes.'),
    ('GameSpeedDefinition/Speed_Nap.json',               'other',         'Nap',              NULL),
    ('GameSpeedDefinition/Speed_Night.json',             'other',         'Night',            NULL);
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM faction_thing;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' description', description FROM faction_thing WHERE description IS NOT NULL;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'recordKind', json_object('kind', kind) FROM faction_thing
    UNION ALL SELECT path, 'visibility', '{"visibility": "public"}' FROM faction_thing
    UNION ALL SELECT path, 'displayText', json_object('title', '%' || path || ' title', 'description', '%' || path || ' description') FROM faction_thing;

-- Effects that the game applies and hides. Stare has only a sentence, and Moss Beds stands in no window. What Whispers hides, its lines say in other
-- words. The affinity of the Reed Folk shows one effect and hides one, and it has a rule without a number.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionDefinition/Faction_Reed.json', '/TraitReferences/4/serializableElementName', 'FactionTrait/Trait_Reed_Moss.json'),
    ('FactionTrait/Trait_Owl_Stare.json',    '/serializationData/SerializationNodes/9/Data',  'Descriptor/Effect_Glare.json'),
    ('FactionTrait/Trait_Reed_Moss.json',    '/serializationData/SerializationNodes/9/Data',  'Descriptor/Effect_Moss.json'),
    ('FactionTrait/Trait_Reed_Whisper.json', '/serializationData/SerializationNodes/9/Data',  'Descriptor/Effect_Moss.json'),
    ('FactionAffinity/Affinity_Reed.json',   '/serializationData/SerializationNodes/9/Data',  'Descriptor/Effect_Dusk.json'),
    ('FactionAffinity/Affinity_Reed.json',   '/serializationData/SerializationNodes/19/Data', 'Descriptor/Effect_Damp.json');
INSERT INTO derived_fields (path, field, value) VALUES
    ('Descriptor/Effect_Glare.json', 'tooltipLines', '[{"kind": "propertyEffect", "key": "Glare", "state": "rendered", "text": "+1 Glare on Perches"}]'),
    ('Descriptor/Effect_Moss.json',  'tooltipLines', '[{"kind": "propertyEffect", "key": "Moss", "state": "rendered", "text": "+3 Moss on Beds"}]'),
    ('Descriptor/Effect_Dusk.json',  'tooltipLines', '[{"kind": "propertyEffect", "key": "Dusk", "state": "rendered", "text": "+2 Songs at Dusk"}]'),
    ('Descriptor/Effect_Damp.json',  'tooltipLines', '[{"kind": "propertyEffect", "key": "Damp", "state": "rendered", "text": "+1 Damp if it rains"},
        {"kind": "propertyEffect", "key": "Damp", "state": "rule", "text": "Damp at most the Rain"},
        {"kind": "propertyEffect", "key": "Dew", "state": "rendered", "text": "+0 Dew on Beds"}]'),
    ('FactionTrait/Trait_Owl_Stare.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_ApplyDescriptor", "shown": false, "records": [{"key": "Effect_Glare"}]}]}]'),
    ('FactionAffinity/Affinity_Reed.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_ApplyDescriptor", "shown": true, "records": [{"key": "Effect_Dusk"}]},
        {"effect": "SimulationEventEffect_None", "shown": true, "textKey": "%NeverLoud", "records": []}]}]');
INSERT INTO texts (text_key, text) VALUES ('%NeverLoud', 'The Reed Folk cannot shout.');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('FactionTrait/Trait_Owl_Stare.json',  'gives', '$[0].effects[0].records[0].key', 'Descriptor/Effect_Glare.json'),
    ('FactionAffinity/Affinity_Reed.json', 'gives', '$[0].effects[0].records[0].key', 'Descriptor/Effect_Dusk.json');

-- Two traits whose tooltips are wrong. Cold Feet names Sulking, and it has another amount of Moss than its effect; what else the effect does, it
-- does not say at all. Late Supper has a line with a hole, and the amount stands on what it waits for.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionDefinition/Faction_Reed.json', '/TraitReferences/11/serializableElementName', 'FactionTrait/Trait_Reed_Feet.json'),
    ('FactionDefinition/Faction_Reed.json', '/TraitReferences/12/serializableElementName', 'FactionTrait/Trait_Reed_Supper.json'),
    ('FactionTrait/Trait_Reed_Feet.json',   '/serializationData/SerializationNodes/9/Data', 'Descriptor/Effect_Feet.json'),
    ('FactionTrait/Trait_Reed_Supper.json', '/serializationData/SerializationNodes/9/Data', 'SimulationEventEffectsDefinition/Event_Supper.json'),
    ('FactionTraitUIMappers/Trait_Reed_Feet.json', '/LocalizationLines/0/Parameters/0/UIMapperReference/serializableElementName',
        'StatusUIMappers/Status_Sulk.json');
UPDATE derived_fields SET value = json_set(value, '$.mapper', 'FactionTraitUIMappers/' || key || '.json')
    WHERE field = 'displayText' AND key IN ('Trait_Reed_Feet', 'Trait_Reed_Supper');
UPDATE derived_fields SET value = json_set(value, '$.mapper', 'StatusUIMappers/Status_Sulk.json') WHERE field = 'displayText' AND key = 'Status_Sulk';
INSERT INTO derived_fields (path, field, value) VALUES
    ('FactionTrait/Trait_Reed_Feet.json',   'traitWindows', '{"windows": ["empire"]}'),
    ('FactionTrait/Trait_Reed_Supper.json', 'traitWindows', '{"windows": ["empire"]}'),
    ('FactionTraitUIMappers/Trait_Reed_Feet.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%40", "state": "rendered", "text": "Applies Sulking to everybody"},
        {"kind": "mapperLine", "key": "%41", "state": "rendered", "text": "- 2 Songs"},
        {"kind": "mapperLine", "key": "%42", "state": "rendered", "text": "15 Moss per <b>Boot</b>"}]'),
    ('Descriptor/Effect_Feet.json', 'tooltipLines', '[{"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "-2 Songs on Beds"},
        {"kind": "propertyEffect", "key": "Moss", "state": "rendered", "text": "+10 Moss per Boot on Beds"},
        {"kind": "propertyEffect", "key": "Damp", "state": "rendered", "text": "+5 Damp per Boot on Beds"}]'),
    ('FactionTraitUIMappers/Trait_Reed_Supper.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%43", "state": "rendered", "text": "After a late Supper:"},
        {"kind": "mapperLine", "key": "%44", "state": "unrendered", "text": "+4 Say per Course {0}"}]'),
    ('SimulationEventEffectsDefinition/Event_Supper.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_AddOrRemoveInfluence", "kind": "Say", "shown": true, "amount": {"words": "4 per Course"}, "records": []}]}]');

-- The lines of New Shoes are written by hand and say too little. The effect gives a left and a right one, and what Jars count, only the record says.
-- The last line is right: the trait has an effect for it.
INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('FactionDefinition/Faction_Lantern.json', '/TraitReferences/11/serializableElementName', 'FactionTrait/Trait_Lantern_Shoes.json', NULL),
    ('FactionTrait/Trait_Lantern_Shoes.json', '/serializationData/SerializationNodes/9/Data',  'Descriptor/Effect_Shoes.json', NULL),
    ('FactionTrait/Trait_Lantern_Shoes.json', '/serializationData/SerializationNodes/19/Data', 'Descriptor/Effect_Laces.json', NULL),
    ('PropertyMapperCollection/LeftShoeCount.json',  '/Localization', NULL, '%LeftShoe'),
    ('PropertyMapperCollection/RightShoeCount.json', '/Localization', NULL, '%RightShoe'),
    ('PropertyMapperCollection/LaceCount.json',      '/Localization', NULL, '%Laces');
INSERT INTO texts (text_key, text) VALUES ('%LeftShoe', 'Left Shoe'), ('%RightShoe', 'Right Shoe'), ('%Laces', 'Laces'), ('%Shelf', 'Shelf');
UPDATE derived_fields SET value = json_set(value, '$.mapper', 'FactionTraitUIMappers/' || key || '.json')
    WHERE field = 'displayText' AND key = 'Trait_Lantern_Shoes';
INSERT INTO records (path, json) VALUES
    ('FactionTraitUIMappers/Trait_Lantern_Shoes.json', '{"LocalizationLines": [
        {"Key": "%50", "Parameters": []},
        {"Key": "%AddProperty", "Parameters": [{"Parameter": "1"}, {"Parameter": "%Shoes"}]},
        {"Key": "%AddProperty", "Parameters": [{"Parameter": "2"}, {"Parameter": "%Jars"}, {"Parameter": "%Shelf"}]},
        {"Key": "%AddProperty", "Parameters": [{"Parameter": "4"}, {"Parameter": "%Laces"}]}]}'),
    ('Descriptor/Effect_Shoes.json', '{"Effects": [{"Path": {"Validations": []}, "PropertyEffects": [
        {"TargetProperty": "LeftShoeCount", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 1000}]},
        {"TargetProperty": "RightShoeCount", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 1000}]}]}]}'),
    ('Descriptor/Effect_Laces.json', '{"Effects": [{"Path": {"Validations": []}, "PropertyEffects": [
        {"TargetProperty": "LaceCount", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 4000}]}]}]}');
INSERT INTO derived_fields (path, field, value) VALUES
    ('FactionTrait/Trait_Lantern_Shoes.json', 'traitWindows', '{"windows": ["empire"]}'),
    ('FactionTraitUIMappers/Trait_Lantern_Shoes.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%50", "state": "rendered", "text": "Comes with:"},
        {"kind": "mapperLine", "key": "%AddProperty", "state": "rendered", "text": "+1 Shoes"},
        {"kind": "mapperLine", "key": "%AddProperty", "state": "rendered", "text": "+2 Jars"},
        {"kind": "mapperLine", "key": "%AddProperty", "state": "rendered", "text": "+4 Laces"}]');

-- Nobody can be a guest yet: every faction begins with a trait that forbids it. A bribe is forbidden only to the Owl Court.
INSERT INTO edges (from_path, json_pointer, to_path)
    SELECT 'FactionDefinition/' || column1 || '.json', '/TraitReferences/20/serializableElementName', 'FactionTrait/Trait_No_Guests.json'
        FROM (VALUES ('Faction_Lantern'), ('Faction_Reed'), ('Faction_Owl'));
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionDefinition/Faction_Owl.json', '/TraitReferences/21/serializableElementName', 'FactionTrait/Trait_Owl_Proud.json');
INSERT INTO derived_fields (path, field, value) VALUES
    ('FactionTrait/Trait_No_Guests.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_ProhibitAction", "names": [{"field": "ActionType", "name": "Cohabitation"}]}]}]'),
    ('FactionTrait/Trait_Owl_Proud.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_ProhibitAction", "names": [{"field": "ActionType", "name": "Bribe"}]}]}]');

-- What the game says about its peoples is no description.
INSERT INTO texts (text_key, text) VALUES ('%Wicks lore', 'Thin, and never cold.');
UPDATE derived_fields SET value = json_set(value, '$.lore', '%Wicks lore') WHERE field = 'displayText' AND path LIKE '%/Population_Wicks.json';

-- What the game says about a faction on its screens stands on the mapper of the faction.
CREATE TEMP TABLE head (place TEXT, lantern TEXT, reed TEXT, owl TEXT);
INSERT INTO head VALUES
    ('/Quote',              'Somebody has to.',             'Must you?',               'Who?'),
    ('/LobbyIntroduction',  'A guild with oily hands.',     'Folk with big ears.',     'A court with big eyes.'),
    ('/Description',        'Turns <a=GameDust>copper</a> into light.', 'Turns light off.', 'Watches.'),
    ('/Lore',               'It began with a stubbed toe.', 'It began with a lamp.',   'It began before that.'),
    ('/AffinityTitle',      'Bright Side',                  'Quiet Side',              'Upper Side'),
    ('/Difficulty',         'Mild',                         'Hard',                    'Hard'),
    ('/Archetype',          'Neighbours',                   'Neighbours',              'Judges'),
    ('/ArchetypeDescription', 'They mean well.',            'They mean it.',           'They mean nothing by it.'),
    ('/FactionCharacteristics/0/Title', 'Light',            'Hushed',                   'Height'),
    ('/FactionCharacteristics/0/Description', 'More of it.', 'More of it.',            'More of it.'),
    ('/FactionCharacteristics/1/Title', 'Oil',              NULL,                      NULL),
    ('/FactionCharacteristics/1/Description', 'Runs out.',  NULL,                      NULL);
CREATE TEMP TABLE head_text (path TEXT, place TEXT, text TEXT);
INSERT INTO head_text
    SELECT 'FactionUIMapper/Faction_Lantern.json', place, lantern FROM head
    UNION ALL SELECT 'FactionUIMapper/Faction_Reed.json', place, reed FROM head WHERE reed IS NOT NULL
    UNION ALL SELECT 'FactionUIMapper/Faction_Owl.json', place, owl FROM head WHERE owl IS NOT NULL;
INSERT INTO texts (text_key, text) SELECT '%' || path || place, text FROM head_text;
INSERT INTO edges (from_path, json_pointer, to_key) SELECT path, place, '%' || path || place FROM head_text;

INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionAffinity/Affinity_Lantern.json', '/LeaderDefinition/serializableElementName', 'LeaderDefinition/Leader_Lantern.json'),
    ('FactionAffinity/Affinity_Reed.json', '/LeaderDefinition/serializableElementName', 'LeaderDefinition/Leader_Reed.json'),
    ('FactionAffinity/Affinity_Owl.json', '/LeaderDefinition/serializableElementName', 'LeaderDefinition/Leader_Owl.json'),
    ('FactionAffinity/Affinity_Lantern.json', '/GaugeDefinition/serializableElementName', 'EmpireFactionGaugeDefinition/Gauge_Oil.json'),
    ('FactionDefinition/Faction_Reed.json', '/ChildAlternateFactionReference/serializableElementName', 'FactionDefinition/Faction_Owl.json'),
    ('FactionDefinition/Faction_Reed.json', '/TraitReferences/10/serializableElementName', 'FactionTrait/Trait_Reed_Whisper.json'),
    ('FactionDefinition/Faction_Reed.json', '/TraitReferences/2/serializableElementName', 'FactionTrait/Trait_Reed_Dark.json'),
    ('FactionDefinition/Faction_Reed.json', '/TraitReferences/3/serializableElementName', 'FactionTrait/Trait_Reed_Moody.json'),
    ('FactionDefinition/Faction_Owl.json', '/TraitReferences/1/serializableElementName', 'FactionTrait/Trait_Owl_Stare.json');

-- The game shows a trait in the window of the empire or it does not. Whispers prints a heading and the lines behind it as equal lines.
INSERT INTO derived_fields (path, field, value) VALUES
    ('FactionTrait/Trait_Lantern_Units.json', 'traitWindows', '{"windows": ["lobby", "empire"]}'),
    ('FactionTrait/Trait_Rope.json',          'traitWindows', '{"windows": ["empire"]}'),
    ('FactionTrait/Trait_Reed_Whisper.json',  'traitWindows', '{"windows": ["empire"]}'),
    ('FactionTrait/Trait_Reed_Dark.json',     'traitWindows', '{"windows": ["empire"]}'),
    ('FactionTrait/Trait_Reed_Moody.json',    'traitWindows', '{"windows": []}'),
    ('FactionTrait/Trait_Owl_Stare.json',     'traitWindows', '{"windows": ["empire"]}'),
    ('FactionTrait/Trait_Reed_Moody.json',    'aiCharacter', '{"archetype": "Moody"}'),
    ('FactionTrait/Trait_Reed_Whisper.json',  'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Ears", "state": "rendered", "text": "+2 Ears"},
        {"kind": "mapperLine", "key": "%30", "state": "rendered", "text": "Adds an effect to <b>Reed Torch</b>:"},
        {"kind": "propertyEffect", "key": "Whisper", "state": "rendered", "text": "+1 Whisper per Moth"},
        {"kind": "mapperLine", "key": "%31", "state": "rendered", "text": "Adds an effect to <b>Soup Kitchen</b>:"}]'),
    ('FactionTrait/Trait_Lantern_Units.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_AddUnitsToStartingArmy", "textKey": "%StartingArmy",
            "records": [{"key": "Unit_Spark"}, {"key": "Unit_Spark"}]}]}]'),
    ('FactionTrait/Trait_Rope.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_UnlockTechnology", "textKey": "%BeginsWithRope", "records": [{"key": "Tech_Rope"}]}]}]'),
    ('FactionTrait/Trait_Reed_Dark.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_ChangeEmpireFactionState", "textKey": "%NotDecided", "records": [{"key": "State_Start"}]}]}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('FactionTrait/Trait_Lantern_Units.json', 'gives', '$[0].effects[0].records[0].key', 'UnitDefinition_Lantern/Unit_Spark.json'),
    ('FactionTrait/Trait_Lantern_Units.json', 'gives', '$[0].effects[0].records[1].key', 'UnitDefinition_Lantern/Unit_Spark.json'),
    ('FactionTrait/Trait_Rope.json',          'gives', '$[0].effects[0].records[0].key', 'TechnologyDefinition/Tech_Rope.json'),
    ('FactionTrait/Trait_Reed_Dark.json',     'gives', '$[0].effects[0].records[0].key', 'EmpireFactionStateDefinition/State_Start.json');
INSERT INTO texts (text_key, text) VALUES
    ('%StartingArmy', 'Two of them are up already'), ('%BeginsWithRope', 'Knows how to tie a knot'), ('%NotDecided', 'Lamps are a matter of opinion');

-- The gauge counts jars of oil.
INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('EmpireFactionGaugeDefinition/Gauge_Oil.json', '/SerializableGaugePropertyOverride', 'PropertyMapperCollection/JarCount.json', 'JarCount'),
    ('PropertyMapperCollection/JarCount.json', '/Localization', NULL, '%Jars'),
    ('EmpireFactionGaugeDefinition/Gauge_Oil.json', '/SerializableNotificationLossUIMapperName', 'EmpireFactionGaugeUIMapper/Oil_Spilled.json', NULL),
    ('EmpireFactionGaugeUIMapper/Oil_Spilled.json', '/Description', NULL, '%Spilled');
INSERT INTO texts (text_key, text) VALUES ('%Jars', '<b>Jars</b>'), ('%Spilled', 'Somebody spilled it.');

-- The steps of the gauge stand here in the wrong order. The threshold of a population is a rule and not a number. A trait of the Lantern Guild makes
-- its people less shy. Enough of them open the Lamp Post, which others have too.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionTrait/Trait_Lantern_Units.json', '/serializationData/SerializationNodes/9/Data', 'Descriptor/Effect_Bold.json');
INSERT INTO records (path, json) VALUES ('Descriptor/Effect_Bold.json', '{"Effects": [{"Path": {"Validations": []}, "PropertyEffects": [
        {"TargetProperty": "Shy", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 1000}]}]}]}');
INSERT INTO records (path, json) VALUES
    ('PopulationRpnDefinition/Few_2.json', '{"RpnOperationStack": [], "ConstantStack": [{"RawValue": 2000}], "PropertyLocalNameStack": []}'),
    ('PopulationRpnDefinition/Few_3.json', '{"RpnOperationStack": [10, 9, 1], "ConstantStack": [{"RawValue": 3000}], "PropertyLocalNameStack": ["Shy"]}'),
    ('PopulationRpnDefinition/Few_6.json', '{"RpnOperationStack": [10, 9, 1], "ConstantStack": [{"RawValue": 6000}], "PropertyLocalNameStack": ["Shy"]}');
INSERT INTO derived_fields (path, field, value) VALUES
    ('EmpireFactionGaugeDefinition/Gauge_Oil.json', 'gives', '[
        {"list": "Steps", "step": 2, "threshold": {"value": 9}, "effects": [
            {"effect": "SimulationEventEffect_UnlockConstructible", "records": [{"key": "Unit_Lighthouse"}]},
            {"effect": "SimulationEventEffect_ApplyDescriptor", "records": [{"key": "Effect_Evening"}]}]},
        {"list": "Steps", "step": 1, "threshold": {"value": 4}, "effects": [
            {"effect": "SimulationEventEffect_UnlockAction", "records": [{"key": "Act_Signal"}]}]}]'),
    ('PopulationDefinition/Population_Wicks.json', 'gives', '[
        {"list": "PopulationCollection", "step": 1, "threshold": {"formula": "Few_3", "words": "3 - shyness"}, "effects": [
            {"effect": "SimulationEventEffect_ApplyDescriptor", "records": [{"key": "Effect_Evening"}]},
            {"effect": "SimulationEventEffect_UnlockConstructible", "records": [{"key": "District_Post"}]}]}]'),
    ('PopulationDefinition/Population_Owls.json', 'gives', '[
        {"list": "PopulationCollection", "step": 1, "threshold": {"formula": "Few_2", "words": "2"}, "effects": [
            {"effect": "SimulationEventEffect_ApplyDescriptor", "records": [{"key": "Effect_Evening"}]}]},
        {"list": "PopulationCollection", "step": 2, "threshold": {"formula": "Few_6", "words": "6 - shyness"}, "effects": [
            {"effect": "SimulationEventEffect_UnlockConstructible", "records": [{"key": "Improvement_Perch"}]}]}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('EmpireFactionGaugeDefinition/Gauge_Oil.json', 'gives', '$[0].effects[0].records[0].key', 'UnitDefinition_Lantern/Unit_Lighthouse.json'),
    ('EmpireFactionGaugeDefinition/Gauge_Oil.json', 'gives', '$[0].effects[1].records[0].key', 'Descriptor/Effect_Evening.json'),
    ('EmpireFactionGaugeDefinition/Gauge_Oil.json', 'gives', '$[1].effects[0].records[0].key', 'EmpireActionDefinition/Act_Signal.json'),
    ('PopulationDefinition/Population_Wicks.json', 'gives', '$[0].threshold.formula', 'PopulationRpnDefinition/Few_3.json'),
    ('PopulationDefinition/Population_Owls.json', 'gives', '$[0].threshold.formula', 'PopulationRpnDefinition/Few_2.json'),
    ('PopulationDefinition/Population_Owls.json', 'gives', '$[1].threshold.formula', 'PopulationRpnDefinition/Few_6.json'),
    ('PopulationDefinition/Population_Wicks.json', 'gives', '$[0].effects[0].records[0].key', 'Descriptor/Effect_Evening.json'),
    ('PopulationDefinition/Population_Wicks.json', 'gives', '$[0].effects[1].records[0].key', 'DistrictDefinition/District_Post.json'),
    ('PopulationDefinition/Population_Owls.json', 'gives', '$[0].effects[0].records[0].key', 'Descriptor/Effect_Evening.json'),
    ('PopulationDefinition/Population_Owls.json', 'gives', '$[1].effects[0].records[0].key', 'ImprovementDefinition/Improvement_Perch.json');

-- The Embers come only from an action. The Night Owls live with the Marsh Choir; an event brings one to the Reed Folk too, but that says
-- nothing about who can live with the Choir.
INSERT INTO derived_fields (path, field, value) VALUES
    ('PopulationDefinition/Population_Wicks.json', 'sources', '{"state": "found", "hidden": [], "from": [
        {"kind": "faction", "key": "Faction_Lantern", "factions": ["Faction_Lantern"]}]}'),
    ('PopulationDefinition/Population_Embers.json', 'sources', '{"state": "found", "hidden": [], "from": [
        {"kind": "customFaction", "key": null, "factions": []}, {"kind": "action", "key": "Act_Signal", "factions": ["Faction_Lantern"]}]}'),
    ('PopulationDefinition/Population_Owls.json', 'sources', '{"state": "found", "hidden": [], "from": [
        {"kind": "event", "key": "Event_Hoot", "factions": ["Faction_Reed"], "closedBy": ["Trait_Owl_Stare"]},
        {"kind": "minorFaction", "key": "Minor_Marsh", "factions": ["Faction_Lantern", "Faction_Owl"], "closedBy": ["Trait_Reed_Whisper"]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('PopulationDefinition/Population_Wicks.json',  'sources', '$.from[0].key', 'FactionDefinition/Faction_Lantern.json'),
    ('PopulationDefinition/Population_Embers.json', 'sources', '$.from[1].key', 'EmpireActionDefinition/Act_Signal.json'),
    ('PopulationDefinition/Population_Owls.json',   'sources', '$.from[0].closedBy[0]', 'FactionTrait/Trait_Owl_Stare.json'),
    ('PopulationDefinition/Population_Owls.json',   'sources', '$.from[1].key', 'MinorFactionDefinition/Minor_Marsh.json'),
    ('PopulationDefinition/Population_Owls.json',   'sources', '$.from[1].closedBy[0]', 'FactionTrait/Trait_Reed_Whisper.json');

-- What a stance does through an action stands on a status that belongs to the action. Hush puts one of its own on a village: only what asks for that
-- comes from Hush, and the Yawns of the same effect are there all the time. Wave puts nothing on anything, so all of its effect is its own.
INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('EmpireActionDefinition/Act_Hush.json', '/VillageStatus/serializableElementName', 'StatusDefinition/Status_Hushing.json', 'Status_Hushing'),
    ('EmpireActionDefinition/Act_Hush.json', '/RelatedStatuses/0/serializableElementName', 'StatusDefinition/Status_Hush_Quiet.json', 'Status_Hush_Quiet'),
    ('EmpireActionDefinition/Act_Wave.json', '/RelatedStatuses/0/serializableElementName', 'StatusDefinition/Status_Wave_Quiet.json', 'Status_Wave_Quiet'),
    ('StatusDefinition/Status_Hushing.json', '/Descriptor/serializableElementName', 'Descriptor/Tag_Hushing.json', 'Tag_Hushing'),
    ('StatusDefinition/Status_Hush_Quiet.json', '/Descriptor/serializableElementName', 'Descriptor/Effect_Hush_Quiet.json', 'Effect_Hush_Quiet'),
    ('StatusDefinition/Status_Wave_Quiet.json', '/Descriptor/serializableElementName', 'Descriptor/Effect_Wave_Quiet.json', 'Effect_Wave_Quiet');
INSERT INTO records (path, json) VALUES
    ('Descriptor/Effect_Hush_Quiet.json', '{"Effects": [
        {"Path": {"Validations": []}, "PropertyEffects": [{"TargetProperty": "Yawns"}]},
        {"Path": {"Validations": [{"serializableElementName": "Tag_Hushing", "Inverted": true}]}, "PropertyEffects": [{"TargetProperty": "Yawns"}]},
        {"Path": {"Validations": [{"serializableElementName": "Tag_Hushing"}]}, "PropertyEffects": [{"TargetProperty": "Naps"}, {"TargetProperty": "Dreams"}]}]}'),
    ('Descriptor/Effect_Wave_Quiet.json', '{"Effects": [{"Path": {"Validations": []}, "PropertyEffects": [{"TargetProperty": "Hands"}]}]}');
INSERT INTO derived_fields (path, field, value) VALUES
    ('StatusDefinition/Status_Hushing.json', 'statusScope', '{"receiver": "Settlement"}'),
    ('Descriptor/Effect_Hush_Quiet.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Yawns", "state": "rendered", "text": "+1 Yawns on Beds"},
        {"kind": "propertyEffect", "key": "Yawns", "state": "rendered", "text": "+2 Yawns where nobody hushes"},
        {"kind": "propertyEffect", "key": "Naps", "state": "rendered", "text": "+3 Naps on Village"},
        {"kind": "propertyEffect", "key": "Dreams", "state": "rendered", "text": "+4 Dreams on Village"}]'),
    ('Descriptor/Effect_Wave_Quiet.json', 'tooltipLines', '[{"kind": "propertyEffect", "key": "Hands", "state": "rendered", "text": "+2 Hands"}]');

-- How long a Hush lasts and how likely somebody snores stand on an effect that is named after it, and both grow with the moths. A Signal Fire has its
-- numbers itself: one is raised by something that has a line of its own, and one is a number for which the game has no word.
INSERT INTO edges (from_path, json_pointer, to_key) VALUES
    ('PropertyMapperCollection/ActionLight03NeverEndingDayDuration.json', '/Localization', '%HushTurns'),
    ('PropertyMapperCollection/ActionLand01RiftCreationChance.json', '/Localization', '%SnoreChance');
INSERT INTO texts (text_key, text) VALUES ('%HushTurns', 'Length of a Hush'), ('%SnoreChance', 'Chance that somebody snores.');
INSERT INTO derived_fields (path, field, value) VALUES
    ('Descriptor/Effect_Act_Hush.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "ActionLight03NeverEndingDayDuration", "state": "rule", "words": "+(5 + 5 × Moths) Length of a Hush"},
        {"kind": "propertyEffect", "key": "ActionLand01RiftCreationChance", "state": "rule", "words": "+(1 - 0.2 × Moths) Chance that somebody snores."}]'),
    ('RpnDefinition/Rule_Signal_Damage.json', 'ruleForm', '{"inputs": [{"property": "BigFire", "word": "Big Fire"}]}'),
    ('RpnDefinition/Rule_Signal_Range.json',  'ruleForm', '{"inputs": [{"property": "FireLevel", "atelierWord": "level of the Fire"}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('EmpireActionDefinition/Act_Signal.json', 'factionAction', '$.amounts[0].amount.formula', 'RpnDefinition/Rule_Signal_Damage.json'),
    ('EmpireActionDefinition/Act_Signal.json', 'factionAction', '$.amounts[1].amount.formula', 'RpnDefinition/Rule_Signal_Range.json');

-- The moths come from one Moth House. It has three levels, and the Reed Folk get only to the second.
INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('Descriptor/Effect_Moths.json', '/Effects/0/PropertyEffects/0/TargetProperty', 'PropertyMapperCollection/MothCount.json', 'MothCount'),
    ('DistrictDefinition/District_Moths.json', '/OwnDescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Moths.json', 'Effect_Moths');
INSERT INTO derived_fields (path, field, value) VALUES
    ('DistrictDefinition/District_Moths.json',   'uniqueness', '{"value": "onePerEmpire"}'),
    ('DistrictDefinition/District_Moths.json',   'levelUp', '{"next": "District_Moths_2", "possible": true, "entries": [], "factions": {"Faction_Reed": 0, "Faction_Owl": 0}}'),
    ('DistrictDefinition/District_Moths_2.json', 'levelUp', '{"next": "District_Moths_3", "possible": true, "entries": [], "factions": {"Faction_Reed": null, "Faction_Owl": 0}}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('DistrictDefinition/District_Moths.json',   'levelUp', '$.next', 'DistrictDefinition/District_Moths_2.json'),
    ('DistrictDefinition/District_Moths_2.json', 'levelUp', '$.next', 'DistrictDefinition/District_Moths_3.json');

-- Hush and Wave are given by nothing. They hang on the state that Dark Nights sets. Nothing leads to the Medal.
INSERT INTO derived_fields (path, field, value) VALUES
    ('EmpireActionDefinition/Act_Signal.json', 'factionAction', '{"money": {"value": 60, "words": null}, "influence": {"rule": "5 * Lamps", "words": "5 × Lamps"},
        "resources": [], "cooldown": {"value": 3}, "project": null, "factionStates": [], "amounts": [
            {"field": "DamageOnArmies", "amount": {"formula": "Rule_Signal_Damage", "words": "150 + Big Fire"}},
            {"field": "EffectRange", "amount": {"formula": "Rule_Signal_Range", "words": "level of the Fire + 1"}},
            {"field": "DistanceRPN", "amount": {"words": "0.5"}}]}'),
    ('EmpireActionDefinition/Act_Hush.json', 'factionAction', '{"money": null, "influence": null, "resources": [], "cooldown": null,
        "project": {"resource": "Science", "amount": {"formula": "Rule_Hush", "words": "12 + 2 × Moths"}}, "factionStates": [
            {"factionState": "State_Start", "state": "Forbidden"}, {"factionState": "State_Quiet", "state": "Encouraged"},
            {"factionState": "State_Quiet_2", "state": "Encouraged"}, {"factionState": "State_Loud", "state": "Forbidden"},
            {"factionState": "State_Quiet_3", "state": "Encouraged"}]}'),
    ('EmpireActionDefinition/Act_Wave.json', 'factionAction', '{"money": {"value": 20}, "influence": null, "resources": [], "cooldown": null,
        "project": null, "factionStates": [
            {"factionState": "State_Start", "state": "Forbidden"}, {"factionState": "State_Quiet", "state": "Tolerated"},
            {"factionState": "State_Quiet_2", "state": "Tolerated"}, {"factionState": "State_Loud", "state": "Encouraged"}]}'),
    ('EmpireActionDefinition/Act_Medal.json', 'factionAction', '{"money": null, "influence": null, "resources": [], "cooldown": null,
        "project": null, "factionStates": []}'),
    ('EmpireFactionStateDefinition/State_Start.json', 'powerEffects', '[]'),
    ('EmpireFactionStateDefinition/State_Quiet.json', 'powerEffects', '[
        {"action": "Act_Hush", "statuses": [{"status": "Status_Sulk", "on": "settlements", "turns": 4}], "councilEventChance": 0.25}]'),
    ('EmpireFactionStateDefinition/State_Quiet_2.json', 'powerEffects', '[
        {"action": "Act_Hush", "statuses": [{"status": "Status_Sulk", "on": "settlements", "turns": 2}], "councilEventChance": 0}]'),
    ('EmpireFactionStateDefinition/State_Quiet_3.json', 'powerEffects', '[]'),
    ('EmpireFactionStateDefinition/State_Loud.json', 'powerEffects', '[{"action": "Act_Wave", "statuses": [], "councilEventChance": 0}]'),
    ('StatusDefinition/Status_Sulk.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "-1 Songs"}]');
INSERT INTO derived_links (path, field, place, to_path)
    SELECT action.path, 'factionAction', '$.factionStates[' || state.key || '].factionState',
        'EmpireFactionStateDefinition/' || (state.value ->> '$.factionState') || '.json'
    FROM derived_fields action, json_each(action.value, '$.factionStates') state WHERE action.field = 'factionAction';
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('EmpireFactionStateDefinition/State_Quiet.json',   'powerEffects', '$[0].action', 'EmpireActionDefinition/Act_Hush.json'),
    ('EmpireFactionStateDefinition/State_Quiet.json',   'powerEffects', '$[0].statuses[0].status', 'StatusDefinition/Status_Sulk.json'),
    ('EmpireFactionStateDefinition/State_Quiet_2.json', 'powerEffects', '$[0].action', 'EmpireActionDefinition/Act_Hush.json'),
    ('EmpireFactionStateDefinition/State_Quiet_2.json', 'powerEffects', '$[0].statuses[0].status', 'StatusDefinition/Status_Sulk.json'),
    ('EmpireFactionStateDefinition/State_Loud.json',    'powerEffects', '$[0].action', 'EmpireActionDefinition/Act_Wave.json');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('EmpireFactionStateDefinition/State_Quiet.json', '/Descriptors/0/serializableElementName', 'Descriptor/Effect_Evening.json'),
    ('EmpireFactionStateDefinition/State_Quiet.json', '/Descriptors/1/serializableElementName', 'Descriptor/Effect_Hush_Quiet.json'),
    ('EmpireFactionStateDefinition/State_Quiet.json', '/Descriptors/2/serializableElementName', 'Descriptor/Effect_Wave_Quiet.json'),
    ('EmpireFactionStateDefinition/State_Quiet.json', '/CostModifiers/0/serializableElementName', 'CostModifierDefinition/Modifier_Soup.json'),
    ('EmpireFactionStateDefinition/State_Quiet.json', '/CostModifiers/1/serializableElementName', 'CostModifierDefinition/Modifier_Hush.json'),
    ('PopulationDefinition/Population_Wicks.json', '/WorkerDescriptors/0/serializableElementName', 'Descriptor/Effect_Wicks.json');
-- Hush is half as dear while everybody is hushed. Its price rises with the moths; every one of the Wicks adds something to another price.
INSERT INTO derived_fields (path, field, value) VALUES
    ('CostModifierDefinition/Modifier_Hush.json', 'tooltipLines', '[{"kind": "costModifier", "key": "Price", "state": "rendered", "text": "-50% cost on Hush"}]'),
    ('CostModifierDefinition/Modifier_Soup.json', 'costModifier', '{"costType": "Production", "operation": "multiply", "value": 0.9,
        "target": {"type": "ConstructibleName", "names": ["Improvement_Soup"]}}'),
    ('CostModifierDefinition/Modifier_Hush.json', 'costModifier', '{"costType": "EmpireProject", "operation": "multiply", "value": 0.5,
        "target": {"type": "EmpireActionType", "names": ["Act_Hush"]}}'),
    ('RpnDefinition/Rule_Hush.json', 'ruleForm', '{"inputs": [{"property": "MothCount", "word": "<b>Moths</b>"},
        {"property": "WickCost", "word": "cost of a <b>Wick</b>"}, {"property": "SongCount", "atelierWord": "songs of the Choir"}]}');
INSERT INTO records (path, json) VALUES ('Descriptor/Effect_Wicks.json', '{"Effects": [{"Path": {"Validations": []}, "PropertyEffects": [
    {"TargetProperty": "WickCost", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 7000}]}]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('EmpireActionDefinition/Act_Hush.json', 'factionAction', '$.project.amount.formula', 'RpnDefinition/Rule_Hush.json');
INSERT INTO edges (from_path, json_pointer, to_key) VALUES
    ('EmpireActionStateUIMappers/EmpireActionStateTolerated.json',  '/RawTitle', '%OpinionTolerated'),
    ('EmpireActionStateUIMappers/EmpireActionStateEncouraged.json', '/RawTitle', '%OpinionEncouraged'),
    ('EmpireActionStateUIMappers/EmpireActionStateForbidden.json',  '/RawTitle', '%OpinionForbidden');
INSERT INTO texts (text_key, text) VALUES
    ('%EmpireActionDefinition/Act_IsEmpireProjectActionReady', '{0} is asleep.' || char(10) || 'All {1} of an evening go into it.' || char(10) || '(It wants {2})'),
    ('%OpinionTolerated', 'Shrugged At'), ('%OpinionEncouraged', 'Applauded'), ('%OpinionForbidden', 'Frowned Upon');

-- The quests. The story of the Reed Folk has three chapters. The second goes one of two ways; the third begins the same
-- for everybody, and then it goes one of two ways. An old copy of it can never be reached, and one of
-- the other quests only comes when somebody fails.
CREATE TEMP TABLE tale (key TEXT, title TEXT, line TEXT, faction TEXT, minor TEXT, scenario TEXT, number INT, place INT, reachable TEXT, again INT);
INSERT INTO tale VALUES
    ('Story_Lantern',      'A Long Evening',      'Line_Lantern', 'Faction_Lantern', NULL, NULL, 1, 0, 'yes', 0),
    ('Story_Owl',          'Court Is in Session', 'Line_Owl',     'Faction_Owl',     NULL, NULL, 1, 0, 'yes', 0),
    ('Story_Reed_1',       'Lights Out',          'Line_Reed',    'Faction_Reed',    NULL, NULL, 1, 0, 'yes', 0),
    ('Story_Reed_1_Next',  'Lights Out',          'Line_Reed',    'Faction_Reed',    NULL, NULL, 1, 1, 'yes', 0),
    ('Story_Reed_2_Quiet', 'Hush Now',            'Line_Reed',    'Faction_Reed',    NULL, NULL, 2, 0, 'yes', 0),
    ('Story_Reed_2_Loud',  'Bang the Drum',       'Line_Reed',    'Faction_Reed',    NULL, NULL, 2, 1, 'yes', 0),
    ('Story_Reed_3',       'Three Knocks',        'Line_Reed',    'Faction_Reed',    NULL, NULL, 3, 0, 'yes', 0),
    ('Story_Reed_3_Open',  'Somebody Is There',   'Line_Reed',    'Faction_Reed',    NULL, NULL, 3, 1, 'yes', 0),
    ('Story_Reed_3_Shut',  'Nobody Is There',     'Line_Reed',    'Faction_Reed',    NULL, NULL, 3, 2, 'yes', 0),
    ('Story_Reed_Old',     'Lamps Out',           'Line_Reed',    'Faction_Reed',    NULL, NULL, NULL, NULL, 'no', 0),
    ('Side_Reed_1',        'A Lost Slipper',      NULL,           'Faction_Reed',    NULL, NULL, NULL, NULL, 'yes', 0),
    ('Side_Reed_2',        'A Lost Slipper',      NULL,           'Faction_Reed',    NULL, NULL, NULL, NULL, 'yes', 0),
    ('Side_Reed_Again',    'Barefoot',            NULL,           'Faction_Reed',    NULL, NULL, NULL, NULL, 'yes', 1),
    ('Tutorial_Reed',      'How to Blow',         NULL,           'Faction_Reed',    NULL, 'Lesson', NULL, NULL, 'yes', 0),
    ('Quest_Marsh_1',      'The Third Voice',     NULL,           NULL, 'Minor_Marsh', NULL, NULL, NULL, 'yes', 0),
    ('Quest_Marsh_2',      'The Third Voice',     NULL,           NULL, 'Minor_Marsh', NULL, NULL, NULL, 'yes', 0);
INSERT INTO texts (text_key, text) SELECT '%' || key || ' title', title FROM tale;
INSERT INTO derived_fields (path, field, value)
    SELECT 'QuestDefinition/' || key || '.json', 'recordKind', '{"kind": "quest"}' FROM tale
    UNION ALL SELECT 'QuestDefinition/' || key || '.json', 'visibility', '{"visibility": "public"}' FROM tale
    UNION ALL SELECT 'QuestDefinition/' || key || '.json', 'displayText', '{"title": null}' FROM tale
    UNION ALL SELECT 'QuestDefinition/' || key || '.json', 'questFlow', json_object('title', '%' || key || ' title',
        'story', json_object('line', line, 'factions', iif(faction IS NULL, NULL, json_array(faction)), 'scenario', scenario, 'minorFaction', minor),
        'chapter', iif(number IS NULL, NULL, json_object('chapter', replace(key, '_Next', ''), 'number', number, 'index', place))) FROM tale
    UNION ALL SELECT 'QuestDefinition/' || key || '.json', 'questStartReasons',
        json_object('reachable', reachable, 'onlyAfterFailure', json(iif(again, 'true', 'false'))) FROM tale;
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('QuestDefinition/Story_Reed_1_Next.json',  'questFlow', '$.choices[0].steps[0].rewards[0].records[0]', 'EmpireFactionStateDefinition/State_Quiet.json'),
    ('QuestDefinition/Story_Reed_1_Next.json',  'questFlow', '$.choices[1].steps[0].rewards[0].records[0]', 'EmpireFactionStateDefinition/State_Loud.json'),
    ('QuestDefinition/Story_Reed_2_Quiet.json', 'questFlow', '$.choices[0].steps[0].rewards[0].records[0]', 'EmpireFactionStateDefinition/State_Quiet.json'),
    ('QuestDefinition/Story_Reed_2_Quiet.json', 'questFlow', '$.choices[0].steps[1].rewards[0].records[0]', 'EmpireFactionStateDefinition/State_Quiet_3.json'),
    ('QuestDefinition/Story_Reed_2_Quiet.json', 'questFlow', '$.choices[1].steps[0].rewards[0].records[0]', 'EmpireFactionStateDefinition/State_Quiet_2.json'),
    ('QuestDefinition/Story_Reed_1_Next.json',  'questFlow', '$.choices[0].next', 'QuestDefinition/Story_Reed_2_Quiet.json'),
    ('QuestDefinition/Story_Reed_Old.json',     'questFlow', '$.choices[0].steps[0].rewards[0].records[0]', 'EmpireFactionStateDefinition/State_Loud.json');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('QuestDefinition/Story_Reed_3.json', 'questFlow', '$.choices[0].next', 'QuestDefinition/Story_Reed_3_Open.json'),
    ('QuestDefinition/Story_Reed_3.json', 'questFlow', '$.choices[0].steps[0].next', 'QuestDefinition/Story_Reed_3_Shut.json');
-- The first choice has two buttons. The second quest asks nothing for its first way, so the button before it counts; one outcome of that way can
-- never come. For its other way the game draws one of two outcomes.
INSERT INTO texts (text_key, text) VALUES ('%Blow', 'Blow it out'), ('%Drum', 'Hit the drum'), ('%Sit', 'Sit in the dark');
UPDATE derived_fields SET value = json_set(value, '$.choices', json('[{"buttons": [{"key": "%Blow"}], "steps": [{}]}, {"buttons": [{"key": "%Drum"}], "steps": [{}]}]'))
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_1_Next.json';
UPDATE derived_fields SET value = json_set(value, '$.choices', json('[{"buttons": [], "steps": [{}, {"onlyIf": {"never": true}}]},
    {"buttons": [{"key": "%Sit"}], "steps": [{}, {"onlyIf": {"plain": "Only at night"}}]}]'))
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_2_Quiet.json';
UPDATE derived_fields SET value = json_set(value, '$.choices', json('[{"buttons": [], "steps": [{}]}]'))
    WHERE field = 'questFlow' AND path = 'QuestDefinition/Story_Reed_Old.json';
-- In a Nap the game chooses by itself.
INSERT INTO derived_fields (path, field, value)
    SELECT 'FactionAffinity/' || column1 || '.json', 'questStarts', '{"turns": [{"speed": "Speed_Nap", "choice": "hidden", "turn": 0},
        {"speed": "Speed_Night", "choice": "offered", "turn": 5}]}' FROM (VALUES ('Affinity_Lantern'), ('Affinity_Reed'), ('Affinity_Owl'));
INSERT INTO derived_links (path, field, place, to_path)
    SELECT 'FactionAffinity/' || column1 || '.json', 'questStarts', '$.quest', 'QuestDefinition/' || column2 || '.json'
        FROM (VALUES ('Affinity_Lantern', 'Story_Lantern'), ('Affinity_Reed', 'Story_Reed_1'), ('Affinity_Owl', 'Story_Owl'))
    UNION ALL SELECT path, 'questStarts', '$.turns[0].speed', 'GameSpeedDefinition/Speed_Nap.json' FROM derived_fields WHERE field = 'questStarts'
    UNION ALL SELECT path, 'questStarts', '$.turns[1].speed', 'GameSpeedDefinition/Speed_Night.json' FROM derived_fields WHERE field = 'questStarts';

-- What a Reed Torch costs is a price that only the Reed Folk pay. Of what could change it, one is never in the game, one has a name for nobody,
-- and one is a technology that only the Lantern Guild can have.
INSERT INTO derived_fields (path, field, value) VALUES
    ('Descriptor/Tag_Reed.json', 'basePrices', '[{"price": "torch", "words": "A Reed Torch costs 3 Copper to blow out, and 2 more for each one after the first, but never more than 9.",
        "numbers": {"base": 3, "perFurther": 2, "most": 9},
        "givenBy": [{"kind": "trait", "key": "Trait_Reed_Dark"}], "changedBy": [
            {"inUse": true, "type": "share", "value": -0.5, "givenBy": [{"key": "Status_Sulk", "internal": false}, {"key": "Status_Inner", "internal": true}]},
            {"inUse": false, "type": "add", "value": 2, "givenBy": [{"key": "Tech_Wick", "internal": false}]},
            {"inUse": true, "type": "add", "value": -1, "givenBy": [{"key": "Tech_Lens", "internal": false}]}]}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('Descriptor/Tag_Reed.json', 'basePrices', '$[0].givenBy[0].key', 'FactionTrait/Trait_Reed_Dark.json'),
    ('Descriptor/Tag_Reed.json', 'basePrices', '$[0].changedBy[0].givenBy[0].key', 'StatusDefinition/Status_Sulk.json'),
    ('Descriptor/Tag_Reed.json', 'basePrices', '$[0].changedBy[1].givenBy[0].key', 'TechnologyDefinition/Tech_Wick.json'),
    ('Descriptor/Tag_Reed.json', 'basePrices', '$[0].changedBy[2].givenBy[0].key', 'TechnologyDefinition/Tech_Lens.json');

-- The glossary. A word belongs to a faction if its text names that one alone, once or several of them. A word of battles never does.
CREATE TEMP TABLE word (path TEXT, title TEXT, description TEXT);
INSERT INTO word VALUES
    ('StaticDataTooltipDefinition_Game/GameInfluence.json',            'Say',         NULL),
    ('StaticDataTooltipDefinition_Game/GameScience.json',              'Ideas',       NULL),
    ('StaticDataTooltipDefinition_Game/GameFood.json',                 'Soup',        NULL),
    ('StaticDataTooltipDefinition_Game/GameMinorFactionPeaceful.json', 'Gentle',    'A word for choirs.
Opens the door.
Brings a cup.'),
    ('StaticDataTooltipDefinition_Game/GameMinorFactionHostile.json',  'Grumpy',     'Does not.'),
    ('StaticDataTooltipDefinition_Game/GameWhisper.json',              'Murmur',     'The Reed Folk talk like this near a <a=BattleWick>wick</a>.'),
    ('StaticDataTooltipDefinition_Game/GameVerdict.json',              'Verdict',     'Two Owl Courts never reach the same one.'),
    ('StaticDataTooltipDefinition_Game/GameHandshake.json',            'Handshake',   'Between the Lantern Guild and the Reed Folk.'),
    ('StaticDataTooltipDefinition_Battle/BattleGlare.json',            'Glare',       'Only the Lantern Guild can do it.');
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM word;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' description', description FROM word WHERE description IS NOT NULL;
INSERT INTO edges (from_path, json_pointer, to_key)
    SELECT path, '/references/RefIds/0/data/Title', '%' || path || ' title' FROM word
    UNION ALL SELECT path, '/references/RefIds/0/data/Description', '%' || path || ' description' FROM word WHERE description IS NOT NULL;

-- The Marsh Choir.
INSERT INTO edges (from_path, json_pointer, to_key) VALUES
    ('MinorFactionDefinition/Minor_Marsh.json', '/MinorEmpireDescriptors/0/serializableElementName', 'Tag_MinorFaction'),
    ('MinorFactionDefinition/Minor_Marsh.json', '/MinorEmpireDescriptors/1/serializableElementName', 'Tag_MinorFaction_Affinity_Peaceful');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('ElderCourtesanDefinition/Elder_Marsh.json', '/Faction/serializableElementName', 'MinorFactionDefinition/Minor_Marsh.json'),
    ('ElderCourtesanDefinition/Elder_Marsh.json', '/CouncilorEffect/serializableElementName', 'CouncilorEffectDefinitions/Council_Oil.json'),
    ('ElderCourtesanDefinition/Elder_Marsh.json', '/PartnerEffect/serializableElementName', 'PartnerEffectDefinition/Partner_Hum.json');
INSERT INTO derived_fields (path, field, value) VALUES
    ('PartnerEffectDefinition/Partner_Hum.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "+3 Songs"}]'),
    ('ProtectorateTrait/Trait_Choir_1.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "+4 Songs"}]'),
    ('ProtectorateTrait/Trait_Choir_2.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Songs", "state": "rendered", "text": "+4 Songs"}]'),
    ('MinorFactionDefinition/Minor_Marsh.json', 'minorFactionTerms', '{"traits": ["Trait_Choir_1", "Trait_Choir_2"], "prices": [
        {"for": "assimilation", "resource": "Influence", "eachTurn": false, "amount": null, "words": "20 per choir"},
        {"for": "cohabitation", "resource": "Influence", "eachTurn": true, "amount": 3},
        {"for": "bribe", "resource": "Dust", "eachTurn": false, "words": "(40 + 30 × (Moon - 1) + 10 × songs sung) × mood"}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('MinorFactionDefinition/Minor_Marsh.json', 'minorFactionTerms', '$.traits[0]', 'ProtectorateTrait/Trait_Choir_1.json'),
    ('MinorFactionDefinition/Minor_Marsh.json', 'minorFactionTerms', '$.traits[1]', 'ProtectorateTrait/Trait_Choir_2.json'),
    ('MinorFactionDefinition/Minor_Marsh.json', 'minorFactionTerms', '$.prices[0].key', 'RpnDefinition/Rule_Choir.json'),
    ('MinorFactionDefinition/Minor_Marsh.json', 'minorFactionTerms', '$.prices[2].key', 'RpnDefinition/Rule_Flatter.json');
