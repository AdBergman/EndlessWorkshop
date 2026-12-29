import type { Approval } from "../types";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const approval: Approval = {
  "start": 35,
  "steps": [
    {
      "name": "Grumpy",
      "from": 0,
      "to": 20,
      "inCity": [
        {
          "of": "food",
          "percent": -10
        },
        {
          "of": "industry",
          "percent": -10
        }
      ],
      "inEmpire": [
        {
          "of": "dust",
          "percent": -5
        }
      ]
    },
    {
      "name": "Yawning",
      "from": 20,
      "to": 70,
      "inCity": [ ],
      "inEmpire": [ ]
    },
    {
      "name": "Humming",
      "from": 70,
      "to": 90,
      "inCity": [
        {
          "of": "food",
          "percent": 25
        },
        {
          "of": "industry",
          "percent": 25
        }
      ],
      "inEmpire": [
        {
          "of": "dust",
          "percent": 8
        },
        {
          "of": "influence",
          "percent": 8
        }
      ]
    }
  ],
  "vocations": [
    {
      "name": "Bakers",
      "whenFull": false,
      "each": [
        {
          "of": "food",
          "amount": 5
        },
        {
          "of": "approval",
          "amount": -4
        }
      ],
      "exceptions": [
        {
          "faction": {
            "kind": "majorFaction",
            "key": "Faction_Owl",
            "name": "Owl Court"
          },
          "each": [
            {
              "of": "approval",
              "amount": -4
            },
            {
              "of": "dust",
              "amount": 2
            }
          ],
          "own": {
            "people": {
              "kind": "population",
              "key": "Population_Owls",
              "name": "Night Owls"
            },
            "approval": -2
          }
        }
      ]
    },
    {
      "name": "Poets",
      "whenFull": false,
      "each": [
        {
          "of": "science",
          "amount": 3
        }
      ],
      "exceptions": [ ]
    },
    {
      "name": "Sofa Guests",
      "whenFull": true,
      "each": [
        {
          "of": "approval",
          "amount": -7
        }
      ],
      "exceptions": [ ]
    }
  ],
  "cityCap": {
    "start": 2,
    "first": 12,
    "further": 25,
    "changes": [
      {
        "adds": 1,
        "deed": {
          "ref": {
            "kind": "deed",
            "key": "Deed_First",
            "name": "First Light"
          },
          "text": [
            {
              "text": "Be the first to light 12 Beacons."
            }
          ],
          "tidefall": 1,
          "effects": [ ],
          "protectorateSlots": 1,
          "heroes": {
            "amount": 2,
            "fromLevel": 8,
            "toLevel": 8
          }
        },
        "factions": [ ]
      },
      {
        "gauge": {
          "name": "Oil Level",
          "at": 4,
          "unit": "Jars"
        },
        "factions": [
          {
            "kind": "majorFaction",
            "key": "Faction_Lantern",
            "name": "Lantern Guild"
          }
        ]
      },
      {
        "adds": -1,
        "territories": 1,
        "factions": [
          {
            "kind": "majorFaction",
            "key": "Faction_Lantern",
            "name": "Lantern Guild"
          }
        ]
      },
      {
        "most": 2,
        "factions": [
          {
            "kind": "majorFaction",
            "key": "Faction_Reed",
            "name": "Reed Folk"
          }
        ]
      },
      {
        "adds": 1,
        "era": 2,
        "factions": [ ]
      },
      {
        "adds": 1,
        "era": 3,
        "factions": [ ]
      }
    ]
  },
  "technologies": [ ],
  "gains": [ ],
  "losses": [ ],
  "givenByEvents": [ ],
  "takenByEvents": [ ],
  "overthrow": {
    "after": 6,
    "lasts": 3,
    "inCities": [
      {
        "of": "food",
        "percent": -30
      },
      {
        "of": "science",
        "percent": -30
      }
    ],
    "gives": 45,
    "givesFor": 8
  },
  "fromFactions": [ ],
  "fromActions": [ ],
  "noneByWater": [
    {
      "kind": "majorFaction",
      "key": "Faction_Reed",
      "name": "Reed Folk"
    }
  ],
  "ofTheirTile": [
    {
      "kind": "district",
      "key": "District_Torch",
      "name": "Reed Torch"
    }
  ]
};
