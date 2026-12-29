import type { ThingAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const thingPopulation: ThingAnswer = {
  "ref": {
    "kind": "population",
    "key": "Population_Owls",
    "name": "Night Owls"
  },
  "faction": {
    "kind": "majorFaction",
    "key": "Faction_Owl",
    "name": "Owl Court"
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
  "people": {
    "of": {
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
    },
    "baseFoodCost": 80,
    "otherMeals": [
      {
        "faction": {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        },
        "by": {
          "kind": "trait",
          "key": "Trait_Lantern_Embers",
          "name": "Embers"
        }
      },
      {
        "faction": {
          "kind": "majorFaction",
          "key": "Faction_Owl",
          "name": "Owl Court"
        },
        "paidIn": {
          "kind": "term",
          "key": "GameDust",
          "name": "Copper"
        }
      },
      {
        "faction": {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        },
        "by": {
          "kind": "trait",
          "key": "Trait_Reed_Moss",
          "name": "Moss Beds"
        },
        "into": {
          "kind": "term",
          "key": "GameDust",
          "name": "Copper"
        }
      }
    ]
  },
  "whoHas": [
    {
      "kind": "majorFaction",
      "key": "Faction_Owl",
      "name": "Owl Court"
    }
  ],
  "brings": [
    {
      "ref": {
        "kind": "improvement",
        "key": "Improvement_Perch",
        "name": "Long Perch"
      }
    }
  ],
  "inFiles": "values"
};
