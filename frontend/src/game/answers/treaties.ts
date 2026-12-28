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
      "toPropose": {
        "paidIn": {
          "kind": "term",
          "key": "GameInfluence",
          "name": "Say"
        },
        "base": 7,
        "perOpinion": 0,
        "lowest": 7,
        "highest": 7,
        "changes": [ ]
      },
      "conditions": [ ],
      "instead": [ ],
      "eitherWay": false,
      "notIn": [
        "War",
        "Truce"
      ],
      "ends": [
        {
          "kind": "treaty",
          "key": "Treaty_Lamp_Loan",
          "name": "Lamp Loan"
        }
      ],
      "effects": [ ],
      "notCertain": [ ]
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
      "toPropose": {
        "paidIn": {
          "kind": "term",
          "key": "GameInfluence",
          "name": "Say"
        },
        "base": 0,
        "perOpinion": 0,
        "lowest": 0,
        "highest": 0,
        "changes": [ ]
      },
      "toCancel": {
        "paidIn": {
          "kind": "term",
          "key": "GameInfluence",
          "name": "Say"
        },
        "base": 3,
        "perOpinion": 0.25,
        "lowest": 1,
        "highest": 28,
        "most": 90,
        "changes": [
          {
            "text": "twice as much at night",
            "factions": [ ]
          }
        ]
      },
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
          "givenBy": [ ],
          "amountNotKnown": false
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
          "givenBy": [ ],
          "amountNotKnown": false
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
          ],
          "amountNotKnown": false
        }
      ],
      "eitherWay": true,
      "notIn": [
        "War"
      ],
      "ends": [ ],
      "effects": [
        {
          "text": [
            {
              "text": "+2 Vision on the lamp"
            }
          ]
        }
      ],
      "notCertain": [ ]
    },
    {
      "ref": {
        "kind": "treaty",
        "key": "Treaty_Loud_Bell",
        "name": "Loud Bell"
      },
      "text": [
        {
          "text": "Everybody stops to listen."
        }
      ],
      "signedByBoth": true,
      "truce": 4,
      "toPropose": {
        "paidIn": {
          "kind": "term",
          "key": "GameInfluence",
          "name": "Say"
        },
        "base": 40,
        "perOpinion": 0.5,
        "lowest": 0,
        "highest": 90,
        "most": 90,
        "changes": [
          {
            "text": "twice as much during a truce",
            "factions": [ ]
          },
          {
            "text": "half as much if you have the trait Stare",
            "factions": [
              {
                "kind": "majorFaction",
                "key": "Faction_Owl",
                "name": "Owl Court"
              }
            ]
          }
        ]
      },
      "conditions": [
        {
          "text": "your public opinion about the other empire is not Frosty",
          "side": "proposer",
          "mustNot": true,
          "factions": [ ],
          "givenBy": [ ],
          "belowOpinion": -30,
          "amountNotKnown": false
        },
        {
          "text": "you lead the war score by some share",
          "side": "proposer",
          "mustNot": false,
          "factions": [ ],
          "givenBy": [ ],
          "amountNotKnown": true
        }
      ],
      "instead": [ ],
      "eitherWay": false,
      "notIn": [
        "Peace",
        "Truce"
      ],
      "ends": [ ],
      "effects": [ ],
      "notCertain": [
        "Not certain if it is possible in a truce: its rule forbids it, but it has a price for that."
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
      "toPropose": {
        "paidIn": {
          "kind": "term",
          "key": "GameInfluence",
          "name": "Say"
        },
        "base": 0,
        "perOpinion": 0,
        "lowest": 0,
        "highest": 0,
        "changes": [ ]
      },
      "toCancel": {
        "paidIn": {
          "kind": "term",
          "key": "GameInfluence",
          "name": "Say"
        },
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
      "ends": [ ],
      "effects": [ ],
      "notCertain": [
        "How much is not clear from the data."
      ]
    }
  ],
  "lowestOpinion": -100,
  "highestOpinion": 100
};
