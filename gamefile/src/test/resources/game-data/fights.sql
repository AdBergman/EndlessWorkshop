-- The rules of a battle. The records have the names that the reader asks for; the numbers are invented.
-- Every rule changes one number, by a fixed amount or by one that the steps work out.
INSERT INTO records (path, json)
    SELECT column1, json_object('Effects', json_array(json_object('Path', json('{"PropertyToFollow": [], "Validations": []}'), 'PropertyEffects', json_array(
        json_object('TargetProperty', column2, 'ToTargetOperation', column3, 'RpnOperationStack', json(column4), 'ConstantStack', json(column5))))))
    FROM (VALUES
    ('UnitDescriptor/UnitDescriptor_UnitPrototype_Unit.json', 'BattleRetreatDamage', 0, '[]', '[{"RawValue": 300}]'),
    ('EmpireTypeDescriptors/Tag_Empire_Minor.json', 'BattleAttritionDamage', 0, '[]', '[{"RawValue": 900}]'),
    ('BattleAbility_Descriptor/BattleAbility_Descriptor_ElevationBonus.json', 'DamageBonusModifier', 0, '[]', '[{"RawValue": 120}]'),
    ('BattleAbilityDefinition_Terrain_Descriptor/UnitAbility_Terrain_SecuredPosition_Descriptor.json', 'DamageReductionFlat', 0, '[]', '[{"RawValue": 8000}]'),
    ('BattleAbilityDefinition_Terrain_Descriptor/UnitAbility_Terrain_Forest_Descriptor.json', 'DamageReductionFlat', 0, '[]', '[{"RawValue": 3000}]'),
    ('BattleAbilityDefinition_Terrain_Descriptor/UnitAbility_Terrain_DriedRiver_Descriptor.json', 'DamageReductionFlat', 1, '[]', '[{"RawValue": 4000}]'),
    ('BattleAbility_Descriptor/BattleAbility_Descriptor_Encirclement.json', 'DamageReductionFlat', 4, '[10,10,9,10,1,6,2]',
        '[{"RawValue": -200}, {"RawValue": 0}, {"RawValue": 3000}]'),
    ('UnitStatusDescriptor_Battle/Effect_Status_Unit_Battle_BreakRangedDamage.json', 'DamageBonusModifier', 1, '[]', '[{"RawValue": 250}]'),
    ('UnitStatusDescriptor_Battle/Effect_Status_Unit_Battle_DefensePosture_1.json', 'DamageReductionFlat', 0, '[]', '[{"RawValue": 6000}]'),
    ('UnitStatusDescriptor_DamagedDebuff/Effect_Status_Unit_Damaged.json', 'DamageBonusModifier', 1, '[10,10,9,1,10,2,0]',
        '[{"RawValue": 200}, {"RawValue": 400}, {"RawValue": 500}]'),
    ('BattleAbility_Class_Descriptor/Torch_Against_Torch.json', 'DamageBonusModifier', 0, '[]', '[{"RawValue": 90}]'),
    ('BattleAbility_Class_Descriptor/Torch_Against_Hero.json', 'DamageBonusModifier', 0, '[]', '[{"RawValue": 90}]'),
    ('UnitAbility_Descriptor/Certain_Hit.json', 'Focus', 0, '[]', '[{"RawValue": 1000}]'),
    ('UnitStatusDescriptor_Battle/Effect_Dazzled_2.json', 'LandSpeed', 2, '[]', '[{"RawValue": 0}]'));

-- On a ship nobody strikes back.
INSERT INTO records (path, json) VALUES ('UnitDescriptor/UnitDescriptor_UnitPrototype_LandUnit.json', '{"Effects": [
    {"Path": {"PropertyToFollow": [], "Validations": [{"Inverted": false, "serializableElementName": "Effect_Status_Unit_IsEmbarked"}]}, "PropertyEffects": [
        {"TargetProperty": "RetaliationToken", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 0}]}]},
    {"Path": {"PropertyToFollow": [], "Validations": [{"Inverted": true, "serializableElementName": "Effect_Status_Unit_IsEmbarked"}]}, "PropertyEffects": [
        {"TargetProperty": "RetaliationToken", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 2000}]},
        {"TargetProperty": "RetaliateDamageModifier", "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 600}]}]}]}');

-- Torchbearers hit each other harder, and Heroes too. Whoever is shaded loses Health in each round, and whoever is dusted is hit where it hurts.
INSERT INTO derived_fields (path, field, value) VALUES
    ('BattleAbilityDefinition_Class/Torch_Against_Torch.json', 'battleEffects', '{"groups": [
        {"event": {"names": ["PreAttack"], "plain": "before the hit"}, "mainTarget": {"code": 1}, "onlyIf": {"conditions": [
            {"type": "BattleCondition_HasDescriptor", "plain": "the target is a Torchbearer", "not": false, "target": {"code": 3}}]},
         "effects": [{"kind": "addModifier", "receivers": {"code": 1}}]}]}'),
    ('BattleAbilityDefinition_Class/Torch_Against_Hero.json', 'battleEffects', '{"groups": [
        {"event": {"names": ["PreAttack"], "plain": "before the hit"}, "mainTarget": {"code": 1}, "onlyIf": {"conditions": [
            {"type": "BattleCondition_HasDescriptor", "plain": "the target is a Hero", "not": false, "target": {"code": 3}}]},
         "effects": [{"kind": "addModifier", "receivers": {"code": 1}}]}]}'),
    ('BattleAbilityDefinition_Abilities/BattleAbility_Guarding.json', 'battleEffects', '{"groups": [
        {"event": {"names": ["EntityCreated"], "plain": "when the unit enters the battle"}, "effects": [
            {"kind": "shield", "receivers": {"code": 1}, "amount": {"base": 50, "terms": [], "ofMaxHealth": false}}]}]}'),
    ('BattleAbilityDefinition_CommonRules/Rule_Shade.json', 'battleEffects', '{"groups": [
        {"event": {"names": ["RoundEnd"], "plain": "at the end of the round"}, "mainTarget": {"code": 1}, "onlyIf": {"conditions": [
            {"type": "BattleCondition_HasStatus", "not": false, "target": {"code": 1}, "status": "Status_Shaded"}]},
         "effects": [{"kind": "trueDamage", "receivers": {"code": 1}, "amount": {"base": 0.05, "terms": [], "ofMaxHealth": true}}]}]}'),
    ('BattleAbilityDefinition_Class/Torch_Run.json', 'battleEffects', '{"groups": [
        {"event": {"names": ["TileArrival"], "plain": "when the unit arrives on a tile"}, "mainTarget": {"code": 1}, "onlyIf": {"conditions": [
            {"type": "BattleCondition_CompareProperty", "not": false, "leftTarget": {"code": 1}, "propertyName": "TileCount", "value": 4,
             "comparison": "greaterOrEqual"}]}, "effects": [{"kind": "addStatus", "receivers": {"code": 1}, "records": [{"key": "Status_Long_Stride"}]}]},
        {"event": {"names": ["PreAttack"], "plain": "before the hit"}, "mainTarget": {"code": 3},
         "effects": [{"kind": "setRetaliation", "receivers": {"code": 1}, "number": 0}]}]}'),
    ('BattleAbilityDefinition_CommonRules/BattleAbility_OpportunityAttack.json', 'battleEffects', '{"groups": [
        {"event": {"names": ["TileDeparture"], "plain": "when a unit leaves a tile"}, "mainTarget": {"code": 3}, "onlyIf": {"conditions": [
            {"type": "BattleCondition_HasUnitTag", "not": true, "target": {"code": 3}, "unitTag": 8}]}, "effects": []}]}'),
    ('BattleAbilityDefinition_CommonRules/Rule_Dust.json', 'battleEffects', '{"groups": [
        {"event": {"names": ["PreAttack"], "plain": "before the hit"}, "mainTarget": {"code": 1}, "onlyIf": {"conditions": [
            {"type": "BattleCondition_HasStatus", "not": false, "target": {"code": 3}, "status": "Status_Dusted"}]},
         "effects": [{"kind": "addModifier", "receivers": {"code": 1}}]}]}'),
    ('UnitStatusDescriptor_Battle/Effect_Dazzled.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "DamageBonusModifier", "state": "rendered", "text": "-20% [Flame] Flames"},
        {"kind": "propertyEffect", "key": "NumberOfNegativeStatus", "state": "hidden", "text": "+1"},
        {"kind": "propertyEffect", "key": "Focus", "state": "rendered", "text": "+30% Critical"}]');
-- Whoever wears the Rod hits a Torchbearer harder. For the game that is the adversary here, not the target.
INSERT INTO derived_fields (path, field, value) VALUES
    ('BattleAbilityDefinition_Hero_Equipment/Rod_Against_Torch.json', 'battleEffects', '{"groups": [
        {"event": {"names": ["PreAttack"], "plain": "before the hit"}, "mainTarget": {"code": 1}, "onlyIf": {"conditions": [
            {"type": "BattleCondition_HasDescriptor", "plain": "the adversary is a Torchbearer", "not": false, "target": {"code": 4}}]},
         "effects": [{"kind": "addModifier", "receivers": {"code": 1}}]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('UnitAbility/Ability_Upkeep.json', 'abilityEffects', '$.parts[1].key', 'BattleAbilityDefinition_Hero_Equipment/Rod_Against_Torch.json'),
    ('BattleAbilityDefinition_Hero_Equipment/Rod_Against_Torch.json', 'battleEffects', '$.groups[0].onlyIf.conditions[0].descriptor', 'UnitAbility_Class_Descriptor/Tag_Torch.json'),
    ('BattleAbilityDefinition_Hero_Equipment/Rod_Against_Torch.json', 'battleEffects', '$.groups[0].effects[0].records[0].key', 'BattleAbility_Class_Descriptor/Torch_Against_Torch.json');
-- Nobody hits it when it walks away.
INSERT INTO records (path, json) VALUES ('UnitAbility/Ability_Glow.json', '{"TagAsAbility": 8}');
INSERT INTO derived_links (path, field, place, to_path)
    SELECT column1, 'classAbilities', '$.abilities[' || column2 || '].from', 'UnitClass_BaseClass/Class_Torch.json' FROM (VALUES
    ('UnitDefinition_Lantern/Unit_Spark.json', 0), ('UnitDefinition_Lantern/Unit_Spark.json', 1), ('UnitDefinition_Reed/Unit_Heron.json', 0));
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('UnitAbility/Ability_Glow.json',   'abilityEffects', '$.parts[0].key', 'BattleAbilityDefinition_Class/Torch_Against_Torch.json'),
    ('UnitAbility/Ability_Glow.json',   'abilityEffects', '$.parts[1].key', 'BattleAbilityDefinition_Class/Torch_Run.json'),
    ('UnitAbility/Ability_Glow.json',   'abilityEffects', '$.parts[2].key', 'BattleAbilityDefinition_CommonRules/Rule_Crowded.json'),
    ('BattleAbilityDefinition_CommonRules/Rule_Crowded.json', 'battleEffects', '$.groups[0].effects[0].records[0].key', 'UnitStatusDefinition_Battle/Status_Unit_BreakRangedDamage.json'),
    ('BattleAbilityDefinition_Class/Torch_Run.json', 'battleEffects', '$.groups[0].effects[0].records[0].key', 'UnitStatusDefinition_Battle/Status_Long_Stride.json'),
    ('UnitAbility/Ability_Upkeep.json', 'abilityEffects', '$.parts[0].key', 'BattleAbilityDefinition_Class/Torch_Against_Hero.json'),
    ('BattleAbilityDefinition_Class/Torch_Against_Torch.json', 'battleEffects', '$.groups[0].onlyIf.conditions[0].descriptor', 'UnitAbility_Class_Descriptor/Tag_Torch.json'),
    ('BattleAbilityDefinition_Class/Torch_Against_Torch.json', 'battleEffects', '$.groups[0].effects[0].records[0].key', 'BattleAbility_Class_Descriptor/Torch_Against_Torch.json'),
    ('BattleAbilityDefinition_Class/Torch_Against_Hero.json',  'battleEffects', '$.groups[0].onlyIf.conditions[0].descriptor', 'UnitDescriptor_Effect/Effect_Unit_HeroTag.json'),
    ('BattleAbilityDefinition_Class/Torch_Against_Hero.json',  'battleEffects', '$.groups[0].effects[0].records[0].key', 'BattleAbility_Class_Descriptor/Torch_Against_Hero.json'),
    ('BattleAbilityDefinition_CommonRules/Rule_Dust.json',     'battleEffects', '$.groups[0].effects[0].records[0].key', 'UnitAbility_Descriptor/Certain_Hit.json');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('UnitAbility/Ability_Glow.json', '/DescriptorReferences/0/serializableElementName', 'UnitAbility_Class_Descriptor/Tag_Torch.json'),
    ('UnitStatusDefinition_Battle/Status_Dazzled.json',   '/Descriptor/serializableElementName', 'UnitStatusDescriptor_Battle/Effect_Dazzled.json'),
    ('UnitStatusDefinition_Battle/Status_Dazzled_2.json', '/Descriptor/serializableElementName', 'UnitStatusDescriptor_Battle/Effect_Dazzled_2.json');
INSERT INTO texts (text_key, text) VALUES
    ('%NestedTooltipGameplay_GameBattle_Description', 'A quarrel about lamps. It takes up to seven Battle Rounds.'),
    ('%BattleVictoryTypeAttritionDescription', 'Somebody sits in the lamp post. All Units of the losing Army are damaged for 35% of their max Health.'),
    ('%BattleTendancyAdvantageousTitle', 'Cosy Evening'),
    ('%BattleTendancyMortalTitle', 'Long Night');
