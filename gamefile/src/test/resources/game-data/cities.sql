-- What a City builds, each row for a reason:
--   Lamp Post     common, but not for the Reed Folk; its price grows; two levels that players reach and one that nobody reaches
--   Reed Torch    has the tag of the Lamp Post, so it stands for it; only a quest gives it; raises its own price
--   Attic         no City builds it: the game calls it "other", and says who does
--   Soup Kitchen  common; the Reed Folk have their own under the same name (at the end)
--   Long Perch    comes with a Population, which the gate does not know is closed to the Reed Folk; has no line, but brings an army
INSERT INTO derived_fields (path, field, value) VALUES
    ('DistrictDefinition/District_Post.json',         'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": false, "Faction_Owl": true}}'),
    ('DistrictDefinition/District_Post_2.json',       'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": false, "Faction_Owl": null}}'),
    ('DistrictDefinition/District_Post_3.json',       'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": false, "Faction_Owl": true}}'),
    ('DistrictDefinition/District_Torch.json',        'factionGate', '{"factions": {"Faction_Lantern": null, "Faction_Reed": null, "Faction_Owl": null}}'),
    ('DistrictDefinition/District_HeroDen.json',      'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": true, "Faction_Owl": true},
        "words": "A Hero builds it out of boxes."}'),
    ('ImprovementDefinition/Improvement_Soup.json',   'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": false, "Faction_Owl": true}}'),
    ('ImprovementDefinition/Improvement_Perch.json',  'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": true, "Faction_Owl": true}}');

-- The Lamp Post and the Soup Kitchen come earlier for one faction. A higher level is reached, not found.
INSERT INTO derived_fields (path, field, value) VALUES
    ('DistrictDefinition/District_Post.json', 'sources', '{"era": 1, "eras": {"Faction_Lantern": 2, "Faction_Owl": 1}, "hidden": [], "from": [
        {"kind": "technology", "key": "Tech_Rope", "era": 1, "factions": ["Faction_Owl"]},
        {"kind": "technology", "key": "Tech_Lens", "era": 2, "factions": ["Faction_Lantern"]}]}'),
    ('DistrictDefinition/District_Post_2.json', 'sources', '{"era": null, "eras": {}, "hidden": [], "from": [{"kind": "levelUp", "key": "District_Post"}]}'),
    ('DistrictDefinition/District_Torch.json', 'sources', '{"era": null, "eras": {}, "hidden": [], "from": [
        {"kind": "quest", "key": "Quest_Dark", "factions": ["Faction_Reed"]}]}'),
    ('DistrictDefinition/District_HeroDen.json', 'sources', '{"era": null, "eras": {}, "from": [], "hidden": []}'),
    ('ImprovementDefinition/Improvement_Soup.json', 'sources', '{"era": 1, "eras": {"Faction_Lantern": 1, "Faction_Owl": 2}, "hidden": [], "from": [
        {"kind": "technology", "key": "Tech_Rope", "era": 1, "factions": ["Faction_Lantern", "Faction_Owl"]}]}'),
    ('ImprovementDefinition/Improvement_Perch.json', 'sources', '{"era": null, "eras": {}, "hidden": [], "from": [
        {"kind": "population", "key": "Population_Owls", "step": 2, "factions": ["Faction_Lantern", "Faction_Owl"]}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('DistrictDefinition/District_Post.json',        'sources', '$.from[0].key', 'TechnologyDefinition/Tech_Rope.json'),
    ('DistrictDefinition/District_Post.json',        'sources', '$.from[1].key', 'TechnologyDefinition/Tech_Lens.json'),
    ('DistrictDefinition/District_Torch.json',       'sources', '$.from[0].key', 'QuestDefinition/Quest_Dark.json'),
    ('ImprovementDefinition/Improvement_Soup.json',  'sources', '$.from[0].key', 'TechnologyDefinition/Tech_Rope.json'),
    ('ImprovementDefinition/Improvement_Perch.json', 'sources', '$.from[0].key', 'PopulationDefinition/Population_Owls.json');

-- The price of a District can grow with what the player has built. Then the file has a rule in words, and no number. The settlement counts
-- the Districts with a tag. The Reed Torch has the tag of the Lamp Post, and counts as one; the Attic counts nowhere.
INSERT INTO derived_fields (path, field, value) VALUES
    ('DistrictDefinition/District_Post.json', 'productionCost', '{"type": "Production", "formula": "Price_Post",
        "words": "40 + 10 × Lamp Posts + 3 × Districts built + change to the District cost, at most 900"}'),
    ('RpnDefinition/Price_Post.json', 'ruleForm', '{"inputs": [{"property": "PostCount", "atelierWord": "Lamp Posts"},
        {"property": "DistrictCountAnyDistricts", "word": "Districts", "atelierWord": "Districts built"},
        {"property": "PostCost", "word": "Lamp Post Cost", "atelierWord": "change to the District cost"},
        {"property": "NobodyCounts", "word": "Clouds"}, {"variable": "Weather"}]}'),
    ('DistrictDefinition/District_Post.json', 'instantCosts',
        '[{"field": "MoneyInstantCostDefinition", "constant": -1, "words": "Copper: 5 × Moths"}]'),
    ('DistrictDefinition/District_Torch.json', 'productionCost', '{"type": "Production", "value": -1}'),
    ('DistrictDefinition/District_HeroDen.json', 'productionCost', '{"type": "Production", "words": "99"}'),
    ('DistrictDefinition/District_Torch.json', 'resourceCosts', '[{"resource": "Resource_Moth", "amount": 6.0}]'),
    ('ImprovementDefinition/Improvement_Soup.json', 'productionCost', '{"type": "Production", "words": "80"}'),
    ('ImprovementDefinition/Improvement_Perch.json', 'productionCost', '{"type": "Production", "words": "65"}'),
    ('ExtractorDefinition/Extractor_Honey.json', 'productionCost', '{"type": "Production", "words": "25"}'),
    ('ExtractorDefinition/Extractor_Honey.json', 'resourceCosts', '[{"resource": "Resource_Oil", "amount": 2.0}]'),
    ('DistrictDefinition/District_Post.json', 'uniqueness', '{"value": "onePerTerritory"}'),
    ('ImprovementDefinition/Improvement_Soup.json', 'uniqueness', '{"value": "onePerCity"}'),
    ('ImprovementDefinition/Improvement_Perch.json', 'uniqueness', '{"value": "onePerEmpire"}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('DistrictDefinition/District_Post.json',    'productionCost', '$.formula', 'RpnDefinition/Price_Post.json'),
    ('DistrictDefinition/District_Torch.json',   'resourceCosts', '$[0].resource', 'ExoticResourcesDefinition/Resource_Moth.json'),
    ('ExtractorDefinition/Extractor_Honey.json', 'resourceCosts', '$[0].resource', 'ResourceDefinition/Resource_Oil.json');

INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('SettlementDescriptor/Counts.json', '/Effects/0/PropertyEffects/0/TargetProperty', NULL, 'PostCount'),
    ('SettlementDescriptor/Counts.json', '/Effects/0/Path/Validations/0/serializableElementName', 'DistrictTagDescriptors/Tag_Post.json', 'Tag_Post'),
    ('SettlementDescriptor/Counts.json', '/Effects/1/PropertyEffects/0/TargetProperty', NULL, 'DistrictCountAnyDistricts'),
    ('SettlementDescriptor/Counts.json', '/Effects/1/Path/Validations/0/serializableElementName', 'Descriptor/Effect_Post.json', 'Effect_Post');

-- The Lamp Post makes the Soup Kitchen cheaper, and says so twice. The Reed Torch makes the next Reed Torch dearer.
INSERT INTO derived_fields (path, field, value) VALUES
    ('DistrictDefinition/District_Post.json', 'priceChanges', '[{"modifier": "Modifier_Soup", "ofItself": false}]'),
    ('DistrictDefinition/District_Torch.json', 'priceChanges', '[{"modifier": "Modifier_Torch", "ofItself": true, "addsUp": true,
        "operation": "add", "value": 3.0, "resources": ["Resource_Moth"]}]'),
    ('CostModifierDefinition/Modifier_Soup.json', 'tooltipLines', '[
        {"kind": "costModifier", "key": "%9", "state": "rendered", "text": "-10% Labour cost on <b>Soup Kitchen</b>"}]'),
    ('CostModifierDefinition/Modifier_Torch.json', 'tooltipLines', '[
        {"kind": "costModifier", "key": "%9", "state": "rendered", "text": "+3 Moths cost on <b>Reed Torch</b>"}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('DistrictDefinition/District_Post.json',  'priceChanges', '$[0].modifier', 'CostModifierDefinition/Modifier_Soup.json'),
    ('DistrictDefinition/District_Torch.json', 'priceChanges', '$[0].modifier', 'CostModifierDefinition/Modifier_Torch.json'),
    ('DistrictDefinition/District_Torch.json', 'priceChanges', '$[0].resources[0]', 'ExoticResourcesDefinition/Resource_Moth.json');

-- Both are Lamp Posts Districts for a line: by the tag, whose text stands under its key.
INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('DistrictDefinition/District_Post.json',    '/OwnDescriptorReferences/0/serializableElementName', 'DistrictTagDescriptors/Tag_Post.json', 'Tag_Post'),
    ('DistrictDefinition/District_Torch.json',   '/OwnDescriptorReferences/0/serializableElementName', 'DistrictTagDescriptors/Tag_Post.json', 'Tag_Post');
INSERT INTO texts (text_key, text) VALUES ('%Tag_Post', '[Flame] Lamp Posts Districts');

-- The effects. The second level of the Lamp Post gives the same once more, in the same words.
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('DistrictDefinition/District_Post.json',    '/OwnDescriptorReferences/1/serializableElementName', 'Descriptor/Effect_Post.json'),
    ('DistrictDefinition/District_Post.json',    '/OwnSynergyReferences/0/serializableElementName',    'SynergyDefinition/Synergy_Bog.json'),
    ('DistrictDefinition/District_Post.json',    '/OwnSynergyReferences/1/serializableElementName',    'SynergyDefinition/Synergy_Glare.json'),
    ('SynergyDefinition/Synergy_Bog.json',       '/Descriptor/serializableElementName',                'Descriptor/Effect_Bog.json'),
    ('DistrictDefinition/District_Torch.json',   '/OwnSynergyReferences/0/serializableElementName',    'SynergyDefinition/Synergy_Water.json'),
    ('DistrictDefinition/District_Post.json',    '/CostModifierOnSettlement/0/serializableElementName', 'CostModifierDefinition/Modifier_Soup.json'),
    ('DistrictDefinition/District_Post_2.json',  '/OwnDescriptorReferences/0/serializableElementName', 'DistrictTagDescriptors/Tag_Post_2.json'),
    ('DistrictDefinition/District_Post_2.json',  '/OwnDescriptorReferences/1/serializableElementName', 'Descriptor/Effect_Post_2.json'),
    ('DistrictDefinition/District_Post_3.json',  '/OwnDescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Post_3.json'),
    ('DistrictDefinition/District_HeroDen.json', '/VillageDescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Attic.json'),
    ('DistrictDefinition/District_Torch.json',   '/OwnDescriptorReferences/1/serializableElementName', 'DistrictTagDescriptors/Tag_Torch.json'),
    ('DistrictDefinition/District_Torch.json',   '/CostModifierOnSettlement/0/serializableElementName', 'CostModifierDefinition/Modifier_Torch.json'),
    ('ExtractorDefinition/Extractor_Honey.json', '/OwnDescriptorReferences/0/serializableElementName', 'Descriptor/Effect_Press.json');
INSERT INTO records (path, json) VALUES ('Descriptor/Effect_Bog.json',
    '{"Effects": [{"PropertyEffects": [{"TargetProperty": "SoupPerValidTile", "ToTargetOperation": 0, "ConstantStack": [{"RawValue": 2000}]}]}]}');
INSERT INTO derived_fields (path, field, value) VALUES
    ('Descriptor/Effect_Post.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "MoneyProduced", "state": "rendered", "text": "+4 [DustColored] Copper per <a=GameDistrictLevel>Level</a>"},
        {"kind": "propertyEffect", "key": "HoneyMaxStock", "state": "rendered", "text": "+10 Night Honey stock capacity on Empire"},
        {"kind": "propertyEffect", "key": "MoneyNet", "state": "rendered", "text": "-10% Labour cost on Soup Kitchen"}]'),
    ('Descriptor/Effect_Post_2.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "MoneyProduced", "state": "rendered", "text": "+4 [DustColored] Copper"}]'),
    ('Descriptor/Effect_Post_3.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "MoneyNet", "state": "rendered", "text": "<a=GameDistrictLevel>Level up</a> beside 4 things"},
        {"kind": "propertyEffect", "key": "MoneyProduced", "state": "rendered", "text": "+2 [DustColored] Copper per <a=GameDistrictLevel>Level</a>"}]'),
    ('Descriptor/Effect_Attic.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "MoneyProduced", "state": "rendered", "text": "+2 [DustColored] Copper per Moth"}]'),
    ('SynergyDefinition/Synergy_Bog.json', 'tooltipLines', '[
        {"kind": "synergyCondition", "key": "%10", "state": "rendered", "text": "for each adjacent Bog"},
        {"kind": "synergyEffect", "key": "FoodPerValidTile", "state": "rendered", "text": "+1 [FoodColored] Soup for each adjacent Bog"}]'),
    ('SynergyDefinition/Synergy_Bog.json', 'synergyConditions', '{"neighbour": {"kind": "PointOfInterest", "rule": "AnyBog", "names": []}}'),
    ('SynergyDefinition/Synergy_Bog.json', 'maxStack', '{"tiles": 6}'),
    ('SynergyDefinition/Synergy_Glare.json', 'tooltipLines', '[
        {"kind": "synergyEffect", "key": "FoodPerValidTile", "state": "rendered", "text": "-2 [FoodColored] Soup if adjacent to [Flame] Lamp Posts Districts"}]'),
    ('SynergyDefinition/Synergy_Glare.json', 'synergyConditions', '{"neighbour": {"kind": "District", "rule": null, "names": ["Tag_Post"]}}'),
    ('SynergyDefinition/Synergy_Glare.json', 'maxStack', '{"tiles": 1}'),
    ('SynergyDefinition/Synergy_Water.json', 'tooltipLines', '[
        {"kind": "synergyEffect", "key": "FoodPerValidTile", "state": "rendered", "text": "+3 [FoodColored] Soup for each adjacent Pond or Deep Pond"}]'),
    ('SynergyDefinition/Synergy_Water.json', 'synergyConditions', '{"neighbour": {"kind": "Terrain", "rule": "Authorized", "names": ["Pond", "PondDeep"]}}'),
    ('SynergyDefinition/Synergy_Water.json', 'maxStack', '{"tiles": 6}'),
    ('Descriptor/Effect_Press.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "HoneyProduced", "state": "rendered", "text": "+1 Night Honey per Level"}]');

INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('SynergyDefinition/Synergy_Glare.json', 'synergyConditions', '$.neighbour.names[0]', 'DistrictTagDescriptors/Tag_Post.json');

-- The levels of the Lamp Post. The Owl Court needs a Reed Torch beside it for the second, but the second does not say that they can have it,
-- so that the third is not sure for them either, though it is open to them. Nobody gets the fourth. The third has no name. What it tells
-- about levelling up is nothing that it gives. The first level says what the Reed Folk would need, but they never have a Lamp Post.
INSERT INTO derived_fields (path, field, value) VALUES
    ('DistrictDefinition/District_Post.json', 'levelUp', '{"next": "District_Post_2", "possible": true,
        "entries": [{"amount": 1, "neighbour": "District_Torch"}, {"amount": 3, "neighbour": null}],
        "factions": {"Faction_Lantern": 1, "Faction_Reed": 1, "Faction_Owl": 0}}'),
    ('DistrictDefinition/District_Post_2.json', 'levelUp', '{"next": "District_Post_3", "possible": true,
        "entries": [{"amount": 5, "neighbour": null}], "factions": {"Faction_Lantern": 0, "Faction_Reed": 0, "Faction_Owl": 0}}'),
    ('DistrictDefinition/District_Post_3.json', 'levelUp', '{"next": "District_Post_4", "possible": true,
        "entries": [{"amount": 7, "neighbour": null}], "factions": {"Faction_Lantern": null, "Faction_Reed": 0, "Faction_Owl": null}}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('DistrictDefinition/District_Post.json',   'levelUp', '$.next', 'DistrictDefinition/District_Post_2.json'),
    ('DistrictDefinition/District_Post.json',   'levelUp', '$.entries[0].neighbour', 'DistrictDefinition/District_Torch.json'),
    ('DistrictDefinition/District_Post_2.json', 'levelUp', '$.next', 'DistrictDefinition/District_Post_3.json'),
    ('DistrictDefinition/District_Post_3.json', 'levelUp', '$.next', 'DistrictDefinition/District_Post_4.json'),
    ('DistrictDefinition/District_Post.json',   'inheritedEffects', '$.inherited[0].descriptors[0]', 'DistrictTagDescriptors/Tag_Lit.json'),
    ('DistrictDefinition/District_Post_2.json', 'inheritedEffects', '$.inherited[0].descriptors[0]', 'DistrictTagDescriptors/Tag_Lit.json'),
    ('DistrictDefinition/District_Post_2.json', 'inheritedEffects', '$.inherited[1].descriptors[0]', 'DistrictTagDescriptors/Tag_Tall.json'),
    ('DistrictDefinition/District_Post_3.json', 'inheritedEffects', '$.inherited[1].descriptors[0]', 'DistrictTagDescriptors/Tag_Taller.json');

-- What counts as more than one neighbour: the Attic for everybody, the Lamp Post for the Lantern Guild (the Reed Folk have the trait, but no
-- Lamp Post), and the Town Hall, which has no page, for the Owl Court. The Old Hall is a leftover without a finished name.
INSERT INTO derived_fields (path, field, value) VALUES
    ('DistrictDefinition/District_HeroDen.json', 'levelUpWeight',
        '{"weight": 4, "sentence": "This <a=BattleWick>thing</a> counts as 4 things.", "byTrait": []}'),
    ('DistrictDefinition/District_Post.json', 'levelUpWeight', '{"weight": 1, "sentence": null, "byTrait": [
        {"weight": 2, "sentence": "Counts as 2 things.", "factions": ["Faction_Lantern", "Faction_Reed"]}]}'),
    ('DistrictDefinition/District_Post_2.json', 'levelUpWeight', '{"weight": 1, "sentence": null, "byTrait": [
        {"weight": 2, "sentence": "Counts as 2 things.", "factions": ["Faction_Lantern", "Faction_Reed"]}]}'),
    ('DistrictDefinition/District_Hall.json', 'recordKind', '{"kind": "district"}'),
    ('DistrictDefinition/District_Hall.json', 'visibility', '{"visibility": "internal"}'),
    ('DistrictDefinition/District_Hall.json', 'displayText', '{"title": "%District_Hall"}'),
    ('DistrictDefinition/District_Hall.json', 'factionGate', '{"factions": {"Faction_Lantern": true, "Faction_Reed": true, "Faction_Owl": true}}'),
    ('DistrictDefinition/District_Hall.json', 'levelUpWeight', '{"weight": 1, "sentence": null, "byTrait": [
        {"weight": 2, "sentence": "Counts as 2 things.", "factions": ["Faction_Owl"]}]}'),
    ('DistrictDefinition/District_OldHall.json', 'recordKind', '{"kind": "district"}'),
    ('DistrictDefinition/District_OldHall.json', 'visibility', '{"visibility": "internal"}'),
    ('DistrictDefinition/District_OldHall.json', 'displayText', '{"title": "%District_OldHall"}'),
    ('DistrictDefinition/District_OldHall.json', 'levelUpWeight', '{"weight": 9, "sentence": "Counts as 9 things.", "byTrait": []}');
INSERT INTO edges (from_path, json_pointer, to_key) VALUES
    ('StaticDataTooltipDefinition_Game/GameDistrictLevel.json', '/references/RefIds/0/data/Title', '%LevelTermTitle');
INSERT INTO texts (text_key, text) VALUES ('%LevelTermTitle', 'Level'), ('%District_Hall', 'Town Hall'), ('%District_OldHall', '[TBD] Old Hall');

-- Where the Lamp Post stands: in the game's words, in Atelier's, by a rule without words, and by one that asks nothing. Nobody builds the
-- Attic from a City, so that nobody pays its price.
INSERT INTO derived_fields (path, field, value) VALUES
    ('DistrictDefinition/District_HeroDen.json', 'placement', '[
        {"condition": "settlement", "values": [], "rule": "allowed", "sentence": null, "words": "Not built from a city."}]'),
    ('DistrictDefinition/District_Post.json', 'placement', '[
        {"condition": "settlement", "values": ["City"], "rule": "required", "sentence": "Beside a <a=BattleWick>wick</a>", "words": null},
        {"rule": "forbidden", "sentence": null, "words": "Not in a Bog."},
        {"rule": "required", "sentence": null, "words": null},
        {"rule": "none", "sentence": null, "words": null}]');

INSERT INTO derived_fields (path, field, value) VALUES
    ('ImprovementDefinition/Improvement_Perch.json', 'gives', '[{"list": "SimulationEventEffects", "effects": [
        {"effect": "SimulationEventEffectNarrativeSpawner_SpawnArmy", "armyOf": "player", "amount": {"value": 1}, "records": [{"key": "Unit_Drifter"}, {"key": "Unit_Drifter"}]}]}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('ImprovementDefinition/Improvement_Perch.json', 'gives', '$[0].effects[0].records[0].key', 'UnitDefinition_Common/Unit_Drifter.json'),
    ('ImprovementDefinition/Improvement_Perch.json', 'gives', '$[0].effects[0].records[1].key', 'UnitDefinition_Common/Unit_Drifter.json');

-- The Soup Kitchen of the Reed Folk uses the title of the common one.
INSERT INTO derived_fields (path, field, value) VALUES
    ('ImprovementDefinition/Improvement_Reed_Soup.json', 'recordKind', '{"kind": "improvement"}'),
    ('ImprovementDefinition/Improvement_Reed_Soup.json', 'visibility', '{"visibility": "public"}'),
    ('ImprovementDefinition/Improvement_Reed_Soup.json', 'displayText', '{"title": "%ImprovementDefinition/Improvement_Soup.json title"}'),
    ('ImprovementDefinition/Improvement_Reed_Soup.json', 'factionGate', '{"factions": {"Faction_Lantern": false, "Faction_Reed": true, "Faction_Owl": false}}'),
    ('ImprovementDefinition/Improvement_Reed_Soup.json', 'sources', '{"era": 1, "eras": {"Faction_Reed": 1}, "from": [], "hidden": []}'),
    ('ImprovementDefinition/Improvement_Reed_Soup.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "FoodProduced", "state": "rendered", "text": "+15% [FoodColored] Soup in this City"},
        {"kind": "propertyEffect", "key": "MoneyProduced", "state": "rendered", "text": "+2 [DustColored] Copper on Reed Torch"},
        {"kind": "propertyEffect", "key": "HoneyNet", "state": "rendered", "text": "+1 Night Honey on Empire"},
        {"kind": "costModifier", "key": "%9", "state": "rendered", "text": "-15% [DustColored] Copper cost on [Flame] Lamp Posts Districts"}]');

-- The resources. Lamp Oil has a booster in the file that no player can use, and no price. No market has Moths.
INSERT INTO derived_fields (path, field, value) VALUES
    ('ResourceDefinition/Resource_Oil.json',         'resource', '{"kind": "Strategic", "slot": 0, "allowBooster": false}'),
    ('ResourceDefinition/Resource_Honey.json',       'resource', '{"kind": "Luxury", "slot": 10, "allowBooster": true}'),
    ('ExoticResourcesDefinition/Resource_Moth.json', 'resource', '{"kind": "Exotic", "slot": 26, "allowBooster": false}'),
    ('ResourceDefinition/Resource_Honey.json', 'marketPrice', '{"first": 50, "least": 22, "base": 25, "perBought": 2, "turns": 7}'),
    ('Descriptor/Tag_Empire.json', 'basePrices', '[
        {"price": "ferry", "words": "A ferry costs 3 Copper."},
        {"price": "marketBuying", "words": "You buy at 2 times the price.", "numbers": {"times": 2, "least": 1}},
        {"price": "marketSelling", "words": "You sell at 0.25 times the price.", "numbers": {"times": 0.25, "most": 1}},
        {"price": "resourceBooster", "words": "A booster costs 4 of its resource and lasts 6 Turns.",
            "numbers": {"perCity": 4, "leastCities": 2, "perOtherTerritory": 5, "turns": 6}, "gameSpeed": "HoneyCost"}]');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('ResourceDefinition/Resource_Honey.json', '/BoosterEffect/serializableElementName', 'Descriptor/Effect_Supper.json'),
    ('ExtractorDefinition/Extractor_Honey.json', '/PointOfInterestPrerequisite/serializablePointOfInterestNames/0', 'DepositDefinition/Deposit_Honey.json'),
    ('DepositDefinition/Deposit_Honey.json', '/ResourceDefinitionReference/serializableElementName', 'ResourceDefinition/Resource_Honey.json');

-- Copies that the game has dropped. Their names are still there: of a District, of a level and of an improvement. The export has no kind for
-- the higher Attic.
CREATE TEMP TABLE dropped (path TEXT, kind TEXT, title TEXT);
INSERT INTO dropped VALUES
    ('DistrictDefinition/District_OldPost.json',        'district',    'Lamp Post'),
    ('DistrictDefinition/District_OldTallPost.json',    'district',    'Tall Lamp Post'),
    ('DistrictDefinition/District_Tier2_HeroDen.json',  'other',       'Attic'),
    ('ImprovementDefinition/Improvement_OldPerch.json', 'improvement', 'Long Perch');
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM dropped;
INSERT INTO derived_fields (path, field, value) SELECT path, 'recordKind', json_object('kind', kind) FROM dropped;
INSERT INTO derived_fields (path, field, value) SELECT path, 'visibility', '{"visibility": "internal"}' FROM dropped;
INSERT INTO derived_fields (path, field, value) SELECT path, 'displayText', json_object('title', '%' || path || ' title') FROM dropped;
