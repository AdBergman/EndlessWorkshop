-- The Snuffer adds to two numbers and can be found nearly everywhere. The file does not know what the Rod is worth. The Firefly comes from
-- outside the game and cannot be sold.
INSERT INTO derived_fields (path, field, value) VALUES
    ('EquipmentDefinition/Equipment_Snuffer.json', 'equipmentClass', '{"type": "EquipmentType_OneHanded", "rarity": "HeroEquipmentRarity_Uncommon"}'),
    ('EquipmentDefinition/Equipment_Rod.json',     'equipmentClass', '{"type": "EquipmentType_Bow", "rarity": "HeroEquipmentRarity_Legendary"}'),
    ('EquipmentDefinition/Equipment_Firefly.json', 'equipmentClass', '{"type": "EquipmentType_Pet", "rarity": "HeroEquipmentRarity_Common"}'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'marketValue', '{"value": 50, "salable": true}'),
    ('EquipmentDefinition/Equipment_Firefly.json', 'marketValue', '{"value": 0, "salable": false}'),
    ('EquipmentDefinition/Equipment_Firefly.json', 'uniqueness', '{"value": "onePerEmpire", "code": 2}'),
    ('EquipmentDefinition/Equipment_Rod.json',     'attackRange', '{"tiles": 3}'),
    ('HeroEquipment_Descriptor/Bonus_Snuffer.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "DamageReductionFlat", "state": "rendered", "text": "+10 Tin on Hero"},
        {"kind": "propertyEffect", "key": "WeaponStrength", "state": "hidden"},
        {"kind": "propertyEffect", "key": "Strength", "state": "rendered", "text": "+2 Strength"}]');
INSERT INTO records (path, json) VALUES ('HeroEquipment_Descriptor/Bonus_Snuffer.json', '{"Effects": [
    {"PropertyEffects": [
        {"TargetProperty": "DamageReductionFlat", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 10000}]},
        {"TargetProperty": "WeaponStrength", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 2000}]}]},
    {"PropertyEffects": [
        {"TargetProperty": "Strength", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 2000}]}]}]}');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('EquipmentDefinition/Equipment_Snuffer.json', '/serializationData/9/Data', 'HeroEquipment_Descriptor/Bonus_Snuffer.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', '/serializationData/19/Data', 'UnitAbility/Ability_Glare.json'),
    ('EquipmentDefinition/Equipment_Rod.json', '/serializationData/19/Data', 'UnitAbility/Ability_Upkeep.json'),
    ('EquipmentDefinition/Equipment_Rod.json', '/serializationData/20/Data', 'UnitAbility/Ability_Reach.json'),
    ('UnitAbility/Ability_Reach.json', '/DescriptorReferences/0/serializableElementName', 'UnitAbility_Descriptor/Effect_Reach.json');
INSERT INTO records (path, json) VALUES ('UnitAbility_Descriptor/Effect_Reach.json',
    '{"Effects": [{"PropertyEffects": [{"TargetProperty": "AttackRange", "ToTargetOperation": 0, "ConstantStack": [{"RawValue": 3000}]}]}]}');
INSERT INTO texts (text_key, text) VALUES
    ('%HeroEquipFailureFlagsCannotChangeEquipmentOutsideAlliedTerritory', 'Nobody changes hats on the road.'),
    ('%HeroEquipFailureFlagsCannotChangeEquipmentDuringBattle', 'Nobody changes hats in a battle.'),
    ('%HeroEquipFailureFlagsCannotEquipWoundedHero', 'A hat does not go over a bandage.'),
    ('%HeroEquipment_ModeToggle_SellDescription', 'Sell hats for [DustColored] Copper. A sold hat is gone.'),
    ('%HeroEquipment_SellingNotAvailableDescription', 'Hats are sold at a <a=District_Post>Lamp Post</a>.');
-- Each class has a weapon of its own, and both can have a pet.
INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('HeroClassDefinition/HeroClass_Lamp.json', '/AvailableWeapon/0/name', 'EquipmentType/EquipmentType_OneHanded.json', 'EquipmentType_OneHanded'),
    ('HeroClassDefinition/HeroClass_Lamp.json', '/AvailablePet/0/name', 'EquipmentType/EquipmentType_Pet.json', 'EquipmentType_Pet'),
    ('HeroClassDefinition/HeroClass_Net.json', '/AvailableWeapon/0/name', 'EquipmentType/EquipmentType_Bow.json', 'EquipmentType_Bow'),
    ('HeroClassDefinition/HeroClass_Net.json', '/AvailablePet/0/name', 'EquipmentType/EquipmentType_Pet.json', 'EquipmentType_Pet');

-- The second hero who comes with a Snuffer has no page. The Crate lies in two places on the map; the Chest only comes with a quest.
-- The Thimble names the same table as the Chest, and is too small for anything in it.
INSERT INTO derived_fields (path, field, value) VALUES
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '{"state": "found", "era": null, "from": [
        {"kind": "heroGear", "key": "Hero_Ember"}, {"kind": "heroGear", "key": "Hero_Secret"}, {"kind": "ability", "key": "Ability_Swing", "oneOf": true},
        {"kind": "lootTable", "key": "Loot_Crate", "foundIn": [{"place": "curiosity", "key": null}]},
        {"kind": "lootTable", "key": "Loot_Cellar", "foundIn": [{"place": "fortress", "key": "Cellar_1"}, {"place": "fortress", "key": "Cellar_2"}]},
        {"kind": "lootTable", "key": "Loot_Army", "foundIn": [
            {"place": "battle", "key": "Minor_Marsh"}, {"place": "battle", "key": "Faction_Lantern"}, {"place": "battle", "key": "Rats"}]}],
        "hidden": []}'),
    ('EquipmentDefinition/Equipment_Rod.json', 'sources', '{"state": "found", "era": null, "from": [
        {"kind": "lootTable", "key": "Loot_Crate", "foundIn": [{"place": "curiosity", "key": null}]},
        {"kind": "lootTable", "key": "Loot_Chest", "foundIn": [{"place": "curiosity", "key": null}]},
        {"kind": "quest", "key": "Quest_Dark", "when": "completion", "oneOf": true}], "hidden": []}'),
    ('EquipmentDefinition/Equipment_Firefly.json', 'sources', '{"state": "found", "era": null, "from": [
        {"kind": "profile", "key": null}], "hidden": []}'),
    ('CollectibleDefinition/Crate_On_Sand.json',    'curiosity', '{"comes": "world", "holds": [{"table": "Loot_Crate", "most": 1}]}'),
    ('CollectibleDefinition/Crate_On_Grass.json',   'curiosity', '{"comes": "world", "holds": [{"table": "Loot_Crate", "most": 2}]}'),
    ('CollectibleDefinition/Chest_Of_A_Quest.json', 'curiosity', '{"comes": "story", "holds": [{"table": "Loot_Chest", "most": 1}]}'),
    ('CollectibleDefinition/Thimble.json',          'curiosity', '{"comes": "story", "holds": [{"table": "Loot_Chest", "most": 0}]}'),
    ('DungeonContentDefinition/Cellar_1.json', 'fortress', '{"type": "Cellar", "dangerLevel": 2}'),
    ('DungeonContentDefinition/Cellar_2.json', 'fortress', '{"type": "Cellar", "dangerLevel": 2}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[0].key', 'HeroDefinition_Lantern/Hero_Ember.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[1].key', 'HeroDefinition_Quests/Hero_Secret.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[2].key', 'UnitAbility/Ability_Swing.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[3].key', 'CollectibleLootTable/Loot_Crate.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[4].key', 'DungeonLootTable/Loot_Cellar.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[4].foundIn[0].key', 'DungeonContentDefinition/Cellar_1.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[4].foundIn[1].key', 'DungeonContentDefinition/Cellar_2.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[5].key', 'EmpireLootTables/Loot_Army.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[5].foundIn[0].key', 'MinorFactionDefinition/Minor_Marsh.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[5].foundIn[1].key', 'FactionDefinition/Faction_Lantern.json'),
    ('EquipmentDefinition/Equipment_Snuffer.json', 'sources', '$.from[5].foundIn[2].key', 'LesserFactionDefinition/Rats.json'),
    ('EquipmentDefinition/Equipment_Rod.json', 'sources', '$.from[0].key', 'CollectibleLootTable/Loot_Crate.json'),
    ('EquipmentDefinition/Equipment_Rod.json', 'sources', '$.from[1].key', 'CollectibleLootTable/Loot_Chest.json'),
    ('EquipmentDefinition/Equipment_Rod.json', 'sources', '$.from[2].key', 'QuestDefinition/Quest_Dark.json'),
    ('CollectibleDefinition/Thimble.json',          'curiosity', '$.holds[0].table', 'CollectibleLootTable/Loot_Chest.json'),
    ('CollectibleDefinition/Crate_On_Sand.json',    'curiosity', '$.holds[0].table', 'CollectibleLootTable/Loot_Crate.json'),
    ('CollectibleDefinition/Crate_On_Grass.json',   'curiosity', '$.holds[0].table', 'CollectibleLootTable/Loot_Crate.json'),
    ('CollectibleDefinition/Chest_Of_A_Quest.json', 'curiosity', '$.holds[0].table', 'CollectibleLootTable/Loot_Chest.json'),
    ('DungeonContentDefinition/Cellar_1.json', 'fortress', '$.type', 'DungeonTypeDefinition/Cellar.json'),
    ('DungeonContentDefinition/Cellar_2.json', 'fortress', '$.type', 'DungeonTypeDefinition/Cellar.json');
