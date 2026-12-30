import type { UnitsAnswer } from "../unitTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const units: UnitsAnswer = {
  "units": [
    {
      "ref": {
        "kind": "unit",
        "key": "Unit_Beacon",
        "name": "Beacon"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "unitClass": {
        "kind": "unitClass",
        "key": "Class_Torch",
        "name": "Torchbearer"
      },
      "tier": 1,
      "evolvesFrom": {
        "kind": "unit",
        "key": "Unit_Spark",
        "name": "Spark"
      },
      "combat": {
        "health": 62,
        "damageMin": 11,
        "damageMax": 14,
        "defense": 7,
        "criticalChance": 0.0,
        "movement": 2
      },
      "range": 6,
      "upkeep": null,
      "fromTheStart": false,
      "era": 2,
      "costs": [
        {
          "purpose": "upgrade",
          "amount": 350,
          "currency": {
            "kind": "term",
            "key": "GameDust",
            "name": "Copper"
          }
        },
        {
          "purpose": "upgrade",
          "amount": 5,
          "currency": {
            "kind": "resource",
            "key": "Resource_Oil",
            "name": "Lamp Oil"
          }
        }
      ],
      "abilities": [
        {
          "kind": "ability",
          "key": "Ability_Glow",
          "name": "Glow"
        }
      ],
      "sources": [
        {
          "way": "technology",
          "from": {
            "kind": "technology",
            "key": "Tech_Lens",
            "name": "Ground Lens"
          },
          "opens": "evolution",
          "era": 2,
          "sometimes": false,
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Lantern",
              "name": "Lantern Guild"
            }
          ]
        }
      ],
      "lore": [
        {
          "text": "Costs more "
        },
        {
          "text": "copper",
          "link": {
            "kind": "term",
            "key": "GameDust",
            "name": "Copper"
          }
        },
        {
          "text": " than it looks."
        }
      ]
    },
    {
      "ref": {
        "kind": "unit",
        "key": "Unit_Drifter",
        "name": "Drifter"
      },
      "unitClass": {
        "kind": "unitClass",
        "key": "Class_Torch",
        "name": "Torchbearer"
      },
      "tier": 0,
      "combat": {
        "health": 17,
        "damageMin": 1,
        "damageMax": 23,
        "defense": 1,
        "criticalChance": 0.0,
        "movement": 3
      },
      "range": 1,
      "upkeep": 0,
      "fromTheStart": false,
      "costs": [ ],
      "abilities": [
        {
          "kind": "ability",
          "key": "Ability_Mirror",
          "name": "Hand Mirror"
        },
        {
          "kind": "ability",
          "key": "Ability_Glow",
          "name": "Glow"
        }
      ],
      "sources": [
        {
          "way": "quest",
          "from": {
            "kind": "quest",
            "key": "Quest_Dark",
            "name": "Afraid of the Dark"
          },
          "sometimes": true,
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Reed",
              "name": "Reed Folk"
            }
          ]
        },
        {
          "way": "minorFaction",
          "from": {
            "kind": "minorFaction",
            "key": "Minor_Marsh",
            "name": "Marsh Choir"
          },
          "sometimes": false,
          "onlyFor": [ ]
        },
        {
          "way": "trait",
          "sometimes": false,
          "onlyFor": [ ]
        }
      ],
      "lore": [
        {
          "text": "Nobody asked."
        }
      ]
    },
    {
      "ref": {
        "kind": "unit",
        "key": "Unit_Heron",
        "name": "Heron"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "unitClass": {
        "kind": "unitClass",
        "key": "Class_Torch",
        "name": "Torchbearer"
      },
      "tier": 0,
      "combat": {
        "health": 44,
        "damageMin": 8,
        "damageMax": 8,
        "defense": 0,
        "criticalChance": 0.05,
        "movement": 5
      },
      "range": 1,
      "upkeep": 3,
      "fromTheStart": false,
      "era": 3,
      "costs": [
        {
          "purpose": "recruit",
          "amount": 150,
          "currency": {
            "kind": "term",
            "key": "GameIndustry",
            "name": "Labour"
          },
          "fromEra": 3
        },
        {
          "purpose": "recruit",
          "amount": 240,
          "currency": {
            "kind": "term",
            "key": "GameIndustry",
            "name": "Labour"
          },
          "fromEra": 4
        }
      ],
      "abilities": [
        {
          "kind": "ability",
          "key": "Ability_Glow",
          "name": "Glow"
        }
      ],
      "sources": [
        {
          "way": "eraEffect",
          "from": {
            "kind": "eraEffect",
            "key": "Era_Heron",
            "name": "The Herons Return"
          },
          "opens": "build",
          "era": 3,
          "sometimes": false,
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Reed",
              "name": "Reed Folk"
            }
          ]
        }
      ],
      "lore": [
        {
          "text": "Patient."
        }
      ],
      "inFiles": "values"
    },
    {
      "ref": {
        "kind": "unit",
        "key": "Unit_Lighthouse",
        "name": "Lighthouse"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "unitClass": {
        "kind": "unitClass",
        "key": "Class_Torch",
        "name": "Torchbearer"
      },
      "tier": 2,
      "evolvesFrom": {
        "kind": "unit",
        "key": "Unit_Beacon",
        "name": "Beacon"
      },
      "combat": null,
      "range": 6,
      "upkeep": 9,
      "fromTheStart": false,
      "costs": [
        {
          "purpose": "upgrade",
          "amount": 12,
          "currency": {
            "kind": "resource",
            "key": "Resource_Moth",
            "name": "Moths"
          }
        }
      ],
      "abilities": [
        {
          "kind": "ability",
          "key": "Ability_Glow",
          "name": "Glow"
        }
      ],
      "sources": [
        {
          "way": "gauge",
          "name": "Oil Level",
          "opens": "evolution",
          "step": 2,
          "sometimes": false,
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Lantern",
              "name": "Lantern Guild"
            }
          ]
        }
      ]
    },
    {
      "ref": {
        "kind": "unit",
        "key": "Unit_Spark",
        "name": "Spark"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "unitClass": {
        "kind": "unitClass",
        "key": "Class_Torch",
        "name": "Torchbearer"
      },
      "tier": 0,
      "combat": {
        "health": 31,
        "damageMin": 5,
        "damageMax": 9,
        "defense": 2,
        "criticalChance": 0.15,
        "movement": 4
      },
      "range": 1,
      "upkeep": 1,
      "fromTheStart": true,
      "costs": [
        {
          "purpose": "recruit",
          "amount": 100,
          "currency": {
            "kind": "term",
            "key": "GameIndustry",
            "name": "Labour"
          },
          "fromEra": 1
        },
        {
          "purpose": "recruit",
          "amount": 170,
          "currency": {
            "kind": "term",
            "key": "GameIndustry",
            "name": "Labour"
          },
          "fromEra": 3
        }
      ],
      "abilities": [
        {
          "kind": "ability",
          "key": "Ability_Kindle",
          "name": "Kindle"
        },
        {
          "kind": "ability",
          "key": "Ability_Flash",
          "name": "Sudden Flash"
        },
        {
          "kind": "ability",
          "key": "Ability_Glow",
          "name": "Glow"
        }
      ],
      "sources": [
        {
          "way": "startingArmy",
          "from": {
            "kind": "trait",
            "key": "Trait_Lantern_Units",
            "name": "First Lights"
          },
          "sometimes": false,
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Lantern",
              "name": "Lantern Guild"
            }
          ]
        }
      ],
      "lore": [
        {
          "text": "Small, and proud of it."
        }
      ]
    }
  ],
  "classes": [
    {
      "ref": {
        "kind": "unitClass",
        "key": "Class_Torch",
        "name": "Torchbearer"
      },
      "effects": [
        {
          "text": [
            {
              "text": "When it is dark:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Is seen from afar"
            }
          ],
          "under": true
        },
        {
          "text": [
            {
              "text": "When attacking after moving at least 4 Tiles:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Long Stride",
              "link": {
                "kind": "status",
                "key": "Status_Long_Stride",
                "name": "Long Stride"
              }
            },
            {
              "text": " removes the Retaliation of the target"
            }
          ],
          "under": true
        },
        {
          "text": [
            {
              "text": "When adjacent to an enemy Unit:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Loses 25% Damage"
            }
          ],
          "under": true
        }
      ],
      "never": [
        {
          "text": [
            {
              "text": "Adds 40% Critical Chance"
            }
          ],
          "noSuchEffect": true
        }
      ]
    }
  ],
  "abilities": [
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Glow",
        "name": "Glow"
      },
      "effects": [
        {
          "text": [
            {
              "text": "When it burns:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Adds 3 "
            },
            {
              "text": " ",
              "icon": "Flame"
            },
            {
              "text": "Flames",
              "link": {
                "kind": "term",
                "key": "BattleWick",
                "name": "Wick"
              }
            }
          ],
          "under": true
        },
        {
          "text": [
            {
              "text": "+2 "
            },
            {
              "text": "Copper per Turn",
              "icon": "ColoredCoin"
            }
          ]
        }
      ],
      "ofClass": true
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Mirror",
        "name": "Hand Mirror"
      },
      "effects": [ ]
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Kindle",
        "name": "Kindle"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+1 Range on everybody"
            }
          ]
        }
      ]
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Flash",
        "name": "Sudden Flash"
      },
      "effects": [ ]
    }
  ],
  "criticalDamagePercent": 140,
  "veterancy": [
    {
      "level": 1,
      "experience": 40,
      "healthPercent": 10,
      "damagePercent": 20,
      "defense": 3
    },
    {
      "level": 2,
      "experience": 90,
      "healthPercent": 15,
      "damagePercent": 20,
      "defense": 4
    }
  ],
  "fight": {
    "strikingBack": {
      "times": 2,
      "percent": 60
    },
    "charge": {
      "tiles": 4,
      "by": [
        {
          "kind": "unitClass",
          "key": "Class_Torch",
          "name": "Torchbearer"
        }
      ]
    },
    "slippingAway": [
      {
        "kind": "unitClass",
        "key": "Class_Torch",
        "name": "Torchbearer"
      }
    ],
    "classBonuses": [
      {
        "percent": 9,
        "by": [
          {
            "kind": "unitClass",
            "key": "Class_Torch",
            "name": "Torchbearer"
          }
        ],
        "against": [
          {
            "kind": "unitClass",
            "key": "Class_Torch",
            "name": "Torchbearer"
          }
        ]
      },
      {
        "percent": 9,
        "by": [
          {
            "kind": "unitClass",
            "key": "Class_Torch",
            "name": "Torchbearer"
          }
        ],
        "against": [ ]
      }
    ],
    "gearBonuses": [
      {
        "percent": 9,
        "item": {
          "kind": "equipment",
          "key": "Equipment_Rod",
          "name": "Fishing Rod"
        },
        "heroClass": "Fisher",
        "against": [
          {
            "kind": "unitClass",
            "key": "Class_Torch",
            "name": "Torchbearer"
          }
        ]
      }
    ],
    "higherDamage": 12,
    "securedDefense": 8,
    "forestDefense": 3,
    "riverDefense": -4,
    "surrounded": {
      "from": 4,
      "defense": -20
    },
    "besideEnemy": {
      "damage": -25,
      "classes": [
        {
          "kind": "unitClass",
          "key": "Class_Torch",
          "name": "Torchbearer"
        }
      ]
    },
    "defendingDefense": 6,
    "wounded": {
      "health": 40,
      "damage": -20,
      "most": -40
    },
    "guardShield": 50,
    "retreatHealth": 30,
    "commandPostHealth": 35,
    "minorFactionHealth": 90,
    "mostRounds": "seven",
    "outlooks": [
      "Cosy Evening",
      "Long Night"
    ],
    "computer": [
      {
        "name": "Dozing",
        "yourUnits": {
          "damage": 25,
          "health": 25,
          "experience": 40
        },
        "theirUnits": {
          "damage": -15,
          "health": -15
        }
      },
      {
        "name": "Awake"
      },
      {
        "name": "As an Owl",
        "theirUnits": {
          "damage": 4,
          "health": 5,
          "experience": 7,
          "eachTidefall": {
            "damage": 2,
            "health": 6.5,
            "experience": 9
          }
        }
      }
    ]
  }
};
