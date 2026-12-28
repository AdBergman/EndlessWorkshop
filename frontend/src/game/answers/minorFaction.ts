import type { MinorFactionAnswer } from "../factionTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const minorFaction: MinorFactionAnswer = {
  "ref": {
    "kind": "minorFaction",
    "key": "Minor_Marsh",
    "name": "Marsh Choir"
  },
  "temper": {
    "kind": "term",
    "key": "GameMinorFactionPeaceful",
    "name": "Gentle"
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
      "key": "Elder_Marsh",
      "name": "Mother Midge"
    },
    "councilEffects": [
      {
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
            ]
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
            ]
          }
        ]
      },
      {
        "ref": {
          "kind": "partnerEffect",
          "key": "Partner_Hum",
          "name": "Humming"
        },
        "effects": [
          {
            "text": [
              {
                "text": "+3 Songs"
              }
            ]
          }
        ]
      }
    ]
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
        "eachTurn": false
      },
      {
        "way": "bribe",
        "amount": "30 × songs",
        "currency": {
          "kind": "term",
          "key": "GameDust",
          "name": "Copper"
        },
        "eachTurn": false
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
      "effects": [
        {
          "text": [
            {
              "text": "+2 Songs"
            }
          ]
        }
      ],
      "collection": [
        {
          "number": 1,
          "at": "2",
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
  ]
};
