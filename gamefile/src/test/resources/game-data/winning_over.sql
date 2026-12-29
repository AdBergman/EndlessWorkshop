-- Read after the files above, because it adds to what they say.

-- What holds for every choir. Flattery is cheaper with the Twin Mirror, and for the Reed Folk after a quest; a trait that no faction has does not
-- count. The Lantern Guild joins with nobody for a price.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionDefinition/Faction_Lantern.json', '/TraitReferences/2/serializableElementName', 'FactionTrait/Trait_Lantern_Embers.json'),
    ('FactionTrait/Trait_Lantern_Embers.json', '/serializationData/SerializationNodes/9/Data', 'CostModifierDefinition/Modifier_Free.json'),
    ('TechnologyDefinition/Tech_Mirror.json',  '/serializationData/SerializationNodes/9/Data', 'CostModifierDefinition/Modifier_Flattery.json'),
    ('FactionTrait/Trait_Reed_Flattery.json',  '/serializationData/SerializationNodes/9/Data', 'CostModifierDefinition/Modifier_Flattery.json'),
    ('FactionTrait/Trait_Anybody.json',        '/serializationData/SerializationNodes/9/Data', 'CostModifierDefinition/Modifier_Flattery.json');
INSERT INTO derived_fields (path, field, value) VALUES
    ('CostModifierDefinition/Modifier_Flattery.json', 'costModifier', '{"kind": "action", "costType": "Money", "operation": "multiply", "value": 0.75,
        "target": {"type": "ActionType", "names": ["BribeVillage"]}}'),
    ('CostModifierDefinition/Modifier_Free.json', 'costModifier', '{"kind": "action", "costType": "Influence", "operation": "multiply", "value": 0,
        "target": {"type": "ActionType", "names": ["Assimilation"]}}'),
    ('RpnDefinition/Rule_Choir.json', 'ruleForm', '{"inputs": [{"property": "ChoirCount", "word": "choir"}]}'),
    ('RpnDefinition/Rule_Flatter.json', 'ruleForm', '{"inputs": [{"property": "EraLevel", "word": "Moon"},
        {"variable": "SongsSung", "atelierWord": "songs sung"}, {"variable": "Mood", "atelierWord": "mood"}]}'),
    ('ConstructibleActionDefinitions/ConstructibleAction_RebuildVillage.json', 'productionCost', '{"type": "Production", "words": "50 per Moon"}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('ConstructibleActionDefinitions/ConstructibleAction_RebuildVillage.json', 'productionCost', '$.formula', 'RpnDefinition/Rule_Flatter.json');

-- Everybody begins with one seat for a choir, once. A mark says that they have had it, and Stare sets the same mark, so the Owl Court gets none.
INSERT INTO edges (from_path, json_pointer, to_path)
    SELECT 'FactionAffinity/' || column1 || '.json', '/serializationData/SerializationNodes/29/Data', 'EmpireEffectEventDefinition/Event_Welcome.json'
    FROM (VALUES ('Affinity_Lantern'), ('Affinity_Reed'), ('Affinity_Owl'))
    UNION ALL SELECT 'EmpireEffectEventDefinition/Event_Welcome.json', '/serializationData/SerializationNodes/9/Data', 'Descriptor/Mark_Welcome.json'
    UNION ALL SELECT 'FactionTrait/Trait_Owl_Stare.json', '/serializationData/SerializationNodes/19/Data', 'Descriptor/Mark_Welcome.json';
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'gives', json_array(json_object('list', 'Effects', 'effects', json_array(json_object(
        'effect', 'SimulationEventEffect_UnlockProtectorateSlots', 'amount', json_object('value', amount), 'records', json_array()))))
    FROM (SELECT 'EmpireEffectEventDefinition/Event_Welcome.json' AS path, 1 AS amount
        UNION ALL SELECT 'FactionTrait/Trait_Reed_Flattery.json', 2
        UNION ALL SELECT 'FactionTrait/Trait_Anybody.json', 3);
UPDATE derived_fields SET value = json_insert(value, '$[0].effects[#]', json('{"effect": "SimulationEventEffect_UnlockProtectorateSlots", "shown": false,
    "amount": {"value": 1}, "records": []}')) WHERE field = 'gives' AND path IN ('TechnologyDefinition/Tech_Mirror.json', 'DeedDefinition/Deed_First.json');

-- What people eat; where nobody eats, they cost as much Copper as the second number says. That is the same one for the people of a choir.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('PopulationDefinition/Population_Wicks.json', '/Descriptors/0/serializableElementName', 'Descriptor/Effect_Appetite.json');
INSERT INTO records (path, json)
    SELECT 'Descriptor/' || column1 || '.json', '{"Effects": [{"PropertyEffects": [
        {"TargetProperty": "PopulationFoodConsumption", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": ' || column2 || '}]},
        {"TargetProperty": "PopulationMoneyConsumption", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": ' || column3 || '}]}]}]}'
    FROM (VALUES ('Effect_Appetite', 4000, 5000), ('Effect_Supper', 8000, 8000));

-- The Lantern Guild can make others sign.
UPDATE derived_fields SET value = json_insert(value, '$[0].effects[#]', json('{"effect": "SimulationEventEffect_AddEmpireExoticDiplomaticAbility",
    "shown": false, "records": [], "names": [{"field": "DiplomaticAbilities", "name": "ForceTreaty"}]}'))
    WHERE field = 'gives' AND path = 'TechnologyDefinition/Tech_Mirror.json';
INSERT INTO derived_fields (path, field, value) VALUES
    ('Descriptor/Tag_Treaty.json', 'basePrices', '[{"price": "forceTreaty", "words": "To hold the pen for somebody costs 30 Influence.",
        "numbers": {"base": 30}, "givenBy": null, "changedBy": []}, {"price": "crossing", "words": "A bridge costs 2 Copper.", "givenBy": null}]');

-- The Bog Drummers ask for the same as the Marsh Choir. As a partner, one Elder gives a trait and the other one an ability, and both the same line.
INSERT INTO edges (from_path, json_pointer, to_key) VALUES
    ('MinorFactionDefinition/Minor_Bog.json', '/MinorEmpireDescriptors/0/serializableElementName', 'Tag_MinorFaction_Affinity_Hostile');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('MinorFactionDefinition/Minor_Bog.json', '/FactionAffinityReference/serializableElementName', 'FactionAffinity/Affinity_Bog.json'),
    ('ElderCourtesanDefinition/Notable_Elder_Bog.json', '/PartnerEffect/serializableElementName', 'PartnerEffectDefinition/Partner_Tap.json'),
    ('ElderCourtesanDefinition/Notable_Elder_Bog.json', '/CouncilorEffect/serializableElementName', 'CouncilorEffectDefinitions/Council_Oil.json'),
    ('ElderCourtesanDefinition/Notable_Elder_Bog.json', '/Faction/serializableElementName', 'MinorFactionDefinition/Minor_Bog.json');
UPDATE edges SET to_key = replace(substr(to_path, instr(to_path, '/') + 1), '.json', '') WHERE json_pointer LIKE '/Faction/%' AND to_key IS NULL;
INSERT INTO derived_fields (path, field, value)
    SELECT 'PartnerEffectDefinition/Partner_Tap.json', field, value FROM derived_fields
        WHERE path = 'PartnerEffectDefinition/Partner_Hum.json' AND field = 'tooltipLines'
    UNION ALL SELECT 'MinorFactionDefinition/Minor_Bog.json', field, json_set(value, '$.traits', json('["Trait_Drum_1", "Trait_Drum_2"]')) FROM derived_fields
        WHERE path = 'MinorFactionDefinition/Minor_Marsh.json' AND field = 'minorFactionTerms';
INSERT INTO derived_fields (path, field, value) VALUES
    ('PartnerEffectDefinition/Partner_Hum.json', 'gives', '[{"list": "Effects", "effects": [
        {"effect": "SimulationEventEffect_AddHeroTrait", "shown": true, "records": [{"key": "HeroTrait_Drowsy"}]}]}]'),
    ('PartnerEffectDefinition/Partner_Tap.json', 'gives', '[{"list": "Effects", "effects": [
        {"effect": "SimulationEventEffect_ApplyUnitAbilityOnHero", "shown": true, "records": [{"key": "Ability_Kindle"}]}]}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('PartnerEffectDefinition/Partner_Hum.json', 'gives', '$[0].effects[0].records[0].key', 'HeroTrait_Definition/HeroTrait_Drowsy.json'),
    ('PartnerEffectDefinition/Partner_Tap.json', 'gives', '$[0].effects[0].records[0].key', 'UnitAbility/Ability_Kindle.json');
INSERT INTO derived_links (path, field, place, to_path)
    SELECT 'MinorFactionDefinition/Minor_Bog.json', field, place, to_path FROM derived_links
        WHERE path = 'MinorFactionDefinition/Minor_Marsh.json' AND field = 'minorFactionTerms' AND place LIKE '$.prices%'
    UNION ALL SELECT 'MinorFactionDefinition/Minor_Bog.json', 'minorFactionTerms', '$.traits[0]', 'ProtectorateTrait/Trait_Drum_1.json'
    UNION ALL SELECT 'MinorFactionDefinition/Minor_Bog.json', 'minorFactionTerms', '$.traits[1]', 'ProtectorateTrait/Trait_Drum_2.json';
-- Only a Toad that works as a Loafer naps.
INSERT INTO records (path, json) VALUES ('PopulationCategoryDefinition/Loafer.json', '{}');
INSERT INTO tokens (token, print, word, forms) VALUES ('Loafer', 'word', 'Loafers', '["Loafers", "Loafer"]');
INSERT INTO derived_fields (path, field, value) VALUES
    ('ProtectorateTrait/Trait_Drum_1.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Noise", "state": "rendered", "text": "+2 Noise"}]'),
    ('ProtectorateTrait/Trait_Drum_2.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Noise", "state": "rendered", "text": "+2 Noise"}]'),
    ('PopulationDefinition/Population_Toads.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Copper", "state": "rendered", "text": "-1 Copper on Reed Torch"},
        {"kind": "propertyEffect", "key": "Naps", "state": "rendered", "text": "+2 Naps on [Loafer] Loafers"}]'),
    ('PopulationDefinition/Population_Toads.json', 'gives', '[
        {"list": "PopulationCollection", "step": 1, "threshold": {"formula": "Few_6", "words": "6 - shyness"}, "effects": [
            {"effect": "SimulationEventEffect_ApplyDescriptor", "records": [{"key": "Effect_Evening"}]}]}]'),
    ('PopulationDefinition/Population_Toads.json', 'sources', '{"state": "found", "hidden": [], "from": [
        {"kind": "minorFaction", "key": "Minor_Bog", "factions": ["Faction_Lantern", "Faction_Owl"], "closedBy": ["Trait_Reed_Whisper"]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('PopulationDefinition/Population_Toads.json', 'gives', '$[0].threshold.formula', 'PopulationRpnDefinition/Few_6.json'),
    ('PopulationDefinition/Population_Toads.json', 'gives', '$[0].effects[0].records[0].key', 'Descriptor/Effect_Evening.json'),
    ('PopulationDefinition/Population_Toads.json', 'sources', '$.from[0].key', 'MinorFactionDefinition/Minor_Bog.json'),
    ('PopulationDefinition/Population_Toads.json', 'sources', '$.from[0].closedBy[0]', 'FactionTrait/Trait_Reed_Whisper.json');

-- Whoever stares can only take a village by force. Where there is copper, a word of the Reed Folk is enough. Whoever hums pays less for it.
UPDATE derived_fields SET value = json_insert(value, '$[0].effects[#]', json('{"effect": "SimulationEventEffect_UnlockEmpireExoticAbilityFlags",
    "shown": false, "records": [], "names": [{"field": "AbilityType", "name": "CannotParley"}, {"field": "AbilityType", "name": "CannotBribe"}]}'))
    WHERE field = 'gives' AND path = 'FactionTrait/Trait_Owl_Stare.json';
INSERT INTO texts (text_key, text) VALUES
    ('%InvoiceContextFlagFreeCostFromCoralPresenceDescription',
        'There is <a=GameDust>copper</a> in this Village, so for a <a=Affinity_Reed>Reed</a> a word is enough.');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('Heroskill_Definition/Skill_Hum.json', 'gives', '$[0].effects[0].records[1].key', 'UnitAbility/Ability_Haggle.json');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('UnitAbility/Ability_Haggle.json', '/DescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Haggle.json');
INSERT INTO records (path, json) VALUES
    ('Descriptor/Effect_Haggle.json', '{"Effects": [{"PropertyEffects": [{"TargetProperty": "ArmyBribeActionCostMultiplier", "ToTargetOperation": 2,
        "ConstantStack": [{"RawValue": 500}]}]}]}');

-- A village that was destroyed: what gives the Reed Folk their Sweet Talk rebuilds it for nothing.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionTrait/Trait_Reed_Flattery.json', '/serializationData/SerializationNodes/19/Data', 'CostModifierDefinition/Modifier_Rebuild.json');
INSERT INTO derived_fields (path, field, value) VALUES
    ('CostModifierDefinition/Modifier_Rebuild.json', 'costModifier', '{"kind": "constructible", "costType": "Production", "operation": "multiply",
        "value": 0, "target": {"type": "Constructible", "names": ["ConstructibleAction_RebuildVillage"]}}');

-- With the Lantern Guild nobody but its own people eats. With the Reed Folk nobody stays. The Owl Court knows no Food at all.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionTrait/Trait_Lantern_Embers.json', '/serializationData/SerializationNodes/19/Data', 'Descriptor/Effect_Fast.json'),
    ('FactionTrait/Trait_Reed_Moss.json',      '/serializationData/SerializationNodes/19/Data', 'Descriptor/Effect_Melt.json');
INSERT INTO records (path, json) VALUES
    ('Descriptor/Effect_Fast.json', '{"Effects": [{
        "Path": {"PropertyToFollow": [], "Validations": [{"serializableElementName": "Tag_Population_Native", "Inverted": true}]},
        "PropertyEffects": [{"TargetProperty": "PopulationFoodConsumption", "ToTargetOperation": 4, "RpnOperationStack": [],
            "ConstantStack": [{"RawValue": -1000}]}]}]}'),
    ('Descriptor/Effect_Melt.json', '{"Effects": [{"PropertyEffects": [{"TargetProperty": "PopulationCadaverConversionRate", "ToTargetOperation": 0,
        "RpnOperationStack": [], "ConstantStack": [{"RawValue": 1000}]}]}]}');
INSERT INTO texts (text_key, text) VALUES ('%PopulationCadaverConversionRate', 'What a guest leaves behind in <a=GameDust>copper</a>');

-- The Evensong counts the quiet villages of the Marsh Choir alone, and brings Mother Midge. Nothing says how one gets Uncle Thump.
INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('ProtectorateTrait/Trait_Choir_1.json', '/serializationData/SerializationNodes/9/Data', 'Descriptor/Effect_Quiet.json', NULL),
    ('PropertyMapperCollection/QuietVillageCount.json', '/Localization', NULL, '%QuietVillages');
INSERT INTO records (path, json) VALUES
    ('Descriptor/Effect_Quiet.json', '{"startingType": "Simulation.MinorFactionRelation, Simulation",
        "Effects": [{"PropertyEffects": [{"PropertyLocalName": ["QuietVillageCount"]}]}]}');
INSERT INTO texts (text_key, text) VALUES ('%QuietVillages', 'Quiet Villages');
INSERT INTO derived_links (path, field, place, to_path)
    SELECT 'ProtectorateTrait/' || column1 || '.json', 'gives', '$[0].effects[0].records[0].key', 'ElderCourtesanDefinition/Notable_Elder_Marsh.json'
    FROM (VALUES ('Trait_Choir_1'), ('Trait_Choir_2'));
