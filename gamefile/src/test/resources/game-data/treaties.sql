-- Four treaties: one with many rules, one that ends it, one that anybody can have at any time, and one that ends a war. Three of them have the
-- keys of the game, because the site knows by these what a Compliment and a war without a reason do to public opinion, and what the game also calls one.
CREATE TEMP TABLE treaty (path TEXT, title TEXT, description TEXT, record TEXT, price TEXT, terms TEXT, forbidden TEXT);
INSERT INTO treaty VALUES
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'Lamp Loan', 'You lend a <a=GameDust>lamp</a>. You hope.',
        '{"IsBilateral": true, "IsTemporary": true, "IsInstant": false, "Duration": 12}',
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
    ('DiplomaticStateChangeTreatyDefinition/Declaration_UnjustifiedWar.json', 'Cold Porridge', 'Served without a word.',
        '{"IsBilateral": false, "IsTemporary": false, "IsInstant": false, "Duration": 6}',
        '{"words": "It costs 7 Influence. It cannot be cancelled.", "canCancel": false, "cancel": null,
            "use": {"base": 7, "perOpinion": 0, "lowest": 7, "highest": 7, "changes": []}}',
        '{"words": null, "eitherWay": false, "conditions": [], "orElse": [], "ends": ["Treaty_Lamp_Loan"],
            "endsWords": "Proposing it ends your Lamp Loan with the same empire."}',
        '{"relations": ["War", "Truce"], "words": "Not while at war or in a truce."}'),
    ('TreatyDefinition/Declaration_Compliment.json', 'Polite Nod', 'Nobody has to stop walking.',
        '{"IsBilateral": false, "IsTemporary": true, "IsInstant": true, "Duration": 5}',
        '{"words": "It is free. Cancelling it is free.", "canCancel": true,
            "use": {"base": 0, "perOpinion": 0, "lowest": 0, "highest": 0, "changes": []},
            "cancel": {"base": 0, "perOpinion": 0, "lowest": 0, "highest": 0, "changes": []}}',
        '{"words": null, "eitherWay": false, "conditions": [], "orElse": [], "ends": [], "endsWords": null}',
        '{"relations": [], "words": null}'),
    -- Its rule forbids it in a truce, and its price has a word about one.
    ('DiplomaticStateChangeTreatyDefinition/Treaty_JointMilitary.json', 'Loud Bell', 'Everybody stops to listen.',
        '{"IsBilateral": true, "IsTemporary": false, "IsInstant": false, "Duration": 0, "TargetDiplomaticState": 7}',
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
    ('TreatyDefinition/Declaration_Compliment.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "NodBonus", "state": "rendered", "text": "+2 Polite Nod per nod"}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'treatyTerms', '$.conditions[0].records[0]', 'TechnologyDefinition/Tech_Lens.json'),
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'treatyTerms', '$.conditions[1].records[0]', 'FactionTrait/Trait_Owl_Stare.json'),
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'treatyTerms', '$.orElse[0].records[0]', 'FactionTrait/Trait_Reed_Flattery.json'),
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'treatyTerms', '$.orElse[0].givenBy[0].key', 'TechnologyDefinition/Tech_Mirror.json'),
    ('TreatyDefinition/Treaty_Lamp_Loan.json', 'treatyTerms', '$.orElse[0].givenBy[1].key', 'QuestDefinition/Side_Reed_1.json'),
    ('DiplomaticStateChangeTreatyDefinition/Declaration_UnjustifiedWar.json', 'treatyTerms', '$.ends[0]', 'TreatyDefinition/Treaty_Lamp_Loan.json'),
    ('DiplomaticStateChangeTreatyDefinition/Treaty_JointMilitary.json', 'treatyTerms', '$.conditions[0].records[0]',
        'PublicOpinionStateDefinitionCollection/Opinion_Frosty.json'),
    ('DiplomaticStateChangeTreatyDefinition/Treaty_JointMilitary.json', 'treatyPrice', '$.use.changes[1].records[0]', 'FactionTrait/Trait_Owl_Stare.json');

-- What the Loud Bell brings for Coral. It passes through a number of the relation between the two empires, or goes to one of them at once.
INSERT INTO records (path, json) VALUES
    ('TreatyDescriptorDefinition/Effect_Echo.json', '{"Effects": [
        {"Path": {"PropertyToFollow": []}, "PropertyEffects": [{"TargetProperty": "EchoBonus", "ToTargetOperation": 0, "RpnOperationStack": [10, 8, 2],
            "ConstantStack": [{"RawValue": 1500}], "PropertyLocalName": ["CoralExploitedByNonAspectCount"]}]},
        {"Path": {"PropertyToFollow": []}, "PropertyEffects": [{"TargetProperty": "EchoBonus", "ToTargetOperation": 4, "RpnOperationStack": [8],
            "ConstantStack": [], "PropertyLocalName": ["EchoModifier"]}]}]}'),
    ('TreatyDescriptorDefinition/Effect_Headache.json', '{"Effects": [
        {"Path": {"PropertyToFollow": ["MyEmpire"]}, "PropertyEffects": [{"TargetProperty": "InfluenceNet", "ToTargetOperation": 1,
            "RpnOperationStack": [10, 9, 2], "ConstantStack": [{"RawValue": 3000}], "PropertyLocalName": ["CoralExploitedByNonAspectCount"]}]}]}'),
    ('DiplomacyDescriptor/Effect_Between_Two.json', '{"Effects": [
        {"Path": {"PropertyToFollow": ["MyEmpire"]}, "PropertyEffects": [{"TargetProperty": "MoneyNet", "ToTargetOperation": 0,
            "RpnOperationStack": [8], "ConstantStack": [], "PropertyLocalName": ["EchoBonus"]}]}]}'),
    ('FactionTraitDescriptors/Effect_Loud_Voice.json', '{"Effects": [
        {"Path": {"PropertyToFollow": []}, "PropertyEffects": [{"TargetProperty": "EchoModifier", "ToTargetOperation": 0, "RpnOperationStack": [],
            "ConstantStack": [{"RawValue": 500}], "PropertyLocalName": []}]}]}');
INSERT INTO derived_fields (path, field, value) VALUES
    ('DiplomaticStateChangeTreatyDefinition/Treaty_JointMilitary.json', 'gives', '[
        {"list": "InitiatorSimulationEventEffects", "effects": [{"effect": "SimulationEventEffect_ApplyDescriptor", "shown": true}]},
        {"list": "OtherSimulationEventEffects", "effects": [{"effect": "SimulationEventEffect_ApplyDescriptor", "shown": true}]}]'),
    ('TreatyDescriptorDefinition/Effect_Echo.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "EchoBonus", "state": "rendered", "text": "+1.5 Loud Bell per Coral"}]'),
    ('DiplomacyDescriptor/Effect_Between_Two.json', 'basePrices', '[
        {"price": "surrender", "currency": "Dust", "words": "Whoever gives up pays for the ropes.",
            "numbers": {"base": 60, "perPoint": 4, "tidefallsPlus": 1, "most": 900}}]');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('DiplomaticStateChangeTreatyDefinition/Treaty_JointMilitary.json', 'gives', '$[0].effects[0].records[0].key',
        'TreatyDescriptorDefinition/Effect_Echo.json'),
    ('DiplomaticStateChangeTreatyDefinition/Treaty_JointMilitary.json', 'gives', '$[1].effects[0].records[0].key',
        'TreatyDescriptorDefinition/Effect_Headache.json');
INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('PropertyMapperCollection/MoneyNet.json',     '/Localization', NULL, '%MoneyNet'),
    ('PropertyMapperCollection/InfluenceNet.json', '/Localization', NULL, '%InfluenceNet'),
    ('FactionTrait/Trait_Reed_Flattery.json', '/serializationData/SerializationNodes/9/Data', 'FactionTraitDescriptors/Effect_Loud_Voice.json', NULL);
INSERT INTO texts (text_key, text) VALUES
    ('%MoneyNet', 'Dust'),
    ('%InfluenceNet', 'Influence');

-- What the treaties do to public opinion: by themselves, when two have signed them, or when the game sees what happened.
CREATE TEMP TABLE opinion (name TEXT, change INTEGER, turns INTEGER);
INSERT INTO opinion VALUES ('Spoon', -60, 9), ('Spoon_Seen', -25, 11), ('Nod_Taken_Back', -5, 9), ('Loan', 7, 10), ('Nod_1', 4, 5), ('Nod_3', 8, 5);
INSERT INTO derived_fields (path, field, value)
    SELECT 'PublicOpinionStatusDefinition/' || name || '.json', 'statusDuration', json_object('turns', turns, 'mode', 'finite') FROM opinion;
INSERT INTO records (path, json)
    SELECT 'PublicOpinionDescriptor/' || name || '.json', json_object('Effects', json_array(json_object('PropertyEffects', json_array(json_object(
        'TargetProperty', iif(change < 0, 'PublicOpinionOfOtherLoss', 'PublicOpinionOfOtherGain'),
        'ConstantStack', json_array(json_object('RawValue', change * 1000))))))) FROM opinion;
INSERT INTO edges (from_path, json_pointer, to_path)
    SELECT 'PublicOpinionStatusDefinition/' || name || '.json', '/Descriptor/serializableElementName', 'PublicOpinionDescriptor/' || name || '.json'
    FROM opinion;
INSERT INTO records (path, json) VALUES
    ('PublicOpinionEffectEventDefinition/Someone_Nodded.json', '{"StatusFromValues": [{"Value": 1}, {"Value": 3}],
        "Event": "Amplitude.Mercury.Simulation.SimulationEvent_ComplimentSent, Amplitude.Mercury.Firstpass"}'),
    ('PublicOpinionEffectEventDefinition/Someone_Served.json',
        '{"Event": "Amplitude.Mercury.Simulation.SimulationEvent_UnjustifiedWarStarted, Amplitude.Mercury.Firstpass"}');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('DiplomaticStateChangeTreatyDefinition/Declaration_UnjustifiedWar.json', '/OtherAcceptedTreatyStatus/0/serializableElementName',
        'PublicOpinionStatusDefinition/Spoon.json'),
    ('TreatyDefinition/Declaration_Compliment.json', '/OtherCancelledTreatyStatus/0/serializableElementName',
        'PublicOpinionStatusDefinition/Nod_Taken_Back.json'),
    ('PublicOpinionEffectEventDefinition/Someone_Served.json', '/serializationData/SerializationNodes/6/Data',
        'PublicOpinionStatusDefinition/Spoon_Seen.json'),
    ('PublicOpinionEffectEventDefinition/Someone_Nodded.json', '/StatusFromValues/0/StatusToApply/serializableElementName',
        'PublicOpinionStatusDefinition/Nod_1.json'),
    ('PublicOpinionEffectEventDefinition/Someone_Nodded.json', '/StatusFromValues/1/StatusToApply/serializableElementName',
        'PublicOpinionStatusDefinition/Nod_3.json'),
    ('PublicOpinionEffectEventDefinition/Two_Signed.json', '/serializationData/SerializationNodes/2/Data', 'TreatyDefinition/Treaty_Lamp_Loan.json'),
    ('PublicOpinionEffectEventDefinition/Two_Signed.json', '/serializationData/SerializationNodes/4/Data', 'PublicOpinionStatusDefinition/Loan.json'),
    ('PublicOpinionEffectEventDefinition/Two_Signed.json', '/serializationData/SerializationNodes/7/Data', 'PublicOpinionStatusDefinition/Loan.json');

-- Who gets them cheaper. The last one is for a treaty that the site does not show, and nobody has the one before it.
INSERT INTO derived_fields (path, field, value) VALUES
    ('DiplomacyCostModifierDefinition/Modifier_Wide_Awake.json', 'costModifier',
        '{"kind": "diplomatic", "costType": "Influence", "operation": "multiply", "value": 0.8, "target": {"type": "AllTreaties", "names": []}}'),
    ('DiplomacyCostModifierDefinition/Modifier_Porridge.json', 'costModifier', '{"kind": "diplomatic", "costType": "Influence",
        "operation": "multiply", "value": 0, "target": {"type": "SpecifiedTreaties", "names": ["Declaration_UnjustifiedWar", "Treaty_Gone"]}}'),
    ('DiplomacyCostModifierDefinition/Modifier_Nobody.json', 'costModifier',
        '{"kind": "diplomatic", "costType": "Influence", "operation": "multiply", "value": 0.1, "target": {"type": "AllTreaties", "names": []}}'),
    ('DiplomacyCostModifierDefinition/Modifier_Gone.json', 'costModifier', '{"kind": "diplomatic", "costType": "Influence",
        "operation": "multiply", "value": 0.2, "target": {"type": "SpecifiedTreaties", "names": ["Treaty_Gone"]}}');
INSERT INTO edges (from_path, json_pointer, to_path) VALUES
    ('StatusDefinition/Status_Wide_Awake.json', '/CostModifier/serializableElementName', 'DiplomacyCostModifierDefinition/Modifier_Wide_Awake.json'),
    ('FactionTrait/Trait_Owl_Stare.json', '/serializationData/SerializationNodes/19/Data', 'DiplomacyCostModifierDefinition/Modifier_Porridge.json'),
    ('FactionTrait/Trait_Owl_Stare.json', '/serializationData/SerializationNodes/21/Data', 'DiplomacyCostModifierDefinition/Modifier_Gone.json');
