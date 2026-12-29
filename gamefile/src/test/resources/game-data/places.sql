-- Where the Night Honey lies; cities.sql has what digs it up. And a word that the game explains in a window and not in a tooltip of its own.
INSERT INTO texts (text_key, text) VALUES
    ('%Deposit_Honey', 'Honey Hollow'),
    ('%CityWindow_Fortification_TooltipDescription', 'The Shutters of your City keep the moths out.' || char(10) || 'A closed one costs no Copper.'),
    ('%CityWindow_Fortification_TooltipOpponentDescription', 'Knock before you open the Shutters of a City.'),
    ('%CityWindow_Fortification_TooltipTitle', 'Shutters');
INSERT INTO derived_fields (path, field, value) VALUES
    ('DepositDefinition/Deposit_Honey.json', 'recordKind', '{"kind": "resourceDeposit"}'),
    ('DepositDefinition/Deposit_Honey.json', 'visibility', '{"visibility": "public"}'),
    ('DepositDefinition/Deposit_Honey.json', 'displayText', '{"title": "%Deposit_Honey"}'),
    ('DepositDefinition/Deposit_Honey.json', 'tooltipLines', '[{"kind": "mapperLine", "key": "%32", "state": "rendered", "text": "Adds 3 Patience"}]');
