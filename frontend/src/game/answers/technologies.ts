import type { TechnologiesAnswer } from "../technologyTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const technologies: TechnologiesAnswer = {
  "technologies": [
    {
      "ref": {
        "kind": "technology",
        "key": "Tech_Wick",
        "name": "Endless Wick"
      },
      "field": "Company",
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        }
      ],
      "unlocks": [ ],
      "gives": [
        {
          "thing": {
            "kind": "trait",
            "key": "Trait_Lantern_Units",
            "name": "First Lights"
          }
        }
      ],
      "makesResearchCheaper": [ ],
      "effects": [ ],
      "requires": [ ],
      "excludes": [ ],
      "sources": [
        {
          "way": "quest",
          "from": {
            "kind": "quest",
            "key": "Quest_Dark",
            "name": "Afraid of the Dark"
          },
          "answer": "Light a candle",
          "sometimes": false,
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Reed",
              "name": "Reed Folk"
            }
          ]
        }
      ]
    },
    {
      "ref": {
        "kind": "technology",
        "key": "Tech_Lens",
        "name": "Ground Lens"
      },
      "era": 2,
      "field": "Wonder",
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        }
      ],
      "priceList": 1,
      "lowestPrice": 44,
      "unlocks": [
        {
          "opens": "evolution",
          "thing": {
            "kind": "unit",
            "key": "Unit_Beacon",
            "name": "Beacon"
          }
        }
      ],
      "gives": [ ],
      "makesResearchCheaper": [ ],
      "effects": [
        {
          "text": [
            {
              "text": "Lets a Spark become a Beacon"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Unlocks [Hum]"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Light ×2 for each Lamp"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Light ×3 for each Lantern"
            }
          ]
        }
      ],
      "requires": [ ],
      "excludes": [
        {
          "kind": "technology",
          "key": "Tech_Mirror",
          "name": "Twin Mirror"
        }
      ],
      "sources": [ ],
      "lore": [
        {
          "text": "Bigger is brighter."
        }
      ],
      "inFiles": "onlyAskedFor"
    },
    {
      "ref": {
        "kind": "technology",
        "key": "Tech_Rope",
        "name": "Rope"
      },
      "era": 1,
      "field": "Trade",
      "onlyFor": [ ],
      "priceList": 0,
      "lowestPrice": 13,
      "unlocks": [
        {
          "opens": "build",
          "thing": {
            "kind": "improvement",
            "key": "Improvement_Soup",
            "name": "Soup Kitchen"
          }
        },
        {
          "opens": "conversion",
          "name": "Wax Works",
          "text": [
            {
              "text": "Turns "
            },
            {
              "text": "Labour",
              "link": {
                "kind": "term",
                "key": "GameIndustry",
                "name": "Labour"
              }
            },
            {
              "text": " into candles."
            }
          ]
        },
        {
          "opens": "action",
          "thing": {
            "kind": "action",
            "key": "Action_Dim",
            "name": "Dim the Lamps"
          },
          "text": [
            {
              "text": "The army waits in the dark."
            }
          ]
        }
      ],
      "gives": [ ],
      "makesResearchCheaper": [
        {
          "kind": "improvement",
          "key": "Improvement_Soup",
          "name": "Soup Kitchen"
        }
      ],
      "effects": [ ],
      "requires": [ ],
      "excludes": [ ],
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
          "way": "trait",
          "from": {
            "kind": "trait",
            "key": "Trait_Rope",
            "name": "Born with Rope"
          },
          "sometimes": false,
          "onlyFor": [ ]
        }
      ]
    },
    {
      "ref": {
        "kind": "technology",
        "key": "Tech_Owl",
        "name": "Talking to Owls"
      },
      "field": "Company",
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        }
      ],
      "priceList": 2,
      "unlocks": [ ],
      "gives": [
        {
          "dust": "7 + 3 × Era"
        }
      ],
      "makesResearchCheaper": [ ],
      "effects": [ ],
      "requires": [ ],
      "excludes": [ ],
      "sources": [
        {
          "way": "quest",
          "from": {
            "kind": "quest",
            "key": "Quest_Dark",
            "name": "Afraid of the Dark"
          },
          "opens": "research",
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
        "kind": "technology",
        "key": "Tech_Mirror",
        "name": "Twin Mirror"
      },
      "era": 3,
      "field": "Shutters",
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        }
      ],
      "priceList": 1,
      "lowestPrice": 57,
      "unlocks": [ ],
      "gives": [
        {
          "heroes": {
            "amount": 5,
            "fromLevel": 2,
            "toLevel": 4
          }
        },
        {
          "thing": {
            "kind": "equipment",
            "key": "Equipment_Snuffer",
            "name": "Silver Snuffer"
          }
        }
      ],
      "makesResearchCheaper": [
        {
          "kind": "technology",
          "key": "Tech_Mirror",
          "name": "Twin Mirror"
        }
      ],
      "effects": [
        {
          "text": [
            {
              "text": "Strangers offer to carry the lamp"
            }
          ]
        }
      ],
      "requires": [
        {
          "kind": "technology",
          "key": "Tech_Rope",
          "name": "Rope"
        }
      ],
      "excludes": [
        {
          "kind": "technology",
          "key": "Tech_Lens",
          "name": "Ground Lens"
        }
      ],
      "sources": [ ],
      "lore": [
        {
          "text": "Twice the light, half the lamp."
        }
      ]
    }
  ],
  "priceLists": [
    [
      12,
      13,
      17,
      24
    ],
    [
      31,
      36,
      44,
      57
    ],
    [
      70,
      77,
      91,
      118
    ]
  ],
  "eras": [
    {
      "era": 2,
      "technologies": 2,
      "brings": [
        {
          "thing": {
            "kind": "eraEffect",
            "key": "Era_Evenings",
            "name": "Longer Evenings"
          },
          "onlyFor": [ ],
          "effects": [
            {
              "text": [
                {
                  "text": "+1 Lamp Cap"
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "era": 3,
      "technologies": 3,
      "brings": [
        {
          "thing": {
            "kind": "unit",
            "key": "Unit_Heron",
            "name": "Heron"
          },
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Reed",
              "name": "Reed Folk"
            }
          ],
          "effects": [ ]
        },
        {
          "thing": {
            "kind": "eraEffect",
            "key": "Era_Loud",
            "name": "Loud Nights"
          },
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Owl",
              "name": "Owl Court"
            },
            {
              "kind": "majorFaction",
              "key": "Faction_Reed",
              "name": "Reed Folk"
            }
          ],
          "effects": [
            {
              "text": [
                {
                  "text": "-1 Supper eaten"
                }
              ]
            },
            {
              "text": [
                {
                  "text": "+2 Songs"
                }
              ]
            }
          ]
        }
      ]
    }
  ]
};
