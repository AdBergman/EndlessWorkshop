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
      "conditions": [ ],
      "instead": [ ],
      "eitherWay": false,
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
      "conditions": [
        {
          "text": "you have researched Lamp Lighting",
          "side": "proposer",
          "thing": {
            "kind": "technology",
            "key": "Tech_Lens",
            "name": "Ground Lens"
          },
          "mustNot": false,
          "factions": [ ],
          "givenBy": [ ]
        },
        {
          "text": "the other empire does not have the trait Stare",
          "side": "other",
          "thing": {
            "kind": "trait",
            "key": "Trait_Owl_Stare",
            "name": "Stare"
          },
          "mustNot": true,
          "factions": [
            {
              "kind": "majorFaction",
              "key": "Faction_Owl",
              "name": "Owl Court"
            }
          ],
          "givenBy": [ ]
        }
      ],
      "instead": [
        {
          "text": "you have the trait Sweet Talk",
          "side": "proposer",
          "thing": {
            "kind": "trait",
            "key": "Trait_Reed_Flattery",
            "name": "Sweet Talk"
          },
          "mustNot": false,
          "factions": [ ],
          "givenBy": [
            {
              "ref": {
                "kind": "technology",
                "key": "Tech_Mirror",
                "name": "Twin Mirror"
              },
              "era": 3,
              "factions": [
                {
                  "kind": "majorFaction",
                  "key": "Faction_Lantern",
                  "name": "Lantern Guild"
                }
              ]
            },
            {
              "ref": {
                "kind": "quest",
                "key": "Side_Reed_1",
                "name": "A Lost Slipper"
              },
              "factions": [
                {
                  "kind": "majorFaction",
                  "key": "Faction_Reed",
                  "name": "Reed Folk"
                }
              ]
            }
          ]
        }
      ],
      "eitherWay": true,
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
      "conditions": [ ],
      "instead": [ ],
      "eitherWay": false,
      "notIn": [ ],
      "effects": [ ]
    }
  ]
};
