-- Four treaties: one with many rules, one that ends it, one that anybody can have at any time, and one that ends a war.
CREATE TEMP TABLE treaty (path TEXT, title TEXT, description TEXT, record TEXT, price TEXT, terms TEXT, forbidden TEXT);
INSERT INTO treaty VALUES
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'Lamp Loan', 'You lend a <a=GameDust>lamp</a>. You hope.',
        '{"IsBilateral": true, "IsTemporary": true, "Duration": 12}',
        '{"words": "It is free. Cancelling it costs 3 Influence.", "canCancel": true,
            "use": {"base": 0, "perOpinion": 0, "lowest": 0, "highest": 0, "changes": []},
            "cancel": {"base": 3, "perOpinion": 0.25, "lowest": 1, "highest": 28, "most": 90, "changes": [{"type": "night", "plain": "twice as much at night"}]}}',
        '{"words": "Only if you have researched Lamp Lighting.", "eitherWay": true, "ends": [], "endsWords": null, "conditions": [
            {"type": "technology", "side": "proposer", "plain": "you have researched Lamp Lighting", "absent": false},
            {"type": "trait", "side": "other", "plain": "the other empire does not have the trait Stare", "absent": true,
                "factions": ["Faction_Owl"], "givenBy": []}],
            "orElse": [{"type": "trait", "side": "proposer", "plain": "you have the trait Sweet Talk", "absent": false, "factions": [], "givenBy": [
                {"kind": "technology", "era": 3, "factions": ["Faction_Lantern"]}, {"kind": "quest", "factions": ["Faction_Reed"]}]}]}',
        '{"relations": ["War"], "words": "Not while at war."}'),
    ('DiplomaticStateChangeTreatyDefinition/Treaty_Cold_Porridge.json', 'Cold Porridge', 'Served without a word.',
        '{"IsBilateral": false, "IsTemporary": false, "Duration": 0}',
        '{"words": "It costs 7 Influence. It cannot be cancelled.", "canCancel": false, "cancel": null,
            "use": {"base": 7, "perOpinion": 0, "lowest": 7, "highest": 7, "changes": []}}',
        '{"words": null, "eitherWay": false, "conditions": [], "orElse": [], "ends": ["Treaty_Lamp_Loan"],
            "endsWords": "Proposing it ends your Lamp Loan with the same empire."}',
        '{"relations": ["War", "Truce"], "words": "Not while at war or in a truce."}'),
    ('TreatyDefinition/Treaty_Polite_Nod.json', 'Polite Nod', 'Nobody has to stop walking.',
        '{"IsBilateral": false, "IsTemporary": false, "Duration": 6}',
        '{"words": "It is free. Cancelling it is free.", "canCancel": true,
            "use": {"base": 0, "perOpinion": 0, "lowest": 0, "highest": 0, "changes": []},
            "cancel": {"base": 0, "perOpinion": 0, "lowest": 0, "highest": 0, "changes": []}}',
        '{"words": null, "eitherWay": false, "conditions": [], "orElse": [], "ends": [], "endsWords": null}',
        '{"relations": [], "words": null}'),
    -- Its rule forbids it in a truce, and its price has a word about one.
    ('DiplomaticStateChangeTreatyDefinition/Treaty_Loud_Bell.json', 'Loud Bell', 'Everybody stops to listen.',
        '{"IsBilateral": true, "IsTemporary": false, "Duration": 0, "TargetDiplomaticState": 7}',
        '{"words": "It costs 40 Influence.", "canCancel": false, "cancel": null,
            "use": {"base": 40, "perOpinion": 0.5, "lowest": 0, "highest": 90, "most": 90, "changes": [
                {"type": "truce", "plain": "twice as much during a truce"},
                {"type": "trait", "plain": "half as much if you have the trait Stare"}]}}',
        '{"words": "Only if ...", "eitherWay": false, "orElse": [], "ends": [], "endsWords": null, "conditions": [
            {"type": "publicOpinion", "side": "proposer", "plain": "your public opinion about the other empire is not Frosty", "absent": true},
            {"type": "warScore", "side": "proposer", "plain": "you lead the war score by some share", "absent": false}]}',
        '{"relations": ["Peace", "Truce"], "words": "Not while at peace or in a truce."}');
INSERT INTO records (path, json) VALUES
    ('DiplomacySettingsDefinitionCollection/Settings.json', '{"TruceDuration": 4}'),
    ('PublicOpinionStateDefinitionCollection/Opinion_Frosty.json', '{"RangeMin": -100, "RangeMax": -30, "RangeMaxType": 1}'),
    ('PublicOpinionStateDefinitionCollection/Opinion_Warm.json', '{"RangeMin": -30, "RangeMax": 100, "RangeMaxType": 0}');
INSERT INTO records (path, json) SELECT path, record FROM treaty;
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
        {"kind": "costModifier", "key": "%LampModifier", "state": "rendered", "text": "Cold Porridge Cost Modifier"},
        {"kind": "propertyEffect", "key": "LampVision", "state": "rendered", "text": "+2 Vision on the lamp"}]'),
    ('TreatyDefinition/Treaty_Polite_Nod.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "NodBonus", "state": "rendered", "text": "+2 Polite Nod per nod"}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'treatyTerms', '$.conditions[0].records[0]', 'TechnologyDefinition/Tech_Lens.json'),
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'treatyTerms', '$.conditions[1].records[0]', 'FactionTrait/Trait_Owl_Stare.json'),
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'treatyTerms', '$.orElse[0].records[0]', 'FactionTrait/Trait_Reed_Flattery.json'),
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'treatyTerms', '$.orElse[0].givenBy[0].key', 'TechnologyDefinition/Tech_Mirror.json'),
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'treatyTerms', '$.orElse[0].givenBy[1].key', 'QuestDefinition/Side_Reed_1.json'),
    ('DiplomaticStateChangeTreatyDefinition/Treaty_Cold_Porridge.json', 'treatyTerms', '$.ends[0]', 'TreatyDefinition/Treaty_Lamp_Loan.json'),
    ('DiplomaticStateChangeTreatyDefinition/Treaty_Loud_Bell.json', 'treatyTerms', '$.conditions[0].records[0]',
        'PublicOpinionStateDefinitionCollection/Opinion_Frosty.json'),
    ('DiplomaticStateChangeTreatyDefinition/Treaty_Loud_Bell.json', 'treatyPrice', '$.use.changes[1].records[0]', 'FactionTrait/Trait_Owl_Stare.json');
