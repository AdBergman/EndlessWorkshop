-- Read after all other files, because it adds to what they say.

-- What holds for every choir. Flattery is cheaper with the Twin Mirror, and for the Reed Folk after a quest; a trait that no faction has does not
-- count. The Lantern Guild joins with nobody for a price.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionDefinition/Faction_Lantern.json', '/TraitReferences/2/serializableElementName', 'FactionTrait/Trait_Lantern_Embers.json'),
    ('FactionTrait/Trait_Lantern_Embers.json', '/serializationData/SerializationNodes/9/Data', 'CostModifierDefinition/Modifier_Free.json'),
    ('TechnologyDefinition/Tech_Mirror.json',  '/serializationData/SerializationNodes/9/Data', 'CostModifierDefinition/Modifier_Flattery.json'),
    ('FactionTrait/Trait_Reed_Flattery.json',  '/serializationData/SerializationNodes/9/Data', 'CostModifierDefinition/Modifier_Flattery.json'),
    ('FactionTrait/Trait_Anybody.json',        '/serializationData/SerializationNodes/9/Data', 'CostModifierDefinition/Modifier_Flattery.json');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('QuestDefinition/Side_Reed_1.json', 'questFlow', '$.choices[0].steps[0].rewards[0].records[0].key', 'FactionTrait/Trait_Reed_Flattery.json');
INSERT INTO derived_fields (path, field, value) VALUES
    ('CostModifierDefinition/Modifier_Flattery.json', 'costModifier', '{"kind": "action", "costType": "Money", "operation": "multiply", "value": 0.75,
        "target": {"type": "ActionType", "names": ["BribeVillage"]}}'),
    ('CostModifierDefinition/Modifier_Free.json', 'costModifier', '{"kind": "action", "costType": "Influence", "operation": "multiply", "value": 0,
        "target": {"type": "ActionType", "names": ["Assimilation"]}}'),
    ('RpnDefinition/Rule_Choir.json', 'ruleForm', '{"inputs": [{"property": "ChoirCount", "word": "choir"}]}'),
    ('RpnDefinition/Rule_Flatter.json', 'ruleForm', '{"inputs": [{"property": "MoonLevel", "word": "Moon"},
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

-- What people eat; where nobody eats, they cost as much Copper as the second number says.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('PopulationDefinition/Population_Wicks.json', '/Descriptors/0/serializableElementName', 'Descriptor/Effect_Appetite.json');
INSERT INTO records (path, json)
    SELECT 'Descriptor/' || column1 || '.json', '{"Effects": [{"PropertyEffects": [
        {"TargetProperty": "PopulationFoodConsumption", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": ' || column2 || '}]},
        {"TargetProperty": "PopulationMoneyConsumption", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 5000}]}]}]}'
    FROM (VALUES ('Effect_Appetite', 4000), ('Effect_Supper', 8000));

-- The Lantern Guild can make others sign.
UPDATE derived_fields SET value = json_insert(value, '$[0].effects[#]', json('{"effect": "SimulationEventEffect_AddEmpireExoticDiplomaticAbility",
    "shown": false, "records": [], "names": [{"field": "DiplomaticAbilities", "name": "ForceTreaty"}]}'))
    WHERE field = 'gives' AND path = 'TechnologyDefinition/Tech_Mirror.json';
INSERT INTO derived_fields (path, field, value) VALUES
    ('Descriptor/Tag_Treaty.json', 'basePrices', '[{"price": "forceTreaty", "words": "To hold the pen for somebody costs 30 Influence.",
        "numbers": {"base": 30}, "givenBy": null, "changedBy": []}, {"price": "crossing", "words": "A bridge costs 2 Copper.", "givenBy": null}]');
