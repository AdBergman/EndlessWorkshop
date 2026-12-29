-- Five technologies, each for a reason:
--   Ground Lens      of one faction; lets a unit evolve, and the game has a sentence for that (see things.sql). It excludes Twin Mirror
--   Rope             for everybody, and everybody begins with it; opens something to build, a conversion without a page, and an action that the
--                    file names by its title only
--   Twin Mirror      in Era 3 with the price list of Era 2; needs Rope; gives a choice of Heroes and an item
--   Endless Wick     given by one answer in a quest, finished: open to nobody by itself, without an Era, and its price is never paid
--   Talking to Owls  researched, but only after a quest that the game keeps quiet about; gives Dust by a rule
INSERT INTO derived_fields (path, field, value) VALUES
    ('TechnologyDefinition/Tech_Lens.json',   'quadrant', '{"quadrant": "Discovery", "code": 8}'),
    ('TechnologyDefinition/Tech_Rope.json',   'quadrant', '{"quadrant": "Development", "code": 4}'),
    ('TechnologyDefinition/Tech_Mirror.json', 'quadrant', '{"quadrant": "Defense", "code": 1}'),
    ('TechnologyDefinition/Tech_Wick.json',   'quadrant', '{"quadrant": "Society", "code": 2}'),
    ('TechnologyDefinition/Tech_Owl.json',    'quadrant', '{"quadrant": "Society", "code": 2}'),
    ('TechnologyDefinition/Tech_Lens.json',   'technologyCost', '{"formula": "Cost_Era2", "prices": [31, 36, 44, 57]}'),
    ('TechnologyDefinition/Tech_Rope.json',   'technologyCost', '{"formula": "Cost_Era1", "prices": [12, 13, 17, 24]}'),
    ('TechnologyDefinition/Tech_Mirror.json', 'technologyCost', '{"formula": "Cost_Era2", "prices": [31, 36, 44, 57]}'),
    ('TechnologyDefinition/Tech_Wick.json',   'technologyCost', '{"formula": "Cost_Era3", "prices": [70, 77, 91, 118]}'),
    ('TechnologyDefinition/Tech_Owl.json',    'technologyCost', '{"formula": "Cost_Era3", "prices": [70, 77, 91, 118]}'),
    ('TechnologyDefinition/Tech_Mirror.json', 'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": false, "Faction_Owl": false}}'),
    ('TechnologyDefinition/Tech_Wick.json',   'factionGate', '{"factions": {"Faction_Lantern": null, "Faction_Reed": null, "Faction_Owl": null}}'),
    ('TechnologyDefinition/Tech_Owl.json',    'factionGate', '{"factions": {"Faction_Lantern": null, "Faction_Reed": null, "Faction_Owl": null}}');

-- The first way to Rope is only for factions that players make. It must not turn into a way for everybody.
INSERT INTO derived_fields (path, field, value) VALUES
    ('TechnologyDefinition/Tech_Lens.json',   'sources', '{"state": "notLocked", "era": 2, "from": [], "hidden": []}'),
    ('TechnologyDefinition/Tech_Rope.json',   'sources', '{"state": "notLocked", "era": 1, "hidden": [], "from": [
        {"kind": "trait", "key": "Trait_Lantern_Units", "customFaction": true, "factions": []},
        {"kind": "quest", "key": "Quest_Dark", "drawn": {"steps": [1], "of": 2}, "factions": ["Faction_Reed"]},
        {"kind": "trait", "key": "Trait_Rope", "factions": ["Faction_Lantern", "Faction_Reed", "Faction_Owl"]}]}'),
    ('TechnologyDefinition/Tech_Mirror.json', 'sources', '{"state": "notLocked", "era": 3, "from": [], "hidden": []}'),
    ('TechnologyDefinition/Tech_Wick.json',   'sources', '{"state": "found", "era": null, "hidden": [], "from": [
        {"kind": "quest", "key": "Quest_Dark", "choice": "A", "factions": ["Faction_Reed"]}]}'),
    ('TechnologyDefinition/Tech_Owl.json',    'sources', '{"state": "hidden", "era": null, "from": [], "hidden": [
        {"kind": "quest", "key": "Quest_Dark", "opens": "research", "factions": ["Faction_Lantern"]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('TechnologyDefinition/Tech_Rope.json', 'sources', '$.from[0].key',   'FactionTrait/Trait_Lantern_Units.json'),
    ('TechnologyDefinition/Tech_Rope.json', 'sources', '$.from[1].key',   'QuestDefinition/Quest_Dark.json'),
    ('TechnologyDefinition/Tech_Rope.json', 'sources', '$.from[2].key',   'FactionTrait/Trait_Rope.json'),
    ('TechnologyDefinition/Tech_Wick.json', 'sources', '$.from[0].key',   'QuestDefinition/Quest_Dark.json'),
    ('TechnologyDefinition/Tech_Owl.json',  'sources', '$.hidden[0].key', 'QuestDefinition/Quest_Dark.json');

INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('TechnologyDefinition/Tech_Mirror.json', '/TechnologyPrerequisite/SerializableTechnologyNames/0', 'TechnologyDefinition/Tech_Rope.json'),
    ('TechnologyDefinition/Tech_Mirror.json', '/ExclusiveTechnologyPrerequisite/SerializableTechnologyNames/0', 'TechnologyDefinition/Tech_Lens.json'),
    ('TechnologyDefinition/Tech_Lens.json',   '/ExclusiveTechnologyPrerequisite/SerializableTechnologyNames/0', 'TechnologyDefinition/Tech_Mirror.json');

INSERT INTO derived_fields (path, field, value) VALUES
    ('TechnologyDefinition/Tech_Rope.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_UnlockConstructible", "records": [{"key": "Improvement_Soup"}, {"key": "Converter_Wax"}]},
        {"effect": "SimulationEventEffect_UnlockAction", "records": [], "names": [{"name": "Dim", "title": "%ActionTypeUIMappers/Action_Dim.json title"}]}]}]'),
    ('TechnologyDefinition/Tech_Mirror.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_DrawHeroes", "amount": {"value": 5}, "level": {"value": 2}, "maxLevel": 4, "records": []},
        {"effect": "SimulationEventEffect_LootEquipment", "records": [{"key": "Equipment_Snuffer"}]}]}]'),
    ('TechnologyDefinition/Tech_Wick.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_AddEmpirePermanentFactionTrait", "records": [{"key": "Trait_Lantern_Units"}]}]}]'),
    ('TechnologyDefinition/Tech_Owl.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_AddOrRemoveMoney", "amount": {"formula": "Owl_Money", "words": "7 + 3 × Era"}, "records": []}]}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('TechnologyDefinition/Tech_Rope.json',   'gives', '$[0].effects[0].records[0].key', 'ImprovementDefinition/Improvement_Soup.json'),
    ('TechnologyDefinition/Tech_Rope.json',   'gives', '$[0].effects[0].records[1].key', 'ConverterDefinitions/Converter_Wax.json'),
    ('TechnologyDefinition/Tech_Mirror.json', 'gives', '$[0].effects[1].records[0].key', 'EquipmentDefinition/Equipment_Snuffer.json'),
    ('TechnologyDefinition/Tech_Wick.json',   'gives', '$[0].effects[0].records[0].key', 'FactionTrait/Trait_Lantern_Units.json');

-- Research costs less with Twin Mirror itself, and with the Soup Kitchen that Rope opens. Ground Lens makes it dearer.
INSERT INTO derived_fields (path, field, value) VALUES
    ('ResearchCostModifierDefinition/Modifier_Study.json', 'costModifier', '{"kind": "research", "costType": "Research", "operation": "multiply",
        "value": 0.9, "target": {"type": "AllTechnologies", "names": []}}'),
    ('ResearchCostModifierDefinition/Modifier_Doubt.json', 'costModifier', '{"kind": "research", "costType": "Research", "operation": "multiply",
        "value": 1.2, "target": {"type": "AllTechnologies", "names": []}}');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('TechnologyDefinition/Tech_Mirror.json', '/serializationData/SerializationNodes/9/Data', 'ResearchCostModifierDefinition/Modifier_Study.json'),
    ('TechnologyDefinition/Tech_Lens.json',   '/serializationData/SerializationNodes/9/Data', 'ResearchCostModifierDefinition/Modifier_Doubt.json'),
    ('ImprovementDefinition/Improvement_Soup.json', '/CostModifierReferences/0/serializableElementName',
        'ResearchCostModifierDefinition/Modifier_Study.json');

-- The title of an action, and the game's one sentence for each kind of gift. The second has a hole that only the running game fills.
INSERT INTO edges (from_path, json_pointer, to_key) VALUES
    ('ActionTypeUIMappers/Action_Dim.json', '/RawTitle', '%ActionTypeUIMappers/Action_Dim.json title'),
    ('TechnologyUnlockUIMappers/SimulationEventEffect_DrawHeroes.json', '/Description', '%StrangersText'),
    ('TechnologyUnlockUIMappers/SimulationEventEffect_LootEquipment.json', '/Description', '%HandsOverText');
INSERT INTO texts (text_key, text) VALUES
    ('%StrangersText', 'Strangers offer to carry the lamp'),
    ('%HandsOverText', 'Hands over {0}');

-- Era 1 is there from the start.
INSERT INTO derived_fields (path, field, value) VALUES
    ('EraDefinition/Era1.json', 'eraIndex', '{"index": 1}'), ('EraDefinition/Era1.json', 'eraThreshold', '{"technologies": null}'),
    ('EraDefinition/Era2.json', 'eraIndex', '{"index": 2}'), ('EraDefinition/Era2.json', 'eraThreshold', '{"technologies": 2}'),
    ('EraDefinition/Era3.json', 'eraIndex', '{"index": 3}'), ('EraDefinition/Era3.json', 'eraThreshold', '{"technologies": 3}');

-- What an Era brings. Longer Evenings is for everybody, The Herons Return only for who has the affinity of the Reed Folk, and Loud Nights for who
-- does not have First Lights. No faction of the game has the trait that Home-made asks for. About Quiet Hours the game says nothing.
INSERT INTO derived_fields (path, field, value) VALUES
    ('EraEffectDefinition/Era_Evenings.json', 'eraEffect',
        '{"used": true, "era": 2, "effects": ["SimulationEventEffect_ApplyDescriptor"], "factionTraits": []}'),
    ('EraEffectDefinition/Era_Heron.json', 'eraEffect', '{"used": true, "era": 3, "effects": ["SimulationEventEffect_UnlockConstructible"],
        "factionTraits": [{"trait": "Affinity_Reed", "operator": "any"}]}'),
    ('EraEffectDefinition/Era_Loud.json', 'eraEffect', '{"used": true, "era": 3, "effects": ["SimulationEventEffect_ApplyDescriptor"],
        "factionTraits": [{"trait": "Trait_Lantern_Units", "operator": "none"}]}'),
    ('EraEffectDefinition/Era_Homemade.json', 'eraEffect', '{"used": true, "era": 3, "effects": ["SimulationEventEffect_DrawHeroes"],
        "factionTraits": [{"trait": "Trait_Bribe", "operator": "any"}]}'),
    ('EraEffectDefinition/Era_Quiet.json', 'eraEffect', '{"used": true, "era": 2, "effects": [], "factionTraits": []}'),
    ('EraEffectDefinition/Era_Unused.json', 'eraEffect',
        '{"used": false, "era": null, "effects": ["SimulationEventEffect_ApplyDescriptor"], "factionTraits": []}'),
    ('EraEffectDefinition/Era_Evenings.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_ApplyDescriptor", "records": [{"key": "Effect_Evening"}]}]}]'),
    ('EraEffectDefinition/Era_Heron.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_UnlockConstructible", "records": [{"key": "Unit_Heron"}]}]}]'),
    ('EraEffectDefinition/Era_Loud.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_ApplyDescriptor", "records": [{"key": "Effect_Supper"}]}]}]'),
    ('EraEffectDefinition/Era_Unused.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffect_ApplyDescriptor", "records": [{"key": "Effect_Evening"}]}]}]'),
    ('Descriptor/Effect_Evening.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "LampCap", "state": "rendered", "text": "+1 Lamp Cap"}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('EraEffectDefinition/Era_Heron.json',    'eraEffect', '$.factionTraits[0].trait', 'FactionAffinity/Affinity_Reed.json'),
    ('EraEffectDefinition/Era_Loud.json',     'eraEffect', '$.factionTraits[0].trait', 'FactionTrait/Trait_Lantern_Units.json'),
    ('EraEffectDefinition/Era_Homemade.json', 'eraEffect', '$.factionTraits[0].trait', 'FactionTrait/Trait_Bribe.json'),
    ('EraEffectDefinition/Era_Evenings.json', 'gives', '$[0].effects[0].records[0].key', 'Descriptor/Effect_Evening.json'),
    ('EraEffectDefinition/Era_Heron.json',    'gives', '$[0].effects[0].records[0].key', 'UnitDefinition_Reed/Unit_Heron.json'),
    ('EraEffectDefinition/Era_Loud.json',     'gives', '$[0].effects[0].records[0].key', 'Descriptor/Effect_Supper.json'),
    ('EraEffectDefinition/Era_Unused.json',   'gives', '$[0].effects[0].records[0].key', 'Descriptor/Effect_Evening.json');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('FactionDefinition/Faction_Lantern.json', '/TraitReferences/0/serializableElementName', 'FactionTrait/Trait_Lantern_Units.json'),
    ('FactionDefinition/Faction_Lantern.json', '/TraitReferences/1/serializableElementName', 'FactionTrait/Trait_Rope.json'),
    ('FactionDefinition/Faction_Reed.json',    '/TraitReferences/0/serializableElementName', 'FactionTrait/Trait_Rope.json'),
    ('FactionDefinition/Faction_Owl.json',     '/TraitReferences/0/serializableElementName', 'FactionTrait/Trait_Rope.json');

-- What the game calls the four fields. One of them has another name in the export.
INSERT INTO edges (from_path, json_pointer, to_key) VALUES
    ('TechnologyQuadrantUIMappers/TechnologyQuadrantDefense.json',     '/RawTitle', '%FieldDefense'),
    ('TechnologyQuadrantUIMappers/TechnologyQuadrantDevelopment.json', '/RawTitle', '%FieldDevelopment'),
    ('TechnologyQuadrantUIMappers/TechnologyQuadrantDiscovery.json',   '/RawTitle', '%FieldDiscovery'),
    ('TechnologyQuadrantUIMappers/TechnologyQuadrantSociety.json',     '/RawTitle', '%FieldSociety');
INSERT INTO texts (text_key, text) VALUES
    ('%FieldDefense', 'Shutters'), ('%FieldDevelopment', 'Trade'), ('%FieldDiscovery', 'Wonder'), ('%FieldSociety', 'Company');
