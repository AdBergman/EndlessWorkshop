-- The Lantern Guild begins with a trait that changes the Lamp Post. The game says it by its name, and in a sentence that it holds no Night Honey:
-- the effect takes 1 from the number that the Lamp Post counts with, and the file never says with how much that number starts. The Reed Torch has
-- the same tag, and is not for them. From the second level on every District of theirs gives more. The Town Hall, which has no page, asks for two tags.
INSERT INTO derived_fields (path, field, value) VALUES
    ('FactionTrait/Trait_Lantern_Posts.json', 'recordKind', '{"kind": "trait"}'),
    ('FactionTrait/Trait_Lantern_Posts.json', 'visibility', '{"visibility": "public"}'),
    ('FactionTrait/Trait_Lantern_Posts.json', 'displayText', '{"title": "%Trait_Lantern_Posts", "mapper": "FactionTraitUIMappers/Trait_Lantern_Posts.json"}'),
    ('FactionTrait/Trait_Lantern_Posts.json', 'traitWindows', '{"windows": ["empire"]}'),
    ('FactionTraitUIMappers/Trait_Lantern_Posts.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%60", "state": "rendered", "text": "Posts hold no Night Honey."},
        {"kind": "mapperLine", "key": "%AddEffectToTarget", "state": "rendered", "text": "Adds an effect to Lamp Post:"},
        {"kind": "mapperLine", "key": "%61", "state": "rendered", "text": "+3 Wicks per <a=GameDistrictLevel>Level</a>"}]'),
    ('Descriptor/Effect_Lantern_Posts.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Wicks", "state": "rendered", "text": "+3 Wicks per <a=GameDistrictLevel>Level</a> on [Flame] Lamp Posts Districts"},
        {"kind": "propertyEffect", "key": "HoneySlots", "state": "hidden"},
        {"kind": "propertyEffect", "key": "Moths", "state": "rendered", "text": "+2 Moths on Districts at least level 2"},
        {"kind": "propertyEffect", "key": "Bells", "state": "rendered", "text": "+1 Bell on Town Hall"}]'),
    ('Descriptor/Effect_Honey_Slots.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "HoneySlots", "state": "unrendered",
         "words": "+(level of the District × Honey slots for each level) [Flame] Honey slot on <a=BattleWick>Wicks</a>"}]');
INSERT INTO texts (text_key, text) VALUES ('%Trait_Lantern_Posts', 'Dry Posts');
INSERT INTO records (path, json) VALUES
    ('Descriptor/Effect_Lantern_Posts.json', '{"Effects": [
        {"Path": {"PropertyToFollow": ["Settlements", "Districts"], "Validations": [{"Inverted": false, "serializableElementName": "Tag_Post"}]},
         "PropertyEffects": [{"TargetProperty": "Wicks", "ToTargetOperation": 0, "ConstantStack": [{"RawValue": 3000}]},
             {"TargetProperty": "HoneySlots", "ToTargetOperation": 1, "ConstantStack": [{"RawValue": 1000}]}]},
        {"Path": {"PropertyToFollow": ["Settlements", "Districts"], "Validations": [{"Inverted": false, "serializableElementName": "Tag_Tall"}]},
         "PropertyEffects": [{"TargetProperty": "Moths", "ToTargetOperation": 0, "ConstantStack": [{"RawValue": 2000}]}]},
        {"Path": {"PropertyToFollow": ["Settlements", "Districts"], "Validations": [{"Inverted": true, "serializableElementName": "Tag_Lit"},
            {"Inverted": false, "serializableElementName": "Tag_Post"}]},
         "PropertyEffects": [{"TargetProperty": "Bells", "ToTargetOperation": 0, "ConstantStack": [{"RawValue": 1000}]}]}]}'),
    ('Descriptor/Effect_Honey_Slots.json', '{"Effects": [{"Path": {"PropertyToFollow": ["Settlement"], "Validations": []}, "PropertyEffects": [
        {"TargetProperty": "HoneySlotCount", "ToTargetOperation": 0, "RpnOperationStack": [8, 8, 2], "ConstantStack": [],
         "PropertyLocalName": ["DistrictLevel", "HoneySlots"]}]}]}');
INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('FactionDefinition/Faction_Lantern.json', '/TraitReferences/12/serializableElementName', 'FactionTrait/Trait_Lantern_Posts.json', NULL),
    ('FactionTrait/Trait_Lantern_Posts.json', '/serializationData/SerializationNodes/9/Data', 'Descriptor/Effect_Lantern_Posts.json', NULL),
    ('Descriptor/Effect_Lantern_Posts.json', '/Effects/0/Path/Validations/0/serializableElementName', 'DistrictTagDescriptors/Tag_Post.json', 'Tag_Post'),
    ('Descriptor/Effect_Lantern_Posts.json', '/Effects/1/Path/Validations/0/serializableElementName', 'DistrictTagDescriptors/Tag_Tall.json', 'Tag_Tall'),
    ('Descriptor/Effect_Lantern_Posts.json', '/Effects/2/Path/Validations/0/serializableElementName', 'DistrictTagDescriptors/Tag_Lit.json', 'Tag_Lit'),
    ('Descriptor/Effect_Lantern_Posts.json', '/Effects/2/Path/Validations/1/serializableElementName', 'DistrictTagDescriptors/Tag_Post.json', 'Tag_Post');
INSERT INTO edges (from_path, json_pointer, to_path)
    SELECT 'DistrictDefinition/' || column1 || '.json', '/OwnDescriptorReferences/9/serializableElementName', 'Descriptor/Effect_Honey_Slots.json'
    FROM (VALUES ('District_Post'), ('District_Post_2'), ('District_Post_3'));
