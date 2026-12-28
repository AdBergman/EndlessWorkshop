-- Heroes, their skills and their equipment. The names stand here and not in things.sql, whose table does not exist yet when this file is read.
CREATE TEMP TABLE hero_thing (path TEXT, kind TEXT, title TEXT, description TEXT, lore TEXT, mapper TEXT);
INSERT INTO hero_thing VALUES
    ('UnitAbility/Ability_Swing.json', 'ability', 'Lantern Swing',  NULL, NULL, 'UIMapper/Ability_Swing.json'),
    ('UnitAbility/Ability_Glare.json', 'ability', 'Blinding Glare', NULL, NULL, 'UIMapper/Ability_Glare.json');
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM hero_thing;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' description', description FROM hero_thing WHERE description IS NOT NULL;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' lore', lore FROM hero_thing WHERE lore IS NOT NULL;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'recordKind', json_object('kind', kind) FROM hero_thing
    UNION ALL SELECT path, 'visibility', '{"visibility": "public"}' FROM hero_thing
    UNION ALL SELECT path, 'displayText', json_object('title', '%' || path || ' title', 'description', '%' || path || ' description',
        'lore', '%' || path || ' lore', 'mapper', mapper) FROM hero_thing;

-- Two tooltips that do not say what happens. In the first the game shows {0}, and the lines behind it say the parts of that amount as if
-- they were for the hero. In the second the amounts are wrong.
INSERT INTO derived_fields (path, field, value) VALUES
    ('UIMapper/Ability_Swing.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%11", "state": "rendered", "text": "When swinging:"},
        {"kind": "mapperLine", "key": "%12", "state": "unrendered", "text": "[DoubleArrow] Gives {0} [Flame] Flames to everybody near"},
        {"kind": "mapperLine", "key": "%13", "state": "rendered", "text": "[DoubleArrow] Gains 2 extra [Flame] Flames per Patience"},
        {"kind": "mapperLine", "key": "%14", "state": "rendered", "text": "[DoubleArrow] Gains 1 extra [Flame] Flames per Wit"},
        {"kind": "mapperLine", "key": "%15", "state": "rendered", "text": "[DoubleArrow] Works once per Night"}]'),
    ('UnitAbility/Ability_Swing.json', 'tooltipAmounts', '{"compared": 0, "differs": [], "holes": [
        {"line": 1, "words": "Gives Flames to everybody near: 2 per Patience + 1 per Wit", "value": "2 per Patience + 1 per Wit"}]}'),
    ('UIMapper/Ability_Glare.json', 'tooltipLines', '[
        {"kind": "mapperLine", "key": "%16", "state": "rendered", "text": "When looked at:"},
        {"kind": "mapperLine", "key": "%17", "state": "rendered", "text": "[DoubleArrow] Takes 3 extra [ColoredCoin] Copper per Patience"},
        {"kind": "mapperLine", "key": "%18", "state": "rendered", "text": "[DoubleArrow] Takes 1 extra [ColoredCoin] Copper per Wit"},
        {"kind": "mapperLine", "key": "%19", "state": "rendered", "text": "[DoubleArrow] Ignores hats"}]'),
    ('UnitAbility/Ability_Glare.json', 'tooltipAmounts', '{"compared": 3, "differs": [
        {"line": 2, "says": "1 per Wit", "effects": ["3 per Patience + 2 per Wit"]},
        {"line": 3, "says": "hats do not help", "effects": ["Hats help"]}]}');
