-- Five units, each for a reason:
--   Spark       a first form that is there from the start; its price rises with the Era
--   Beacon      evolves from Spark with a technology; the file has no line for its upkeep
--   Lighthouse  evolves from Beacon with a gauge, which has no page; the file has no combat values for it
--   Heron       a first form that comes in Era 3, so its price of Era 1 is never paid
--   Drifter     of no faction and of no Era; one of its ways has no name in the game
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'classAbilities', '{"class": "Class_Torch", "abilities": [{"ability": "Ability_Glow"}, {"ability": "Ability_Upkeep"}]}'
    FROM thing WHERE kind = 'unit';
INSERT INTO derived_links (path, field, place, to_path)
    SELECT path, 'classAbilities', '$.class', 'UnitClass_BaseClass/Class_Torch.json' FROM thing WHERE kind = 'unit'
    UNION ALL SELECT path, 'classAbilities', '$.abilities[0].ability', 'UnitAbility/Ability_Glow.json' FROM thing WHERE kind = 'unit'
    UNION ALL SELECT path, 'classAbilities', '$.abilities[1].ability', 'UnitAbility/Ability_Upkeep.json' FROM thing WHERE kind = 'unit';

CREATE TEMP TABLE stats (path TEXT, health, min, max, defense, critical, movement, upkeep, range);
INSERT INTO stats VALUES
    ('UnitDefinition_Lantern/Unit_Spark.json',      31, 5, 9, 2, 0.15, 4, 1, 1),
    ('UnitDefinition_Lantern/Unit_Beacon.json',     62, 11, 14, 7, 0, 2, NULL, 6),
    ('UnitDefinition_Lantern/Unit_Lighthouse.json', NULL, NULL, NULL, NULL, NULL, NULL, 9, 6),
    ('UnitDefinition_Reed/Unit_Heron.json',         44, 8, 8, 0, 0.05, 5, 3, 1),
    ('UnitDefinition_Common/Unit_Drifter.json',     17, 1, 23, 1, 0, 3, 0, 1);
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'combatStats', (
        SELECT json_group_array(json_object('property', key, 'value', value)) FROM json_each(json_object(
            'HealthPoints', health, 'DamageMin', min, 'DamageMax', max, 'DamageReductionFlat', defense, 'Focus', critical,
            'LandSpeed', movement, 'UnitUpkeep', upkeep)) WHERE value IS NOT NULL)
    FROM stats
    UNION ALL SELECT path, 'attackRange', json_object('tiles', range) FROM stats;

INSERT INTO derived_fields (path, field, value) VALUES
    ('UnitDefinition_Reed/Unit_Heron.json', 'factionAffinity', '{"affinity": "Affinity_Reed"}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('UnitDefinition_Lantern/Unit_Beacon.json',     'evolvesFrom', '$.unit', 'UnitDefinition_Lantern/Unit_Spark.json'),
    ('UnitDefinition_Lantern/Unit_Lighthouse.json', 'evolvesFrom', '$.unit', 'UnitDefinition_Lantern/Unit_Beacon.json'),
    ('UnitDefinition_Lantern/Unit_Spark.json',      'factionAffinity', '$.affinity', 'FactionAffinity/Affinity_Lantern.json'),
    ('UnitDefinition_Lantern/Unit_Beacon.json',     'factionAffinity', '$.affinity', 'FactionAffinity/Affinity_Lantern.json'),
    ('UnitDefinition_Lantern/Unit_Lighthouse.json', 'factionAffinity', '$.affinity', 'FactionAffinity/Affinity_Lantern.json'),
    ('UnitDefinition_Reed/Unit_Heron.json',         'factionAffinity', '$.affinity', 'FactionAffinity/Affinity_Reed.json');

INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('UnitDefinition_Lantern/Unit_Spark.json', '/OwnAbilityReferences/0/serializableElementName', 'UnitAbility/Ability_Kindle.json');

-- A cost of -1 is none. The words are the whole payment. Beacon has an Industry price, but evolves and is never built.
INSERT INTO derived_fields (path, field, value) VALUES
    ('UnitDefinition_Lantern/Unit_Spark.json',      'productionCost', '{"words": "100"}'),
    ('UnitDefinition_Lantern/Unit_Spark.json',      'unitEraCosts', '{"prices": [{"fromEra": 1, "price": 100}, {"fromEra": 3, "price": 170}]}'),
    ('UnitDefinition_Lantern/Unit_Spark.json',      'instantCosts', '[{"field": "MoneyInstantCostDefinition", "constant": -1, "words": null}]'),
    ('UnitDefinition_Lantern/Unit_Beacon.json',     'productionCost', '{"value": 15}'),
    ('UnitDefinition_Lantern/Unit_Beacon.json',     'instantCosts', '[{"field": "MoneyInstantCostDefinition", "constant": -1, "words": "350 Dust"}]'),
    ('UnitDefinition_Lantern/Unit_Beacon.json',     'resourceCosts', '[{"resource": "Resource_Oil", "amount": 5.0}]'),
    ('UnitDefinition_Lantern/Unit_Lighthouse.json', 'productionCost', '{"value": -1}'),
    ('UnitDefinition_Lantern/Unit_Lighthouse.json', 'resourceCosts', '[{"resource": "Resource_Moth", "amount": 12.0}]'),
    ('UnitDefinition_Reed/Unit_Heron.json',         'productionCost', '{"words": "90"}'),
    ('UnitDefinition_Reed/Unit_Heron.json',         'unitEraCosts',
        '{"prices": [{"fromEra": 1, "price": 90}, {"fromEra": 3, "price": 150}, {"fromEra": 4, "price": 240}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('UnitDefinition_Lantern/Unit_Beacon.json',     'resourceCosts', '$[0].resource', 'ResourceDefinition/Resource_Oil.json'),
    ('UnitDefinition_Lantern/Unit_Lighthouse.json', 'resourceCosts', '$[0].resource', 'ExoticResourcesDefinition/Resource_Moth.json');

INSERT INTO derived_fields (path, field, value) VALUES
    ('UnitDefinition_Lantern/Unit_Spark.json', 'sources', '{"state": "found", "era": 0, "from": [
        {"kind": "trait", "key": "Trait_Lantern_Units", "when": "startingArmy", "factions": ["Faction_Lantern"]}], "hidden": []}'),
    ('UnitDefinition_Lantern/Unit_Beacon.json', 'sources', '{"state": "found", "era": 2, "from": [
        {"kind": "technology", "key": "Tech_Lens", "era": 2, "opens": "evolution", "factions": ["Faction_Lantern"]},
        {"kind": "evolution", "key": "Unit_Spark", "era": 0, "factions": ["Faction_Lantern"]}], "hidden": []}'),
    ('UnitDefinition_Lantern/Unit_Lighthouse.json', 'sources', '{"state": "found", "era": null, "from": [
        {"kind": "gauge", "key": "Gauge_Oil", "step": 2, "opens": "evolution", "factions": ["Faction_Lantern"]}], "hidden": []}'),
    ('UnitDefinition_Reed/Unit_Heron.json', 'sources', '{"state": "found", "era": 3, "from": [
        {"kind": "eraEffect", "key": "Era_Heron", "era": 3, "opens": "build", "factions": ["Faction_Reed"]}], "hidden": []}'),
    ('UnitDefinition_Common/Unit_Drifter.json', 'sources', '{"state": "found", "era": null, "from": [
        {"kind": "quest", "key": "Quest_Dark", "choice": "A", "drawn": {"steps": [2], "of": 3}, "factions": ["Faction_Reed"]},
        {"kind": "quest", "key": "Quest_Dark", "choice": "B", "drawn": {"steps": [2], "of": 3}, "factions": ["Faction_Reed"]},
        {"kind": "minorFaction", "key": "Minor_Marsh"},
        {"kind": "trait", "key": "Trait_Bribe", "factions": ["Faction_Lantern", "Faction_Reed", "Faction_Owl"]}], "hidden": []}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('UnitDefinition_Lantern/Unit_Spark.json',      'sources', '$.from[0].key', 'FactionTrait/Trait_Lantern_Units.json'),
    ('UnitDefinition_Lantern/Unit_Beacon.json',     'sources', '$.from[0].key', 'TechnologyDefinition/Tech_Lens.json'),
    ('UnitDefinition_Lantern/Unit_Beacon.json',     'sources', '$.from[1].key', 'UnitDefinition_Lantern/Unit_Spark.json'),
    ('UnitDefinition_Lantern/Unit_Lighthouse.json', 'sources', '$.from[0].key', 'EmpireFactionGaugeDefinition/Gauge_Oil.json'),
    ('UnitDefinition_Reed/Unit_Heron.json',         'sources', '$.from[0].key', 'EraEffectDefinition/Era_Heron.json'),
    ('UnitDefinition_Common/Unit_Drifter.json',     'sources', '$.from[0].key', 'QuestDefinition/Quest_Dark.json'),
    ('UnitDefinition_Common/Unit_Drifter.json',     'sources', '$.from[1].key', 'QuestDefinition/Quest_Dark.json'),
    ('UnitDefinition_Common/Unit_Drifter.json',     'sources', '$.from[2].key', 'MinorFactionDefinition/Minor_Marsh.json'),
    ('UnitDefinition_Common/Unit_Drifter.json',     'sources', '$.from[3].key', 'FactionTrait/Trait_Bribe.json');

-- Two levels that every unit can gain. The second gives another share of Health than the first.
INSERT INTO derived_fields (path, field, value) VALUES
    ('VeterancyLevel/Level_Awake.json', 'veterancyLevel', '{"level": 1, "xp": 40, "totalXp": 40, "descriptors": ["Effect_Awake"]}'),
    ('VeterancyLevel/Level_Wide_Awake.json', 'veterancyLevel', '{"level": 2, "xp": 90, "totalXp": 130, "descriptors": ["Effect_Wide_Awake"]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('VeterancyLevel/Level_Awake.json', 'veterancyLevel', '$.descriptors[0]', 'LevelDescriptor/Effect_Awake.json'),
    ('VeterancyLevel/Level_Wide_Awake.json', 'veterancyLevel', '$.descriptors[0]', 'LevelDescriptor/Effect_Wide_Awake.json');
INSERT INTO records (path, json)
    SELECT column1, json_object('Effects', json_array(json_object('Path', json('{"PropertyToFollow": [], "Validations": []}'), 'PropertyEffects', json_array(
        json_object('TargetProperty', 'HealthPoints', 'ToTargetOperation', 4, 'RpnOperationStack', json('[]'), 'ConstantStack', json_array(json_object('RawValue', column2))),
        json_object('TargetProperty', 'DamageBonusModifier', 'ToTargetOperation', 0, 'RpnOperationStack', json('[]'), 'ConstantStack', json_array(json_object('RawValue', column3))),
        json_object('TargetProperty', 'DamageReductionFlat', 'ToTargetOperation', 0, 'RpnOperationStack', json('[]'), 'ConstantStack', json_array(json_object('RawValue', column4)))))))
    FROM (VALUES ('LevelDescriptor/Effect_Awake.json', 100, 200, 3000), ('LevelDescriptor/Effect_Wide_Awake.json', 150, 200, 4000));
