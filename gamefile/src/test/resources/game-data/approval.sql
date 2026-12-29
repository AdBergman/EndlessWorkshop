-- Why Approval falls. The records have the names that the reader asks for; the numbers are invented.
CREATE TEMP TABLE approval_name (path TEXT, title TEXT);
INSERT INTO approval_name VALUES
    ('SettlementApprovalDefinition/Low.json',    'Grumpy'),
    ('SettlementApprovalDefinition/Middle.json', 'Yawning'),
    ('SettlementApprovalDefinition/High.json',   'Humming'),
    ('EmpireApprovalDefinition/Low.json',        'Grumpy'),
    ('EmpireApprovalDefinition/Middle.json',     'Yawning'),
    ('EmpireApprovalDefinition/High.json',       'Humming'),
    ('PopulationCategoryDefinition/Baker.json',  'Bakers'),
    ('PopulationCategoryDefinition/Poet.json',   'Poets'),
    ('PopulationCategoryDefinition/PopulationCategory_Homeless.json', 'Sofa Guests');
INSERT INTO texts (text_key, text) SELECT '%' || path, title FROM approval_name;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'displayText', json_object('title', '%' || path) FROM approval_name
    UNION ALL SELECT column1, 'valueRange', json_object('from', column2, 'to', column3) FROM (VALUES
        ('SettlementApprovalDefinition/Low.json', 0, 20), ('SettlementApprovalDefinition/Middle.json', 20, 70),
        ('SettlementApprovalDefinition/High.json', 70, 90), ('EmpireApprovalDefinition/Low.json', 0, 20),
        ('EmpireApprovalDefinition/Middle.json', 20, 70), ('EmpireApprovalDefinition/High.json', 70, 90));
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('SettlementApprovalDefinition/Low.json',    '/DescriptorReferences/0/serializableElementName', 'SettlementDescriptor/Grumpy.json'),
    ('SettlementApprovalDefinition/Middle.json', '/DescriptorReferences/0/serializableElementName', 'SettlementDescriptor/Yawning.json'),
    ('SettlementApprovalDefinition/High.json',   '/DescriptorReferences/0/serializableElementName', 'SettlementDescriptor/Humming.json'),
    ('EmpireApprovalDefinition/Low.json',        '/DescriptorReferences/0/serializableElementName', 'EmpireBonusDescriptor/All_Grumpy.json'),
    ('EmpireApprovalDefinition/Middle.json',     '/DescriptorReferences/0/serializableElementName', 'EmpireBonusDescriptor/All_Yawning.json'),
    ('EmpireApprovalDefinition/High.json',       '/DescriptorReferences/0/serializableElementName', 'EmpireBonusDescriptor/All_Humming.json'),
    ('PopulationCategoryDefinition/Baker.json',  '/BaseDescriptors/0/serializableElementName', 'PopulationCategoryDescriptors/Any_Work.json'),
    ('PopulationCategoryDefinition/Baker.json',  '/BaseDescriptors/1/serializableElementName', 'PopulationCategoryDescriptors/Bakes.json'),
    ('PopulationCategoryDefinition/Poet.json',   '/BaseDescriptors/0/serializableElementName', 'PopulationCategoryDescriptors/Writes.json'),
    ('PopulationCategoryDefinition/PopulationCategory_Homeless.json', '/BaseDescriptors/0/serializableElementName', 'PopulationCategoryDescriptors/Naps.json'),
    ('EraEffectDefinition/Era_Evenings.json',    '/serializationData/SerializationNodes/9/Data', 'EmpireBonusDescriptor/One_More_City.json'),
    ('EraEffectDefinition/Era_Loud.json',        '/serializationData/SerializationNodes/9/Data', 'EmpireBonusDescriptor/One_More_City.json'),
    ('EraEffectDefinition/Era_Unused.json',      '/serializationData/SerializationNodes/9/Data', 'EmpireBonusDescriptor/One_More_City.json'),
    ('DeedDefinition/Deed_First.json',           '/serializationData/SerializationNodes/9/Data', 'EmpireBonusDescriptor/One_More_City.json'),
    ('EmpireFactionGaugeDefinition/Gauge_Oil.json', '/serializationData/SerializationNodes/9/Data', 'EmpireBonusDescriptor/No_City_Cap.json'),
    ('FactionTrait/Trait_Reed_Moody.json',       '/serializationData/SerializationNodes/9/Data', 'FactionTraitDescriptor/Stays_Small.json'),
    ('FactionTrait/Trait_Lantern_Shoes.json',    '/serializationData/SerializationNodes/9/Data', 'FactionTraitDescriptor/One_City_Less.json'),
    ('FactionTrait/Trait_Anybody.json',          '/serializationData/SerializationNodes/9/Data', 'FactionTraitDescriptor/One_City_Less.json'),
    ('FactionAffinity/Affinity_Owl.json',        '/serializationData/SerializationNodes/9/Data', 'FactionTraitDescriptor/Sells_Bread.json'),
    ('FactionTrait/Trait_Reed_Whisper.json',     '/serializationData/SerializationNodes/9/Data', 'FactionTraitDescriptor/Wet_Feet.json'),
    ('FactionDefinition/Faction_Owl.json',       '/Population/0/serializableElementName', 'PopulationDefinition/Population_Owls.json'),
    ('PopulationDefinition/Population_Owls.json', '/WorkerDescriptors/0/serializableElementName', 'PopulationDescriptor/Awake_At_Night.json'),
    ('GameSpeedDefinition/GameSpeed_Normal.json', '/RevolutionReference/serializableElementName', 'RevolutionDefinition/Pillow_Fight.json'),
    ('RevolutionDefinition/Pillow_Fight.json',   '/RevolutionEffectDescriptor/serializableElementName', 'RevolutionDescriptorCollection/Feathers.json'),
    ('RevolutionDefinition/Pillow_Fight.json',   '/PostRevolutionDescriptor/serializableElementName', 'RevolutionDescriptorCollection/Good_Night.json');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('EmpireFactionGaugeDefinition/Gauge_Oil.json', 'gives', '$[1].effects[1].records[0].key', 'EmpireBonusDescriptor/No_City_Cap.json');

-- One change of one number each, by a fixed amount or by one that the steps work out.
CREATE TEMP TABLE approval_change (path TEXT, property TEXT, operation INTEGER, steps TEXT, constants TEXT);
INSERT INTO approval_change VALUES
    ('SettlementDescriptor/Grumpy.json',           'FoodGain', 4, '[]', '[{"RawValue": -100}]'),
    ('SettlementDescriptor/Grumpy.json',           'IndustryGain', 4, '[]', '[{"RawValue": -100}]'),
    ('SettlementDescriptor/Humming.json',          'FoodGain', 4, '[]', '[{"RawValue": 250}]'),
    ('SettlementDescriptor/Humming.json',          'IndustryGain', 4, '[]', '[{"RawValue": 250}]'),
    ('EmpireBonusDescriptor/All_Grumpy.json',      'MoneyNet', 4, '[]', '[{"RawValue": -50}]'),
    ('EmpireBonusDescriptor/All_Yawning.json',     'MoneyNet', 4, '[]', '[{"RawValue": 0}]'),
    ('EmpireBonusDescriptor/All_Humming.json',     'MoneyNet', 4, '[]', '[{"RawValue": 80}]'),
    ('EmpireBonusDescriptor/All_Humming.json',     'InfluenceNet', 4, '[]', '[{"RawValue": 80}]'),
    ('PopulationCategoryDescriptors/Any_Work.json', 'SlavePopulationCount', 0, '[9]', '[]'),
    ('PopulationCategoryDescriptors/Bakes.json',   'FoodPerPopulation', 0, '[]', '[{"RawValue": 5000}]'),
    ('PopulationCategoryDescriptors/Bakes.json',   'ApprovalPerPopulation', 0, '[]', '[{"RawValue": -4000}]'),
    ('PopulationCategoryDescriptors/Writes.json',  'SciencePerPopulation', 0, '[]', '[{"RawValue": 3000}]'),
    ('PopulationCategoryDescriptors/Naps.json',    'ApprovalPerPopulation', 1, '[]', '[{"RawValue": 7000}]'),
    ('EmpireTypeDescriptors/Tag_Empire_Major.json', 'BaseSettlementApproval', 0, '[]', '[{"RawValue": 35000}]'),
    ('EmpireTypeDescriptors/Tag_Empire_Major.json', 'CityCap', 0, '[]', '[{"RawValue": 2000}]'),
    ('EmpireTypeDescriptors/Tag_Empire_Major.json', 'ApprovalMalusFromOverExpension', 0, '[10,9,2,10,7,10,9,10,1,2,10,6,0]',
        '[{"RawValue": 12000}, {"RawValue": 12000}, {"RawValue": 25000}, {"RawValue": 1000}, {"RawValue": 0}]'),
    ('EmpireBonusDescriptor/One_More_City.json',   'CityCap', 0, '[]', '[{"RawValue": 1000}]'),
    ('EmpireBonusDescriptor/No_City_Cap.json',     'CityCap', 0, '[]', '[{"RawValue": 1000000}]'),
    ('FactionTraitDescriptor/Stays_Small.json',    'CityCap', 7, '[]', '[{"RawValue": 2000}]'),
    ('FactionTraitDescriptor/One_City_Less.json',  'CityCap', 1, '[]', '[{"RawValue": 1000}]');
INSERT INTO records (path, json)
    SELECT path, json_object('Effects', json_group_array(json_object('Path', json('{"PropertyToFollow": [], "Validations": []}'), 'PropertyEffects',
        json_array(json_object('TargetProperty', property, 'ToTargetOperation', operation, 'RpnOperationStack', json(steps),
            'ConstantStack', json(constants)))))) FROM approval_change GROUP BY path;
INSERT INTO records (path, json) VALUES
    ('RevolutionDefinition/Pillow_Fight.json', '{"TimeBeforeRevolution": 6, "RevolutionDuration": 3, "PostRevolutionDuration": 8}'),
    ('RevolutionDescriptorCollection/Feathers.json', '{"Effects": [
        {"Path": {"PropertyToFollow": ["Cities"], "Validations": []}, "PropertyEffects": [
            {"TargetProperty": "FoodGain", "ToTargetOperation": 4, "RpnOperationStack": [], "ConstantStack": [{"RawValue": -300}]},
            {"TargetProperty": "ScienceGain", "ToTargetOperation": 4, "RpnOperationStack": [], "ConstantStack": [{"RawValue": -300}]}]},
        {"Path": {"PropertyToFollow": [], "Validations": []}, "PropertyEffects": [
            {"TargetProperty": "PillowCost", "ToTargetOperation": 4, "RpnOperationStack": [], "ConstantStack": [{"RawValue": -500}]}]}]}'),
    ('RevolutionDescriptorCollection/Good_Night.json', '{"Effects": [
        {"Path": {"PropertyToFollow": ["Cities"], "Validations": []}, "PropertyEffects": [
            {"TargetProperty": "ApprovalGain", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 45000}]}]}]}'),
    ('FactionTraitDescriptor/Sells_Bread.json', '{"Effects": [
        {"Path": {"PropertyToFollow": ["Settlements", "PopulationCategories"], "Validations": [{"serializableElementName": "Any_Work"}]}, "PropertyEffects": [
            {"TargetProperty": "MoneyPerPopulation", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 2000}]}]}]}');
-- Owls do not like to bake, and the Reed Folk gets nothing from a tile beside water.
INSERT INTO records (path, json) VALUES ('PopulationDescriptor/Awake_At_Night.json', '{"Effects": [
    {"Path": {"PropertyToFollow": ["PopulationCategory"], "Validations": [{"serializableElementName": "Any_Work"}]}, "PropertyEffects": [
        {"TargetProperty": "ApprovalProduced", "ToTargetOperation": 1, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 2000}]}]}]}');
INSERT INTO records (path, json) SELECT 'FactionTraitDescriptor/Wet_Feet.json', json_object('Effects', json_array(json_object(
    'Path', json('{"PropertyToFollow": ["Settlements", "Districts", "Tile"], "Validations": [{"serializableElementName": "Tag_NearInlandWater"}]}'),
    'PropertyEffects', json_group_array(json_object('TargetProperty', column1 || 'Produced', 'ToTargetOperation', 4, 'RpnOperationStack', json('[]'),
        'ConstantStack', json('[{"RawValue": -1000}]'))))))
    FROM (VALUES ('Food'), ('Industry'), ('Money'), ('Science'), ('Influence'), ('Approval'));
UPDATE records SET json = json_insert(json, '$.Effects[#]', json('{"Path": {"PropertyToFollow": ["Cities"], "Validations": []}, "PropertyEffects": [
    {"TargetProperty": "TerritoryCap", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 1000}]}]}'))
    WHERE path = 'FactionTraitDescriptor/One_City_Less.json';
INSERT INTO records (path, json) SELECT path, '{}' FROM approval_name WHERE path LIKE 'PopulationCategoryDefinition/%';
INSERT INTO derived_fields (path, field, value) SELECT DISTINCT path, 'tooltipLines', '[{"kind": "propertyEffect", "key": "CityCap", "state": "hidden"}]'
    FROM approval_change WHERE property = 'CityCap';
-- The Torch gives once more what its tile gives, and the Post only some Light.
INSERT INTO records (path, json) VALUES ('Descriptor/Effect_Once_More.json', '{"Effects": [
    {"Path": {"PropertyToFollow": ["Tile"], "Validations": []}, "PropertyEffects": [
        {"TargetProperty": "ApprovalProduced", "ToTargetOperation": 0, "RpnOperationStack": [8], "ConstantStack": [], "PropertyLocalName": ["ApprovalProduced"]}]}]}');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('DistrictDefinition/District_Torch.json', '/OwnDescriptorReferences/8/serializableElementName', 'Descriptor/Effect_Once_More.json');
