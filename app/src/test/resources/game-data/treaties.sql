-- Three treaties: one with every rule, one that ends it, and one that anybody can have at any time.
CREATE TEMP TABLE treaty (path TEXT, title TEXT, description TEXT, price TEXT, terms TEXT, forbidden TEXT);
INSERT INTO treaty VALUES
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'Lamp Loan', 'You lend a <a=GameDust>lamp</a>. You hope.',
        '{"words": "It is free. Cancelling it costs 3 Influence."}',
        '{"words": "Only if you have researched Lamp Lighting.", "conditions": [{"type": "technology"}], "ends": [], "endsWords": null}',
        '{"relations": ["War"], "words": "Not while at war."}'),
    ('DiplomaticStateChangeTreatyDefinition/Treaty_Cold_Porridge.json', 'Cold Porridge', 'Served without a word.',
        '{"words": "It costs 7 Influence. It cannot be cancelled."}',
        '{"words": null, "conditions": [], "ends": ["Treaty_Lamp_Loan"], "endsWords": "Proposing it ends your Lamp Loan with the same empire."}',
        '{"relations": ["War", "Truce"], "words": "Not while at war or in a truce."}'),
    ('TreatyDefinition/Treaty_Polite_Nod.json', 'Polite Nod', 'Nobody has to stop walking.',
        '{"words": "It is free. Cancelling it is free."}',
        '{"words": null, "conditions": [], "ends": [], "endsWords": null}',
        '{"relations": [], "words": null}');
INSERT INTO texts (text_key, text) SELECT '%' || path || ' title', title FROM treaty;
INSERT INTO texts (text_key, text) SELECT '%' || path || ' description', description FROM treaty;
INSERT INTO derived_fields (path, field, value)
    SELECT path, 'recordKind', '{"kind": "treaty"}' FROM treaty
    UNION ALL SELECT path, 'visibility', '{"visibility": "public"}' FROM treaty
    UNION ALL SELECT path, 'displayText', json_object('title', '%' || path || ' title', 'description', '%' || path || ' description') FROM treaty
    UNION ALL SELECT path, 'treatyPrice', price FROM treaty
    UNION ALL SELECT path, 'treatyTerms', terms FROM treaty
    UNION ALL SELECT path, 'forbiddenRelations', forbidden FROM treaty;
INSERT INTO derived_fields (path, field, value) VALUES
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "LampVision", "state": "rendered", "text": "+2 Vision on the lamp"}]');
