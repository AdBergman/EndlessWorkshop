-- Heroes and their skills, with the names of their equipment. The names stand here and not in things.sql, whose table does not exist yet when this file is read.
CREATE TEMP TABLE hero_thing (path TEXT, kind TEXT, title TEXT, description TEXT, lore TEXT, mapper TEXT);
INSERT INTO hero_thing VALUES
    ('HeroDefinition_Lantern/Hero_Ember.json',            'hero',            'Ember',           NULL, 'Never sleeps.', NULL),
    ('HeroDefinition_World/Hero_Pike.json',               'hero',            'Old Pike',        NULL, NULL, NULL),
    ('HeroDefinition_World/Hero_Sunken.json',             'hero',            'Sunken King',     NULL, NULL, NULL),
    ('ElderDefinition/Elder_Marsh.json',                  'hero',            'Mother Midge',    NULL, NULL, NULL),
    ('HeroClassDefinition/HeroClass_Lamp.json',           'other',           'Lamplighter',     'Stands in front, so that others see.', NULL, NULL),
    ('HeroClassDefinition/HeroClass_Net.json',            'other',           'Fisher',          NULL, NULL, NULL),
    ('UnitClass_BaseClass_Hero/Class_Torch_Hero.json',    'other',           'Torchbearer',     NULL, NULL, 'UIMapper/Class_Torch_Hero.json'),
    ('HeroTrait_Definition/HeroTrait_Drowsy.json',      'trait',           'Drowsy',        NULL, NULL, NULL),
    ('HeroTrait_Definition/HeroTrait_Warm_Home.json',   'trait',           'Warm Home',     NULL, NULL, NULL),
    ('CouncilorEffectDefinitions/Council_Oil.json',       'councilorEffect', 'Oil for All',     NULL, NULL, NULL),
    ('UnitAbility_Base/UnitAbility_Hero_StrengthTrad.json',     'ability',   'Strength', 'Adds 2 lamps.', NULL, NULL),
    ('UnitAbility_Base/UnitAbility_Hero_DexterityTrad.json',    'ability',   'Patience',        'Improves everything a little.', NULL, NULL),
    ('UnitAbility_Base/UnitAbility_Hero_IntellectTrad.json',    'ability',   'Wit',             'Gives 5% more stories.', NULL, NULL),
    ('UnitAbility_Base/UnitAbility_Hero_ConstitutionTrad.json', 'ability',   'Warmth',          'Adds 8 blankets.', NULL, NULL),
    ('HeroSkillTree_Base_Definition/Tree_Lantern.json',   'heroSkillTree',   'Tree of Lanterns', NULL, NULL, NULL),
    ('HeroSkillTree_Base_Definition/Tree_Net.json',       'heroSkillTree',   'Tree of Nets',    NULL, NULL, NULL),
    ('HeroSkillTree_Base_Definition/Tree_Nobody.json',    'heroSkillTree',   'Tree of Nobody',  NULL, NULL, NULL),
    ('Heroskill_Definition/Skill_Swing.json',             'heroSkill',       'Lantern Swing',   NULL, NULL, 'UIMapper/Ability_Swing.json'),
    ('Heroskill_Definition/Skill_Wide_Swing.json',        'heroSkill',       'Wide Swing',      NULL, NULL, NULL),
    ('Heroskill_Definition/Skill_Hum.json',              'heroSkill',       'Idle Hum',            NULL, NULL, NULL),
    ('Heroskill_Definition/Skill_Lost.json',              'heroSkill',       'Lost Art',        NULL, NULL, NULL),
    ('UnitAbility/Ability_Swing.json',                    'ability',         'Lantern Swing',   NULL, NULL, 'UIMapper/Ability_Swing.json'),
    ('UnitAbility/Ability_Wide_Swing.json',               'ability',         'Wide Swing',      NULL, NULL, NULL),
    ('UnitAbility/Ability_Glare.json',                    'ability',         'Blinding Glare',  NULL, NULL, 'UIMapper/Ability_Glare.json'),
    ('UnitAbility/Ability_Reach.json',                    'ability',         'Long Reach',      NULL, NULL, NULL),
    ('EquipmentDefinition/Equipment_Rod.json',            'equipment',       'Fishing Rod',     'Catches moths, too.', NULL, NULL),
    ('EquipmentDefinition/Equipment_Firefly.json',        'equipment',       'Firefly',         NULL, NULL, NULL),
    ('CollectibleDefinition/Crate_On_Sand.json',          'other',           'Crate',           NULL, NULL, NULL),
    ('CollectibleDefinition/Crate_On_Grass.json',         'other',           'Crate',           NULL, NULL, NULL),
    ('CollectibleDefinition/Chest_Of_A_Quest.json',       'other',           'Buried Chest',    NULL, NULL, NULL),
    ('CollectibleDefinition/Thimble.json',                'other',           'Tin Thimble',     NULL, NULL, NULL),
    ('DungeonTypeDefinition/Cellar.json',                 'other',           'Old Cellar',      NULL, NULL, NULL),
    ('LesserFactionDefinition/Rats.json',                 'other',           'Rats',            NULL, NULL, NULL);
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM hero_thing;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' description', description FROM hero_thing WHERE description IS NOT NULL;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' lore', lore FROM hero_thing WHERE lore IS NOT NULL;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'recordKind', json_object('kind', kind) FROM hero_thing
    UNION ALL SELECT path, 'visibility', iif(title IN ('Rats', 'Sunken King', 'Mother Midge'), '{"visibility": "internal"}', '{"visibility": "public"}') FROM hero_thing
    UNION ALL SELECT path, 'displayText', json_object('title', '%' || path || ' title', 'description', '%' || path || ' description',
        'lore', '%' || path || ' lore', 'mapper', mapper) FROM hero_thing;

-- Two tooltips that do not say what happens. In the first the game shows {0}, and the lines behind it say the parts of that amount as if
-- they were for the hero. In the second the amounts are wrong; the skill behind it says that they are of Shield.
INSERT INTO derived_fields (path, field, value) VALUES
    ('UIMapper/Class_Torch_Hero.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%UnitAbility_TriggerPassive_AttackAfterMove", "state": "rendered", "text": "When attacking after moving at least 4 Tiles:"},
        {"kind": "mapperLine", "key": "%UnitAbility_Status_Itself", "state": "rendered", "text": "[DoubleArrow] Applies Long Stride to itself"}]'),
    ('UIMapper/Ability_Swing.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%11", "state": "rendered", "text": "When swinging:"},
        {"kind": "mapperLine", "key": "%12", "state": "unrendered", "text": "[DoubleArrow] Gives {0} [Flame] Flames to everybody near"},
        {"kind": "mapperLine", "key": "%13", "state": "rendered", "text": "[DoubleArrow] Gains 2 extra [Flame] Flames per Patience"},
        {"kind": "mapperLine", "key": "%14", "state": "rendered", "text": "[DoubleArrow] Gains 1 extra [Flame] Flames per Wit"},
        {"kind": "mapperLine", "key": "%15", "state": "rendered", "text": "[DoubleArrow] Works once per Night"}]'),
    ('UnitAbility/Ability_Swing.json', 'tooltipAmounts', '{"compared": 0, "differs": [], "holes": [
        {"line": 1, "words": "Gives Flames to everybody near: 2 per Patience + 1 per Wit", "value": "2 per Patience + 1 per Wit",
         "to": "everybody near"}]}'),
    ('UIMapper/Ability_Glare.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%16", "state": "rendered", "text": "When looked at:"},
        {"kind": "mapperLine", "key": "%17", "state": "rendered", "text": "[DoubleArrow] Takes 3 extra [ColoredCoin] Copper per Patience"},
        {"kind": "mapperLine", "key": "%18", "state": "rendered", "text": "[DoubleArrow] Takes 1 extra [ColoredCoin] Copper per Wit"},
        {"kind": "mapperLine", "key": "%19", "state": "rendered", "text": "[DoubleArrow] Ignores hats"},
        {"kind": "mapperLine", "key": "%UnitAbility_Others_RefreshSkill", "state": "rendered", "text": "Can stare again"}]'),
    ('UnitAbility/Ability_Glare.json', 'tooltipAmounts', '{"compared": 3, "differs": [
        {"line": 2, "says": "1 per Wit", "effects": ["3 per Patience + 2 per Wit"]},
        {"line": 3, "says": "hats do not help", "effects": ["Hats help"]}]}'),
    ('UnitAbility/Ability_Glare.json', 'abilityEffects', '{"parts": [{"type": "battleSkill", "key": "Active_Glare"}]}'),
    ('ActiveSkillDefinition/Active_Glare.json', 'battleEffects', '{"groups": [{"effects": [
        {"kind": "heal", "receivers": {"code": 1}, "amount": {"plain": "1 per Wit"}}, {"kind": "endMovement", "receivers": {"code": 1}},
        {"kind": "shield", "receivers": {"code": 1}, "amount": {"plain": "3 per Patience + 2 per Wit", "terms": [
            {"value": 2, "stat": "intuition"}, {"value": 3, "stat": "determination"}]}}]},
        {"never": true, "effects": [{"kind": "refreshSkill", "receivers": {"code": 16}}]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('UnitAbility/Ability_Glare.json', 'abilityEffects', '$.parts[0].key', 'ActiveSkillDefinition/Active_Glare.json');

-- Ember belongs to the Lantern Guild and comes with a Snuffer. Old Pike is of no faction, and wears nothing.
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('HeroDefinition_Lantern/Hero_Ember.json', 'factionAffinity', '$.affinity', 'FactionAffinity/Affinity_Lantern.json'),
    ('HeroDefinition_Lantern/Hero_Ember.json', 'heroStart', '$.gear[0]', 'EquipmentDefinition/Equipment_Snuffer.json'),
    ('HeroDefinition_Lantern/Hero_Ember.json', 'heroSkillTrees', '$[0].tree', 'HeroSkillTree_Base_Definition/Tree_Lantern.json'),
    ('HeroDefinition_Lantern/Hero_Ember.json', 'heroSkillTrees', '$[1].tree', 'HeroSkillTree_Base_Definition/Tree_Net.json'),
    ('HeroDefinition_World/Hero_Pike.json',    'heroSkillTrees', '$[0].tree', 'HeroSkillTree_Base_Definition/Tree_Net.json');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('HeroDefinition_Lantern/Hero_Ember.json', '/Class/serializableElementName', 'HeroClassDefinition/HeroClass_Lamp.json'),
    ('HeroDefinition_Lantern/Hero_Ember.json', '/Traits/0/serializableElementName', 'HeroTrait_Definition/HeroTrait_Drowsy.json'),
    ('HeroDefinition_Lantern/Hero_Ember.json', '/Traits/1/serializableElementName', 'HeroTrait_Definition/HeroTrait_Warm_Home.json'),
    ('HeroDefinition_Lantern/Hero_Ember.json', '/CouncilorEffect/serializableElementName', 'CouncilorEffectDefinitions/Council_Oil.json'),
    ('HeroDefinition_Lantern/Hero_Ember.json', '/OwnAbilityReferences/0/serializableElementName', 'UnitAbility/Ability_Glare.json'),
    ('HeroDefinition_World/Hero_Pike.json', '/Class/serializableElementName', 'HeroClassDefinition/HeroClass_Net.json'),
    ('HeroDefinition_World/Hero_Pike.json', '/CouncilorEffect/serializableElementName', 'CouncilorEffectDefinitions/Council_Oil.json');
CREATE TEMP TABLE hero_stat (list TEXT, property TEXT, ember, ember_with_gear, ember_per_level, pike, per_attribute TEXT);
INSERT INTO hero_stat VALUES
    ('stats', 'HealthPoints', 120, 120, 8, 90, '{"Constitution": 8}'), ('stats', 'DamageMin', 10, 12, 1, 7, '{"Strength": 1}'),
    ('stats', 'DamageMax', 14, 18, 1, 21, '{"Strength": 2}'), ('stats', 'DamageReductionFlat', 0, 10, 0, 5, NULL),
    ('stats', 'Focus', 0.05, 0.05, 0, 0.2, NULL), ('stats', 'LandSpeed', 3, 3, 0, 4, NULL),
    ('attributes', 'Strength', 4, 6, 0, 4, NULL), ('attributes', 'Dexterity', 5, 5, 0, 4, NULL), ('attributes', 'Intellect', 3, 3, 0, 4, NULL),
    ('attributes', 'Constitution', 2, 2, 0, 4, NULL);
INSERT INTO derived_fields (path, field, value)
    SELECT 'HeroDefinition_Lantern/Hero_Ember.json', 'heroStart', json_object('level', 1, 'gear', json('["Equipment_Snuffer"]'),
        'stats', (SELECT json_group_array(json_object('property', property, 'value', ember, 'withGear', ember_with_gear, 'perLevel', ember_per_level,
                'perAttribute', json(per_attribute), 'parts', json('[]'))) FROM hero_stat WHERE list = 'stats'),
        'attributes', (SELECT json_group_array(json_object('property', property, 'value', ember, 'withGear', ember_with_gear, 'perLevel', 0,
                'parts', json('[{"kind": "trait", "from": "HeroTrait_Drowsy"}]'))) FROM hero_stat WHERE list = 'attributes'))
    UNION ALL SELECT 'HeroDefinition_World/Hero_Pike.json', 'heroStart', json_object('level', 1, 'gear', json('[]'),
        'stats', (SELECT json_group_array(json_object('property', property, 'value', pike, 'withGear', pike, 'perLevel', 0,
                'perAttribute', json(per_attribute), 'parts', json('[]'))) FROM hero_stat WHERE list = 'stats'),
        'attributes', (SELECT json_group_array(json_object('property', property, 'value', pike, 'withGear', pike, 'perLevel', 0, 'parts', json('[]')))
            FROM hero_stat WHERE list = 'attributes'));
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'attackRange', '{"tiles": 3}' FROM hero_thing WHERE kind = 'hero'
    UNION ALL SELECT path, 'classAbilities', '{"class": "Class_Torch_Hero", "abilities": [{"ability": "Ability_Glow"}]}' FROM hero_thing WHERE kind = 'hero';
INSERT INTO derived_links (path, field, place, to_path)
    SELECT path, 'classAbilities', '$.class', 'UnitClass_BaseClass_Hero/Class_Torch_Hero.json' FROM hero_thing WHERE kind = 'hero'
    UNION ALL SELECT path, 'classAbilities', '$.abilities[0].ability', 'UnitAbility/Ability_Glow.json' FROM hero_thing WHERE kind = 'hero';
INSERT INTO derived_fields (path, field, value) VALUES
    ('HeroDefinition_Lantern/Hero_Ember.json', 'heroSkillTrees', '[{"tree": "Tree_Lantern", "type": "faction"}, {"tree": "Tree_Net", "type": "class"}]'),
    ('HeroDefinition_World/Hero_Pike.json', 'heroSkillTrees', '[{"tree": "Tree_Net", "type": "class"}]'),
    ('HeroDefinition_Lantern/Hero_Ember.json', 'sources', '{"state": "found", "era": null, "from": [
        {"kind": "draw", "key": null}, {"kind": "market", "key": null},
        {"kind": "trait", "key": "Trait_Lantern_Units", "when": "startingArmy", "factions": ["Faction_Lantern"]},
        {"kind": "quest", "key": "Quest_Dark", "when": "recruitment", "scenario": "Scenario_First_Night"}], "hidden": []}'),
    ('HeroDefinition_World/Hero_Pike.json', 'sources', '{"state": "found", "era": null, "from": [
        {"kind": "quest", "key": "Quest_Dark", "when": "recruitment"}], "hidden": []}'),
    ('HeroTrait_Definition/HeroTrait_Drowsy.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Warmth", "state": "rendered", "text": "+1 Warmth"}]'),
    ('HeroTrait_Definition/HeroTrait_Warm_Home.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Haven", "state": "rendered", "text": "+2 [DustColored] Copper per Hero Level on Haven"}]'),
    ('CouncilorEffectDefinitions/Council_Oil.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "Oil", "state": "rendered", "text": "+5 Warm Nights"},
        {"kind": "propertyEffect", "key": "Money", "state": "rendered", "text": "+3 [DustColored] Copper on Reed Torch"},
        {"kind": "propertyEffect", "key": "Food", "state": "rendered", "text": "-10% [FoodColored] Soup consumption"}]'),
    ('CouncilorEffectDefinitions/Council_Oil.json', 'councilSeat', '{"seat": "Development", "title": "%SeatDevelopment"}'),
    ('RpnDefinition/Hire.json', 'hirePrice', '{"table": [{"hiredBefore": 0, "byLevel": [10, 14, 18]}, {"hiredBefore": 1, "byLevel": [40, 44, 48]}]}');
INSERT INTO texts (text_key, text) VALUES ('%SeatDevelopment', 'Keeper of the Oil');

-- What a trait does besides its lines stands only with its effect.
INSERT INTO texts (text_key, text) VALUES ('%Drowsy for good', 'This <a=GameHero>Hero</a> is <b>Drowsy</b> and cannot have a Pillow.');
INSERT INTO derived_fields (path, field, value)
    VALUES ('HeroTrait_Descriptor/Effect_HeroTrait_Drowsy.json', 'displayText', '{"description": "%Drowsy for good"}');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('HeroTrait_Definition/HeroTrait_Drowsy.json', '/Descriptor/serializableElementName', 'HeroTrait_Descriptor/Effect_HeroTrait_Drowsy.json');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('HeroDefinition_Lantern/Hero_Ember.json', 'sources', '$.from[2].key', 'FactionTrait/Trait_Lantern_Units.json'),
    ('HeroDefinition_Lantern/Hero_Ember.json', 'sources', '$.from[3].key', 'QuestDefinition/Quest_Dark.json'),
    ('HeroDefinition_World/Hero_Pike.json', 'sources', '$.from[0].key', 'QuestDefinition/Quest_Dark.json');

-- Lantern Swing stands in two trees and gives way to Wide Swing, which needs it and reaches as far as the hero's own attack. Idle Hum always
-- works. The Lost Art stands only in a tree that no hero has.
INSERT INTO derived_fields (path, field, value) VALUES
    ('Heroskill_Definition/Skill_Swing.json', 'heroSkill', '{"places": [{"tree": "Tree_Nobody", "type": "synergy", "tierNumber": 1, "level": 4},
        {"tree": "Tree_Lantern", "type": "faction", "tierNumber": 1, "level": 0}, {"tree": "Tree_Net", "type": "class", "tierNumber": 4, "level": 0}],
        "requires": [], "replacedBy": ["Skill_Wide_Swing"]}'),
    ('Heroskill_Definition/Skill_Wide_Swing.json', 'heroSkill', '{"places": [{"tree": "Tree_Net", "type": "class", "tierNumber": 2, "level": 4}],
        "requires": ["Skill_Swing"], "replacedBy": []}'),
    ('Heroskill_Definition/Skill_Hum.json', 'heroSkill', '{"places": [{"tree": "Tree_Net", "type": "class", "tierNumber": 1, "level": 0}],
        "requires": [], "replacedBy": []}'),
    ('Heroskill_Definition/Skill_Lost.json', 'heroSkill', '{"places": [{"tree": "Tree_Nobody", "type": "synergy", "tierNumber": 1, "level": 0}],
        "requires": [], "replacedBy": []}'),
    ('UnitAbility/Ability_Wide_Swing.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%20", "state": "rendered", "text": "[DoubleArrow] Reaches everybody"},
        {"kind": "mapperLine", "key": "%21", "state": "rendered", "text": "[DoubleArrow] Wakes everybody"}]'),
    ('ActiveSkillDefinition/Active_Swing.json', 'skillUse', '{"words": "Once in a battle", "usesPerBattle": 1, "attackOf": []}'),
    ('ActiveSkillDefinition/Active_Swing.json', 'battleSkillRange', '{"useUnitRange": false, "range": 0}'),
    ('ActiveSkillDefinition/Active_Wide_Swing.json', 'skillUse', '{"words": "Twice in a battle", "usesPerBattle": 1, "attackOf": []}'),
    ('ActiveSkillDefinition/Active_Wide_Swing.json', 'battleSkillRange', '{"useUnitRange": true, "range": 7}'),
    ('ActiveSkillDefinition/Active_Glare.json', 'skillUse', '{"words": "Once in a battle", "usesPerBattle": 1, "attackOf": []}'),
    ('ActiveSkillDefinition/Active_Glare.json', 'battleSkillRange', '{"useUnitRange": false, "range": 2}'),
    ('ActiveSkillDefinition/Active_Swing.json', 'battleEffects', '{"groups": [{"effects": [{"kind": "addStatus", "receivers": {"code": 1}}]}]}'),
    ('ActiveSkillDefinition/Active_Wide_Swing.json', 'battleEffects', '{"groups": [{"effects": [
        {"kind": "damage", "receivers": {"code": 1}, "amount": {"plain": "1 per Hero Level", "terms": [{"value": 1, "stat": "heroLevel"}]}}]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('Heroskill_Definition/Skill_Swing.json',      'heroSkill', '$.places[0].tree', 'HeroSkillTree_Base_Definition/Tree_Nobody.json'),
    ('Heroskill_Definition/Skill_Swing.json',      'heroSkill', '$.places[1].tree', 'HeroSkillTree_Base_Definition/Tree_Lantern.json'),
    ('Heroskill_Definition/Skill_Swing.json',      'heroSkill', '$.places[1].faction', 'FactionDefinition/Faction_Lantern.json'),
    ('Heroskill_Definition/Skill_Swing.json',      'heroSkill', '$.places[2].tree', 'HeroSkillTree_Base_Definition/Tree_Net.json'),
    ('Heroskill_Definition/Skill_Swing.json',      'heroSkill', '$.places[2].class', 'HeroClassDefinition/HeroClass_Net.json'),
    ('Heroskill_Definition/Skill_Swing.json',      'heroSkill', '$.replacedBy[0]', 'Heroskill_Definition/Skill_Wide_Swing.json'),
    ('Heroskill_Definition/Skill_Wide_Swing.json', 'heroSkill', '$.places[0].tree', 'HeroSkillTree_Base_Definition/Tree_Net.json'),
    ('Heroskill_Definition/Skill_Wide_Swing.json', 'heroSkill', '$.places[0].class', 'HeroClassDefinition/HeroClass_Net.json'),
    ('Heroskill_Definition/Skill_Wide_Swing.json', 'heroSkill', '$.requires[0]', 'Heroskill_Definition/Skill_Swing.json'),
    ('Heroskill_Definition/Skill_Hum.json',       'heroSkill', '$.places[0].tree', 'HeroSkillTree_Base_Definition/Tree_Net.json'),
    ('Heroskill_Definition/Skill_Hum.json',       'heroSkill', '$.places[0].class', 'HeroClassDefinition/HeroClass_Net.json'),
    ('Heroskill_Definition/Skill_Lost.json',       'heroSkill', '$.places[0].tree', 'HeroSkillTree_Base_Definition/Tree_Nobody.json'),
    ('Heroskill_Definition/Skill_Swing.json',      'gives', '$[0].effects[0].records[0].key', 'UnitAbility/Ability_Swing.json'),
    ('Heroskill_Definition/Skill_Wide_Swing.json', 'gives', '$[0].effects[0].records[0].key', 'UnitAbility/Ability_Wide_Swing.json'),
    ('Heroskill_Definition/Skill_Hum.json',       'gives', '$[0].effects[0].records[0].key', 'UnitAbility/Ability_Kindle.json'),
    ('Heroskill_Definition/Skill_Lost.json',       'gives', '$[0].effects[0].records[0].key', 'UnitAbility/Ability_Kindle.json');
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'gives', '[{"list": "Effects", "effects": [{"effect": "SimulationEventEffect_ApplyUnitAbilityOnHero", "records": [{"key": "one"}]}]}]'
    FROM hero_thing WHERE kind = 'heroSkill';
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('UnitAbility/Ability_Swing.json', '/BattleSkillReference/serializableElementName', 'ActiveSkillDefinition/Active_Swing.json'),
    ('UnitAbility/Ability_Wide_Swing.json', '/BattleSkillReference/serializableElementName', 'ActiveSkillDefinition/Active_Wide_Swing.json'),
    ('UnitAbility/Ability_Glare.json', '/BattleSkillReference/serializableElementName', 'ActiveSkillDefinition/Active_Glare.json'),
    ('ActiveSkillDefinition/Active_Swing.json', '/SkillShapeReference/serializableElementName', 'AttackShape/Shape_Ring.json'),
    ('ActiveSkillDefinition/Active_Wide_Swing.json', '/SkillShapeReference/serializableElementName', 'AttackShape/Shape_Row.json'),
    ('ActiveSkillDefinition/Active_Glare.json', '/SkillShapeReference/serializableElementName', 'AttackShape/Shape_Dot.json');
-- Swing hits its own tile and all six around it, Wide Swing three in a row, Glare one alone.
INSERT INTO records (path, json) VALUES
    ('AttackShape/Shape_Ring.json', '{"Segments": [{"SegmentAngle": 4, "SegmentDistance": 1}, {"SegmentAngle": 8, "SegmentDistance": 1},
        {"SegmentAngle": 16, "SegmentDistance": 1}, {"SegmentAngle": 0, "SegmentDistance": 0}, {"SegmentAngle": 2, "SegmentDistance": 1},
        {"SegmentAngle": 1, "SegmentDistance": 1}, {"SegmentAngle": 32, "SegmentDistance": 1}]}'),
    ('AttackShape/Shape_Row.json', '{"Segments": [{"SegmentAngle": 0, "SegmentDistance": 0}, {"SegmentAngle": 1, "SegmentDistance": 1},
        {"SegmentAngle": 1, "SegmentDistance": 2}]}'),
    ('AttackShape/Shape_Dot.json', '{"Segments": [{"SegmentAngle": 0, "SegmentDistance": 0}]}');
