import type { FormsAnswer } from "../factionTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const factionForms: FormsAnswer = {
  "technologies": [ ],
  "buildings": [
    {
      "row": {
        "ref": {
          "kind": "improvement",
          "key": "Improvement_Reed_Soup",
          "name": "Soup Kitchen"
        },
        "era": 1,
        "costs": [ ],
        "effects": [
          {
            "text": [
              {
                "text": "+15% "
              },
              {
                "text": " Soup in this City",
                "icon": "FoodColored"
              }
            ],
            "change": {
              "how": "gives",
              "of": [
                "food"
              ]
            }
          },
          {
            "text": [
              {
                "text": "+2 "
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
                "text": "+1 Night Honey on Empire"
              }
            ]
          },
          {
            "text": [
              {
                "text": "-15% "
              },
              {
                "text": " Copper cost on ",
                "icon": "DustColored"
              },
              {
                "text": " Lamp Posts Districts",
                "icon": "Flame"
              }
            ],
            "change": {
              "how": "saves",
              "of": [
                "dust"
              ]
            }
          }
        ],
        "givesUnits": [ ],
        "forOthers": {
          "factions": 2,
          "era": 1,
          "same": false
        },
        "sources": [ ]
      },
      "factions": [
        {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        }
      ]
    },
    {
      "row": {
        "ref": {
          "kind": "improvement",
          "key": "Improvement_Soup",
          "name": "Soup Kitchen"
        },
        "era": 1,
        "costs": [
          {
            "purpose": "build",
            "amount": 80,
            "currency": {
              "kind": "term",
              "key": "GameIndustry",
              "name": "Labour"
            }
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
        ],
        "givesUnits": [ ],
        "forOthers": {
          "factions": 1,
          "era": 1,
          "same": false
        },
        "sources": [
          {
            "way": "technology",
            "from": {
              "kind": "technology",
              "key": "Tech_Rope",
              "name": "Rope"
            },
            "era": 1,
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
      },
      "factions": [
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
};
