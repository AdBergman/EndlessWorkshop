import type { QuestAnswer } from "../questTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const questWithATask: QuestAnswer = {
  "ref": {
    "kind": "quest",
    "key": "Story_Reed_2_Loud",
    "name": "Bang the Drum"
  },
  "reachable": true,
  "group": "story",
  "place": {
    "faction": {
      "kind": "majorFaction",
      "key": "Faction_Reed",
      "name": "Reed Folk"
    },
    "chapter": 2,
    "step": 1,
    "after": [
      "Hit the drum"
    ]
  },
  "factions": [
    {
      "kind": "majorFaction",
      "key": "Faction_Reed",
      "name": "Reed Folk"
    }
  ],
  "question": [ ],
  "answers": [
    {
      "tasks": [
        {
          "objective": [
            {
              "text": "Use action \"Hush\" and pay"
            }
          ],
          "numbers": [ ],
          "story": [
            {
              "text": "Give … something for the noise."
            }
          ],
          "action": {
            "kind": "factionAction",
            "key": "Act_Hush",
            "name": "Hush"
          },
          "price": [
            {
              "what": "money",
              "of": {
                "kind": "term",
                "key": "GameDust",
                "name": "Copper"
              },
              "amount": {
                "value": 50
              }
            },
            {
              "what": "resource",
              "of": {
                "kind": "resource",
                "key": "Resource_Oil",
                "name": "Lamp Oil"
              },
              "amount": {
                "by": {
                  "count": "era",
                  "from": 1,
                  "values": [
                    100,
                    200,
                    400
                  ],
                  "lastHolds": true
                }
              }
            },
            {
              "what": "units"
            }
          ],
          "when": [ ],
          "needs": [
            "if the Hero chosen by the quest is Old Pike"
          ],
          "leadsTo": {
            "quest": {
              "kind": "quest",
              "key": "Story_Reed_3",
              "name": "Three Knocks"
            },
            "place": {
              "faction": {
                "kind": "majorFaction",
                "key": "Faction_Reed",
                "name": "Reed Folk"
              },
              "chapter": 3,
              "step": 1,
              "after": [ ]
            }
          },
          "ifItFails": {
            "quest": {
              "kind": "quest",
              "key": "Side_Reed_Again",
              "name": "Barefoot"
            },
            "place": {
              "faction": {
                "kind": "majorFaction",
                "key": "Faction_Reed",
                "name": "Reed Folk"
              },
              "chapter": 2,
              "step": 1,
              "after": [ ],
              "afterFailure": true
            }
          },
          "failsWhen": [
            "Fails if you turn the light on"
          ]
        }
      ],
      "gives": {
        "shown": [
          {
            "sort": "status",
            "things": [
              {
                "kind": "status",
                "key": "Status_Sulk",
                "name": "Sulking"
              }
            ],
            "names": [ ],
            "where": "Old Pike",
            "turns": 3,
            "gain": false,
            "does": [
              {
                "text": [
                  {
                    "text": "-1 Songs"
                  }
                ]
              }
            ],
            "opens": [ ]
          },
          {
            "sort": "status",
            "things": [
              {
                "kind": "status",
                "key": "Status_Wide_Awake",
                "name": "Wide Awake"
              }
            ],
            "names": [ ],
            "turns": 8,
            "gain": true,
            "mixed": true,
            "does": [
              {
                "text": [
                  {
                    "text": "+4 Songs"
                  }
                ]
              },
              {
                "text": [
                  {
                    "text": "-2 Naps"
                  }
                ]
              },
              {
                "text": [
                  {
                    "text": "+1 Yawns"
                  }
                ]
              },
              {
                "text": [
                  {
                    "text": "-1 Beds"
                  }
                ]
              }
            ],
            "moreLines": 1,
            "opens": [ ]
          },
          {
            "sort": "equipment",
            "things": [
              {
                "kind": "equipment",
                "key": "Equipment_Rod",
                "name": "Fishing Rod"
              },
              {
                "kind": "equipment",
                "key": "Equipment_Firefly",
                "name": "Firefly"
              }
            ],
            "names": [ ],
            "oneOf": true,
            "wornOnlyBy": {
              "Equipment_Rod": "Fisher"
            },
            "gain": true,
            "does": [ ],
            "opens": [ ]
          },
          {
            "sort": "amount",
            "things": [
              {
                "kind": "term",
                "key": "GameDust",
                "name": "Copper"
              }
            ],
            "names": [ ],
            "amount": {
              "value": 300
            },
            "gain": true,
            "does": [ ],
            "opens": [ ],
            "onlyIf": {
              "text": "your empire has the trait Sweet Talk",
              "factions": [ ],
              "had": true
            }
          },
          {
            "sort": "population",
            "things": [
              {
                "kind": "population",
                "key": "Population_Owls",
                "name": "Night Owls"
              }
            ],
            "names": [ ],
            "amount": {
              "value": -1
            },
            "where": "your capital",
            "gain": false,
            "does": [ ],
            "opens": [ ]
          }
        ],
        "notShown": [
          {
            "sort": "trait",
            "things": [
              {
                "kind": "trait",
                "key": "Trait_Reed_Flattery",
                "name": "Sweet Talk"
              }
            ],
            "names": [ ],
            "forGood": true,
            "does": [ ],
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
            "opens": [
              {
                "kind": "treaty",
                "key": "Treaty_Lamp_Loan",
                "name": "Lamp Loan"
              }
            ],
            "atStart": true
          },
          {
            "sort": "status",
            "things": [
              {
                "kind": "status",
                "key": "Status_Sulk",
                "name": "Sulking"
              }
            ],
            "names": [ ],
            "forGood": true,
            "gain": false,
            "does": [
              {
                "text": [
                  {
                    "text": "-1 Songs"
                  }
                ]
              }
            ],
            "opens": [ ]
          }
        ]
      }
    }
  ],
  "endsWhen": [ ],
  "opening": [ ],
  "talks": [ ],
  "inFiles": "values",
  "heading": {
    "title": "Bang the Drum · Reed Folk Quest | Endless Legend 2",
    "description": "Objective: Use action \"Hush\" and pay. Its reward and the next step."
  }
};
