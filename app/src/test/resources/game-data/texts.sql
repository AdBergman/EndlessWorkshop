-- How the game writes an icon, and what a page writes for it.
INSERT INTO tokens (token, print, word, forms) VALUES
    ('Flame', 'word', 'Flame', '["Flame", "Flames"]'),
    ('ColoredCoin', 'word', 'Copper', '["Copper", "Coppers"]'),
    ('DustColored', 'word', 'Copper', '["Copper", "Coppers"]'),
    ('FoodColored', 'word', 'Soup', '["Soup", "Soups"]'),
    ('DoubleArrow', 'nothing', NULL, '[]'),
    ('Hum', 'asWritten', NULL, '[]'),
    ('TBD', 'internal', NULL, '[]');

-- The glossary, which texts link to. GameIndustry and GameDust are also the currencies of the prices.
INSERT INTO edges (from_path, json_pointer, to_key) VALUES
    ('StaticDataTooltipDefinition_Game/GameIndustry.json', '/references/RefIds/0/data/Title', '%IndustryTitle'),
    ('StaticDataTooltipDefinition_Game/GameDust.json', '/references/RefIds/0/data/Title', '%DustTitle'),
    ('StaticDataTooltipDefinition_Game/GameDust.json', '/references/RefIds/0/data/Description', '%DustDescription'),
    ('StaticDataTooltipDefinition_Battle/BattleWick.json', '/references/RefIds/0/data/Title', '%WickTermTitle'),
    ('StaticDataTooltipDefinition_Battle/BattleWick.json', '/references/RefIds/0/data/Description', '%WickTermDescription'),
    ('StaticDataTooltipDefinition_Battle/BattleCriticalStrike.json', '/references/RefIds/0/data/Title', '%FlashTermTitle'),
    ('StaticDataTooltipDefinition_Battle/BattleCriticalStrike.json', '/references/RefIds/0/data/Description', '%FlashTermDescription'),
    ('StaticDataTooltipDefinition_Game/GameFog.json', '/references/RefIds/0/data/Title', '%FogTitle');
INSERT INTO texts (text_key, text, unfinished) VALUES
    ('%IndustryTitle', 'Labour', 0),
    ('%DustTitle', 'Copper', 0),
    ('%DustDescription', 'Swept up by every <a=BattleWick>wick</a>.', 0),
    ('%WickTermTitle', 'Wick', 0),
    ('%WickTermDescription', '<b>Burns</b> for [Flame] <i>flames</i>.
Never in <a=GameFog>fog</a>.', 0),
    ('%FlashTermTitle', 'Flash', 0),
    ('%FlashTermDescription', 'Is brighter: 140% of the most light it can give.', 0),
    ('%FogTitle', '[TBD] Fog', 1);
