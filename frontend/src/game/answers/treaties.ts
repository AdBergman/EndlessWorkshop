import type { TreatiesAnswer } from "../factionTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const treaties: TreatiesAnswer = {
  "treaties": [
    {
      "ref": {
        "kind": "treaty",
        "key": "Treaty_Cold_Porridge",
        "name": "Cold Porridge"
      },
      "text": [
        {
          "text": "Served without a word."
        }
      ],
      "signedByBoth": false,
      "price": "It costs 7 Influence. It cannot be cancelled.",
      "toPropose": {
        "base": 7,
        "perOpinion": 0,
        "lowest": 7,
        "highest": 7,
        "changes": [ ]
      },
      "notWhile": "Not while at war or in a truce.",
      "notIn": [
        "War",
        "Truce"
      ],
      "ends": "Proposing it ends your Lamp Loan with the same empire.",
      "effects": [ ]
    },
    {
      "ref": {
        "kind": "treaty",
        "key": "Treaty_Lamp_Loan",
        "name": "Lamp Loan"
      },
      "text": [
        {
          "text": "You lend a "
        },
        {
          "text": "lamp",
          "link": {
            "kind": "term",
            "key": "GameDust",
            "name": "Copper"
          }
        },
        {
          "text": ". You hope."
        }
      ],
      "signedByBoth": true,
      "turns": 12,
      "price": "It is free. Cancelling it costs 3 Influence.",
      "toPropose": {
        "base": 0,
        "perOpinion": 0,
        "lowest": 0,
        "highest": 0,
        "changes": [ ]
      },
      "toCancel": {
        "base": 3,
        "perOpinion": 0.25,
        "lowest": 1,
        "highest": 28,
        "most": 90,
        "changes": [
          "twice as much at night"
        ]
      },
      "onlyIf": "Only if you have researched Lamp Lighting.",
      "notWhile": "Not while at war.",
      "notIn": [
        "War"
      ],
      "effects": [
        {
          "text": [
            {
              "text": "+2 Vision on the lamp"
            }
          ]
        }
      ]
    },
    {
      "ref": {
        "kind": "treaty",
        "key": "Treaty_Polite_Nod",
        "name": "Polite Nod"
      },
      "text": [
        {
          "text": "Nobody has to stop walking."
        }
      ],
      "signedByBoth": false,
      "price": "It is free. Cancelling it is free.",
      "toPropose": {
        "base": 0,
        "perOpinion": 0,
        "lowest": 0,
        "highest": 0,
        "changes": [ ]
      },
      "toCancel": {
        "base": 0,
        "perOpinion": 0,
        "lowest": 0,
        "highest": 0,
        "changes": [ ]
      },
      "notIn": [ ],
      "effects": [ ]
    }
  ]
};
