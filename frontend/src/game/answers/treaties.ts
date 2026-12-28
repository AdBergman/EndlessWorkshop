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
      "price": "It costs 7 Influence. It cannot be cancelled.",
      "notWhile": "Not while at war or in a truce.",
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
      "price": "It is free. Cancelling it costs 3 Influence.",
      "onlyIf": "Only if you have researched Lamp Lighting.",
      "notWhile": "Not while at war.",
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
      "price": "It is free. Cancelling it is free.",
      "effects": [ ]
    }
  ]
};
