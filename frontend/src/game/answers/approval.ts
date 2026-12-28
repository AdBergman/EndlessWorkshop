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
      ]
    },
    {
      "name": "Sofa Guests",
      "whenFull": true,
      "each": [
        {
          "of": "approval",
          "amount": -7
        }
      ]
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
          "kind": "deed",
          "key": "Deed_First",
          "name": "First Light"
        },
        "factions": [ ]
      },
      {
        "gauge": "Oil Level",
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
  "losses": [ ],
  "fromEvents": [ ]
};
