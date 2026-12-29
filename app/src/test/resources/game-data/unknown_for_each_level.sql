-- The Lamp Post holds Night Honey. How much of it for each level, the file never says.
INSERT INTO derived_fields (path, field, value) VALUES
    ('Descriptor/Effect_Honey_Slots.json', 'tooltipLines', '[
        {"kind": "propertyEffect", "key": "HoneySlots", "state": "unrendered",
         "words": "+(level of the District × Honey slots for each level) [Flame] Honey slot on <a=BattleWick>Wicks</a>"}]');
INSERT INTO edges (from_path, json_pointer, to_path)
    SELECT 'DistrictDefinition/' || column1 || '.json', '/OwnDescriptorReferences/9/serializableElementName', 'Descriptor/Effect_Honey_Slots.json'
    FROM (VALUES ('District_Post'), ('District_Post_2'), ('District_Post_3'));
