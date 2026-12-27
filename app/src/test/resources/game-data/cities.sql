-- The price of a District can grow with what the player has built. Then the file has a rule in words, and no number.
INSERT INTO derived_fields (path, field, value) VALUES
    ('DistrictDefinition/District_Post.json', 'productionCost', '{"type": "Production", "words": "40 + 10 × Lamp Posts"}'),
    ('DistrictDefinition/District_Post.json', 'instantCosts',
        '[{"field": "MoneyInstantCostDefinition", "constant": -1, "words": "Copper: 5 × Moths"}]'),
    ('ImprovementDefinition/Improvement_Soup.json', 'productionCost', '{"type": "Production", "words": "80"}');
