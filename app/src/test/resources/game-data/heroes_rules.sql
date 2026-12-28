-- The rules about heroes. The Lamp Post opens the market, where a hero costs 6 more, and 4 more for each level. New ones come at level 2, and
-- 3 levels higher each time. The first light of all starts a Hero Draft, as the technology does in technologies.sql.
INSERT INTO edges (from_path, json_pointer, to_path, to_key) VALUES
    ('DistrictDefinition/District_Post.json', '/OwnDescriptorReferences/9/serializableElementName', 'Descriptor/Effect_Market.json', 'Effect_Market'),
    ('DescriptorMapperCollection/Effect_Market.json', '/PropertyEffectPolicies/0/EffectLocalization', NULL,
        '%Effect_District_TradingPost_00LocalisationOverride_MercenariesUnlock');
INSERT INTO records (path, json) VALUES
    ('HeroRpnDefinition/Hero_Marketplace_Level.json', '{"RpnOperationStack": [10, 11, 2, 10, 1], "VariableNameStack": ["RecessNumber"],
        "ConstantStack": [{"RawValue": 3000}, {"RawValue": 1000}]}'),
    ('HeroTrait_Descriptor/Effect_HeroTrait_Mercenary.json', '{"Effects": [{"Path": {"PropertyToFollow": ["HeroUnit"], "Validations": []},
        "PropertyEffects": [{"TargetProperty": "UnitUpkeep", "ToTargetOperation": 0, "RpnOperationStack": [10, 10, 9, 2, 0],
            "PropertyLocalName": ["Level"], "ConstantStack": [{"RawValue": 6000}, {"RawValue": 4000}]}]}]}'),
    ('HeroDescriptor/Effect_Base_Hero.json', '{"Effects": [{"PropertyEffects": [{"TargetProperty": "PartnerDenHeroLevelThreshold",
        "ToTargetOperation": 0, "RpnOperationStack": [], "ConstantStack": [{"RawValue": 7000}]}]}]}');
INSERT INTO derived_fields (path, field, value) VALUES
    ('DeedDefinition/Deed_First.json', 'gives', '[{"list": "Effects", "effects": [
        {"effect": "SimulationEventEffect_DrawHeroes", "amount": {"value": 2}, "level": {"value": 8}, "records": []}]}]'),
    ('DeedDefinition/Deed_First.json', 'targetText', '{"text": "Be the first to light 12 Beacons.", "parameters": [{"amount": {"value": 12}}]}'),
    ('EmpireDescriptor/Empire.json', 'basePrices', '[
        {"price": "healing", "currency": "Dust", "words": "To heal costs 3 Dust.", "numbers": {"base": 3}},
        {"price": "councilReassignment", "currency": "Dust", "words": "A change costs 15 Dust, and then more.", "numbers": {"base": 15, "perEarlier": 25}}]'),
    ('CouncilSeatDefinition/Seat_Oil.json', 'displayText', '{"title": "%SeatOfOil"}'),
    ('CouncilSeatDefinition/Seat_Oil.json', 'seatAccess', '{"words": "It opens once 2 Monsoons have started.", "onlyWith": null, "factions": null,
        "opens": [{"type": "property", "property": "CityCount", "atLeast": 1}, {"type": "property", "property": "MonsoonCount", "atLeast": 2}]}'),
    ('CouncilSeatDefinition/Seat_Dream.json', 'displayText', '{"title": "%SeatOfDreams"}'),
    ('CouncilSeatDefinition/Seat_Dream.json', 'seatAccess', '{"words": "Only the Owl Court can have this seat.", "onlyWith": "Trait_Owl",
        "factions": ["Faction_Owl"], "customFaction": ["Trait_Chair"], "opens": [{"type": "property", "plain": "you have two lamps"},
        {"type": "mark", "plain": "you have asked nicely", "mark": "Tag_Dream"}]}');
INSERT INTO derived_links (path, field, place, to_path) VALUES
    ('CouncilSeatDefinition/Seat_Dream.json', 'seatAccess', '$.factions[0]', 'FactionDefinition/Faction_Owl.json');
INSERT INTO texts (text_key, text) VALUES ('%SeatOfOil', 'Seat of the Oil'), ('%SeatOfDreams', 'Seat of Dreams');
