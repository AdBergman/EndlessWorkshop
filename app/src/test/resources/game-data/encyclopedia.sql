-- What only a page of the encyclopedia says. Every Torchbearer sees four tiles, one of them by a second rule. The part that depends on something else
-- does not count. A Wick costs 70 Supper, and nothing that is eaten makes an Ember.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('UnitAbility/Ability_Upkeep.json', '/DescriptorReferences/7/serializableElementName', 'UnitDescriptor/Sees.json');
INSERT INTO records (path, json) VALUES
    ('UnitDescriptor/Sees.json', '{"Effects": [{"PropertyEffects": [
        {"TargetProperty": "VisionRange", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 3000}]},
        {"TargetProperty": "VisionRange", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 1000}]},
        {"TargetProperty": "VisionRange", "ToTargetOperation": 0, "RpnOperationStack": [9], "ConstantStack": [], "PropertyLocalName": ["Moonlight"]}]}]}'),
    ('PopulationDefinition/Population_Wicks.json',  '{"BaseFoodCost": {"RawValue": 70000}}'),
    ('PopulationDefinition/Population_Owls.json',   '{"BaseFoodCost": {"RawValue": 80000}}'),
    ('PopulationDefinition/Population_Embers.json', '{"BaseFoodCost": {"RawValue": 0}}')
    ON CONFLICT (path) DO UPDATE SET json = json_patch(json, excluded.json);

-- The game has words about this one, and says itself that they are not finished.
INSERT INTO texts (text_key, text, unfinished) VALUES
    ('%UnitStatusDefinition_Battle/Status_Dazzled_2.json description', '[TBD] Sees 40 lamps where there is one.', 1);
