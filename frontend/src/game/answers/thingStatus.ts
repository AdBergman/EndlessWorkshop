import type { ThingAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const thingStatus: ThingAnswer = {
  "ref": {
    "kind": "status",
    "key": "Status_Dazzled",
    "name": "Dazzled"
  },
  "effects": [
    {
      "text": [
        {
          "text": "While dazzled:"
        }
      ]
    },
    {
      "text": [
        {
          "text": "-2 Range"
        }
      ],
      "under": true
    }
  ],
  "status": {
    "on": "unit",
    "inBattle": true,
    "good": false,
    "ends": [
      {
        "when": "at the end of the round",
        "onlyIf": [
          "it is not dark"
        ],
        "on": "itself"
      }
    ],
    "noEffectWhile": [
      {
        "kind": "status",
        "key": "Status_Dazzled_2",
        "name": "Dazzled, badly"
      }
    ],
    "immuneWith": [
      {
        "kind": "status",
        "key": "Status_Shaded",
        "name": "Shaded"
      }
    ]
  },
  "broughtBy": [
    {
      "by": {
        "kind": "ability",
        "key": "Ability_Flash",
        "name": "Sudden Flash"
      },
      "reaches": [
        "target",
        "enemiesBesideDefender"
      ],
      "lasts": "round",
      "who": [
        {
          "kind": "unit",
          "key": "Unit_Spark",
          "name": "Spark",
          "faction": {
            "kind": "majorFaction",
            "key": "Faction_Lantern",
            "name": "Lantern Guild"
          }
        }
      ]
    }
  ],
  "spreadBy": [
    {
      "by": {
        "kind": "ability",
        "key": "Ability_Flash",
        "name": "Sudden Flash"
      },
      "reaches": [
        "alliesBesideTarget"
      ],
      "lasts": "round",
      "who": [
        {
          "kind": "unit",
          "key": "Unit_Spark",
          "name": "Spark",
          "faction": {
            "kind": "majorFaction",
            "key": "Faction_Lantern",
            "name": "Lantern Guild"
          }
        }
      ]
    }
  ],
  "takenAwayBy": [
    {
      "by": {
        "kind": "ability",
        "key": "Ability_Mirror",
        "name": "Hand Mirror"
      },
      "reaches": [
        "itself",
        "alliesBesideIt"
      ],
      "who": [
        {
          "kind": "unit",
          "key": "Unit_Drifter",
          "name": "Drifter"
        }
      ]
    }
  ]
};
