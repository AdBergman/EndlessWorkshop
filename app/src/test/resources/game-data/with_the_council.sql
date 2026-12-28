-- Who has an effect in the Council without a page of their own: Notables whom the game makes up, and a Hero of a quest. Pike has a page.
INSERT INTO derived_fields (path, field, value) VALUES
    ('CouncilorEffectDefinitions/Council_Candle.json', 'councilorSources', '{"state": "found", "random": [
        {"pool": 4, "era": "Era2", "comparison": "This Era or later", "weight": 1, "effects": 3, "factions": {
            "empireTrait": "Affinity_Owl", "empireHas": false, "notableAffinity": "Affinity_Owl", "notableHas": false, "needs": "either"}}],
        "heroes": [], "elders": [], "notables": ["Notable_Candle"]}'),
    ('CouncilorEffectDefinitions/Council_Oil.json', 'councilorSources', '{"state": "found", "random": [
        {"pool": 5, "era": "Era1", "comparison": "This Era or later", "weight": 1, "effects": 1, "factions": {
            "empireTrait": "Affinity_Owl", "empireHas": true, "notableAffinity": "Affinity_Owl", "notableHas": true, "needs": "both"}},
        {"pool": 6, "era": "Era3", "comparison": "This Era or later", "weight": 1, "effects": 1}],
        "heroes": ["Hero_Pike", "Hero_Slipper"], "elders": [], "notables": []}'),
    ('HeroDefinition_Quest/Hero_Slipper.json', 'sources', '{"state": "found", "era": null, "from": [
        {"kind": "quest", "key": "Quest_Dark", "choice": "A", "when": "completion"},
        {"kind": "quest", "key": "Quest_Dark", "choice": "A", "when": "completion"}], "hidden": []}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('CouncilorEffectDefinitions/Council_Candle.json', 'councilorSources', '$.random[0].era', 'EraDefinition/Era2.json'),
    ('CouncilorEffectDefinitions/Council_Candle.json', 'councilorSources', '$.random[0].factions.empireTrait', 'FactionAffinity/Affinity_Owl.json'),
    ('CouncilorEffectDefinitions/Council_Candle.json', 'councilorSources', '$.random[0].factions.notableAffinity', 'FactionAffinity/Affinity_Owl.json'),
    ('CouncilorEffectDefinitions/Council_Oil.json', 'councilorSources', '$.random[0].era', 'EraDefinition/Era1.json'),
    ('CouncilorEffectDefinitions/Council_Oil.json', 'councilorSources', '$.random[0].factions.empireTrait', 'FactionAffinity/Affinity_Owl.json'),
    ('CouncilorEffectDefinitions/Council_Oil.json', 'councilorSources', '$.random[0].factions.notableAffinity', 'FactionAffinity/Affinity_Owl.json'),
    ('CouncilorEffectDefinitions/Council_Oil.json', 'councilorSources', '$.random[1].era', 'EraDefinition/Era3.json'),
    ('CouncilorEffectDefinitions/Council_Oil.json', 'councilorSources', '$.heroes[0]', 'HeroDefinition_World/Hero_Pike.json'),
    ('CouncilorEffectDefinitions/Council_Oil.json', 'councilorSources', '$.heroes[1]', 'HeroDefinition_Quest/Hero_Slipper.json'),
    ('HeroDefinition_Quest/Hero_Slipper.json', 'sources', '$.from[0].key', 'QuestDefinition/Quest_Dark.json'),
    ('HeroDefinition_Quest/Hero_Slipper.json', 'sources', '$.from[1].key', 'QuestDefinition/Quest_Dark.json');
