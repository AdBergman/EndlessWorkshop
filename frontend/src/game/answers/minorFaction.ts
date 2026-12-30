import type { MinorFactionAnswer } from "../factionTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const minorFaction: MinorFactionAnswer = {
  "ref": {
    "kind": "minorFaction",
    "key": "Minor_Marsh",
    "name": "Marsh Choir"
  },
  "temper": {
    "ref": {
      "kind": "term",
      "key": "GameMinorFactionPeaceful",
      "name": "Gentle"
    },
    "says": [
      [
        {
          "text": "Opens the door."
        }
      ],
      [
        {
          "text": "Brings a cup."
        }
      ]
    ],
    "attacksFirst": false
  },
  "introduction": [
    {
      "text": "Nobody has heard them twice."
    }
  ],
  "alliance": [
    {
      "traits": [
        {
          "kind": "trait",
          "key": "Trait_Choir_1",
          "name": "Evensong"
        }
      ],
      "effects": [
        {
          "text": [
            {
              "text": "+4 Songs"
            }
          ]
        }
      ]
    }
  ],
  "elder": {
    "ref": {
      "kind": "notable",
      "key": "Notable_Elder_Marsh",
      "name": "Mother Midge"
    },
    "comesWithIt": true,
    "asCouncilor": {
      "ref": {
        "kind": "councilorEffect",
        "key": "Council_Oil",
        "name": "Oil for All"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+5 Warm Nights"
            }
          ]
        },
        {
          "text": [
            {
              "text": "+3 "
            },
            {
              "text": " Copper on Reed Torch",
              "icon": "DustColored"
            }
          ],
          "change": {
            "how": "gives",
            "of": [
              "dust"
            ]
          }
        },
        {
          "text": [
            {
              "text": "-10% "
            },
            {
              "text": " Soup consumption",
              "icon": "FoodColored"
            }
          ],
          "change": {
            "how": "saves",
            "of": [
              "food"
            ]
          }
        }
      ]
    },
    "asPartner": {
      "ref": {
        "kind": "partnerEffect",
        "key": "Partner_Hum",
        "name": "Humming"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+1 Warmth"
            }
          ]
        },
        {
          "text": [
            {
              "text": "This Hero is "
            },
            {
              "text": "Drowsy",
              "bold": true
            },
            {
              "text": " and cannot have a Pillow."
            }
          ],
          "change": {
            "how": "takes",
            "of": [ ]
          }
        },
        {
          "text": [
            {
              "text": "+3 Songs"
            }
          ]
        }
      ]
    }
  },
  "joining": {
    "prices": [
      {
        "way": "assimilation",
        "amount": "20 per choir",
        "currency": {
          "kind": "term",
          "key": "GameInfluence",
          "name": "Say"
        },
        "eachTurn": false,
        "rises": {
          "base": 0,
          "by": [
            {
              "amount": 20,
              "per": "choir",
              "perEra": false
            }
          ]
        },
        "changedBy": [
          {
            "times": 0,
            "by": {
              "kind": "trait",
              "key": "Trait_Lantern_Embers",
              "name": "Embers"
            },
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
        "way": "bribe",
        "amount": "(40 + 30 × (Moon - 1) + 10 × songs sung) × mood",
        "currency": {
          "kind": "term",
          "key": "GameDust",
          "name": "Copper"
        },
        "eachTurn": false,
        "rises": {
          "base": 10,
          "by": [
            {
              "amount": 30,
              "per": "Moon",
              "perEra": true
            },
            {
              "amount": 10,
              "per": "songs sung",
              "perEra": false
            }
          ],
          "times": "mood"
        },
        "changedBy": [
          {
            "times": 0.75,
            "by": {
              "kind": "trait",
              "key": "Trait_Reed_Flattery",
              "name": "Sweet Talk"
            },
            "quest": {
              "kind": "quest",
              "key": "Side_Reed_1",
              "name": "A Lost Slipper"
            },
            "onlyFor": [
              {
                "kind": "majorFaction",
                "key": "Faction_Reed",
                "name": "Reed Folk"
              }
            ]
          },
          {
            "times": 0.75,
            "by": {
              "kind": "technology",
              "key": "Tech_Mirror",
              "name": "Twin Mirror"
            },
            "era": 3,
            "onlyFor": [
              {
                "kind": "majorFaction",
                "key": "Faction_Lantern",
                "name": "Lantern Guild"
              }
            ]
          }
        ]
      }
    ],
    "populationFor": [
      {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      {
        "kind": "majorFaction",
        "key": "Faction_Owl",
        "name": "Owl Court"
      }
    ],
    "closedBy": [
      {
        "kind": "trait",
        "key": "Trait_Reed_Whisper",
        "name": "Whispers"
      }
    ]
  },
  "units": [ ],
  "heroes": [ ],
  "buildings": [
    {
      "ref": {
        "kind": "improvement",
        "key": "Improvement_Perch",
        "name": "Long Perch"
      },
      "costs": [
        {
          "purpose": "build",
          "amount": 65,
          "currency": {
            "kind": "term",
            "key": "GameIndustry",
            "name": "Labour"
          }
        }
      ],
      "effects": [ ],
      "givesUnits": [
        {
          "unit": {
            "kind": "unit",
            "key": "Unit_Drifter",
            "name": "Drifter"
          },
          "amount": 2
        }
      ],
      "sources": [
        {
          "way": "population",
          "from": {
            "kind": "population",
            "key": "Population_Owls",
            "name": "Night Owls"
          },
          "step": 2,
          "sometimes": false,
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Lantern",
              "name": "Lantern Guild"
            },
            {
              "kind": "majorFaction",
              "key": "Faction_Owl",
              "name": "Owl Court"
            }
          ]
        }
      ]
    }
  ],
  "populations": [
    {
      "ref": {
        "kind": "population",
        "key": "Population_Owls",
        "name": "Night Owls"
      },
      "eats": {
        "amount": 8,
        "of": {
          "kind": "term",
          "key": "GameFood",
          "name": "Soup"
        }
      },
      "effects": [
        {
          "text": [
            {
              "text": "+2 Songs"
            }
          ]
        }
      ],
      "work": [ ],
      "collection": [
        {
          "number": 1,
          "at": "2",
          "exceptions": [ ],
          "opens": [ ],
          "effects": [
            {
              "text": [
                {
                  "text": "+1 Lamp Cap"
                }
              ]
            }
          ]
        },
        {
          "number": 2,
          "at": "6",
          "exceptions": [
            {
              "at": "5",
              "factions": [
                {
                  "kind": "majorFaction",
                  "key": "Faction_Lantern",
                  "name": "Lantern Guild"
                }
              ]
            }
          ],
          "opens": [
            {
              "kind": "improvement",
              "key": "Improvement_Perch",
              "name": "Long Perch"
            }
          ],
          "effects": [ ]
        }
      ],
      "madeBy": [ ]
    }
  ],
  "quests": [
    {
      "kind": "quest",
      "key": "Quest_Marsh_1",
      "name": "The Third Voice"
    }
  ],
  "inFiles": "values"
};
