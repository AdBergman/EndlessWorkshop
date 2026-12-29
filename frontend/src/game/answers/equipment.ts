import type { EquipmentAnswer } from "../equipmentTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const equipment: EquipmentAnswer = {
  "items": [
    {
      "ref": {
        "kind": "equipment",
        "key": "Equipment_Firefly",
        "name": "Firefly"
      },
      "type": "pet",
      "rarity": "common",
      "bonus": { },
      "abilities": [ ],
      "onePerEmpire": true,
      "loot": [ ],
      "sources": [
        {
          "way": "profile",
          "sometimes": false,
          "onlyFor": [ ]
        }
      ]
    },
    {
      "ref": {
        "kind": "equipment",
        "key": "Equipment_Rod",
        "name": "Fishing Rod"
      },
      "type": "bow",
      "heroClass": "Fisher",
      "rarity": "legendary",
      "bonus": { },
      "range": 3,
      "abilities": [
        {
          "kind": "ability",
          "key": "Ability_Upkeep",
          "name": "Counts as a light"
        }
      ],
      "sale": {
        "dust": null
      },
      "loot": [
        0,
        1
      ],
      "sources": [
        {
          "way": "quest",
          "from": {
            "kind": "quest",
            "key": "Quest_Dark",
            "name": "Afraid of the Dark"
          },
          "sometimes": false,
          "oneOfSeveral": true,
          "onlyFor": [ ]
        }
      ],
      "text": [
        {
          "text": "Catches moths, too."
        }
      ]
    },
    {
      "ref": {
        "kind": "equipment",
        "key": "Equipment_Snuffer",
        "name": "Silver Snuffer"
      },
      "type": "oneHanded",
      "heroClass": "Lamplighter",
      "rarity": "uncommon",
      "bonus": {
        "defense": 10,
        "might": 2
      },
      "abilities": [
        {
          "kind": "ability",
          "key": "Ability_Glare",
          "name": "Blinding Glare"
        }
      ],
      "sale": {
        "dust": 50
      },
      "loot": [
        1,
        2,
        3
      ],
      "sources": [
        {
          "way": "heroGear",
          "from": {
            "kind": "hero",
            "key": "Hero_Ember",
            "name": "Ember"
          },
          "sometimes": false,
          "onlyFor": [ ]
        },
        {
          "way": "heroSkill",
          "from": {
            "kind": "heroSkill",
            "key": "Skill_Swing",
            "name": "Lantern Swing"
          },
          "sometimes": false,
          "oneOfSeveral": true,
          "onlyFor": [ ]
        }
      ],
      "inFiles": "values"
    }
  ],
  "abilities": [
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Glare",
        "name": "Blinding Glare"
      },
      "effects": [
        {
          "text": [
            {
              "text": "When looked at:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Takes 3 extra "
            },
            {
              "text": " Copper per Patience\nTakes 1 extra ",
              "icon": "ColoredCoin"
            },
            {
              "text": " Copper per Wit",
              "icon": "ColoredCoin"
            }
          ],
          "under": true,
          "really": {
            "of": "Shield",
            "amount": "3 per Patience + 2 per Wit"
          }
        },
        {
          "text": [
            {
              "text": "Ignores hats"
            }
          ],
          "under": true,
          "really": {
            "amount": "Hats help"
          }
        }
      ],
      "never": [
        {
          "text": [
            {
              "text": "Can stare again"
            }
          ]
        }
      ],
      "active": {
        "use": "Once in a battle",
        "range": 2,
        "tiles": 1,
        "growsWith": [
          "determination",
          "intuition"
        ]
      }
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Upkeep",
        "name": "Counts as a light"
      },
      "effects": [ ]
    }
  ],
  "loot": [
    {
      "where": "questCuriosity",
      "against": [ ],
      "names": [
        "Buried Chest"
      ]
    },
    {
      "where": "curiosity",
      "against": [ ],
      "names": [
        "Crate"
      ]
    },
    {
      "where": "fortress",
      "dangerLevel": 2,
      "against": [ ],
      "names": [
        "Old Cellar"
      ]
    },
    {
      "where": "battle",
      "against": [
        {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        },
        {
          "kind": "minorFaction",
          "key": "Minor_Marsh",
          "name": "Marsh Choir"
        }
      ],
      "names": [
        "Rats"
      ]
    }
  ],
  "rules": {
    "wearing": [
      [
        {
          "text": "Nobody changes hats on the road."
        }
      ],
      [
        {
          "text": "Nobody changes hats in a battle."
        }
      ],
      [
        {
          "text": "A hat does not go over a bandage."
        }
      ]
    ],
    "selling": [
      [
        {
          "text": "Sell hats for "
        },
        {
          "text": " Copper. A sold hat is gone.",
          "icon": "DustColored"
        }
      ],
      [
        {
          "text": "Hats are sold at a "
        },
        {
          "text": "Lamp Post",
          "link": {
            "kind": "district",
            "key": "District_Post",
            "name": "Lamp Post"
          }
        },
        {
          "text": "."
        }
      ]
    ]
  }
};
