import type { EventsAnswer } from "../eventTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const events: EventsAnswer = {
  "events": [
    {
      "ref": {
        "kind": "narrativeEvent",
        "key": "Event_Visit",
        "name": "A Visit"
      },
      "moment": "doomwraith",
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        }
      ],
      "notFor": [ ],
      "answers": [
        {
          "word": "Feed them",
          "onlyIf": [ ],
          "onlyFor": [ ],
          "notFor": [ ],
          "gives": {
            "shown": [
              {
                "sort": "amount",
                "things": [
                  {
                    "kind": "term",
                    "key": "GameFood",
                    "name": "Soup"
                  }
                ],
                "names": [ ],
                "amount": {
                  "value": -20
                },
                "noUseFor": [
                  {
                    "kind": "majorFaction",
                    "key": "Faction_Owl",
                    "name": "Owl Court"
                  }
                ],
                "where": "your capital",
                "gain": false,
                "does": [ ],
                "opens": [ ]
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
                "where": "the territory of your City or Camp under Doomwraith Influence",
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
                "where": "all Cities and Camps that you have then",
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
                "where": "an army, which one: Not known",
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
            ],
            "notShown": [ ]
          },
          "costs": true
        }
      ]
    },
    {
      "ref": {
        "kind": "narrativeEvent",
        "key": "Event_Storm",
        "name": "The Long Storm"
      },
      "moment": "turnBegins",
      "onlyFor": [ ],
      "notFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Owl",
          "name": "Owl Court"
        }
      ],
      "answers": [
        {
          "word": "Hide",
          "onlyIf": [
            "you have not learned to hide yet",
            "you have a table"
          ],
          "onlyFor": [ ],
          "notFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Lantern",
              "name": "Lantern Guild"
            },
            {
              "kind": "majorFaction",
              "key": "Faction_Reed",
              "name": "Reed Folk"
            }
          ],
          "gives": {
            "shown": [
              {
                "sort": "equipment",
                "things": [
                  {
                    "kind": "equipment",
                    "key": "Equipment_Rod",
                    "name": "Fishing Rod"
                  }
                ],
                "names": [ ],
                "gain": true,
                "does": [ ],
                "text": [
                  {
                    "text": "Catches moths, too."
                  }
                ],
                "opens": [ ]
              }
            ],
            "notShown": [ ]
          },
          "lasting": true
        },
        {
          "word": "Dance",
          "onlyIf": [ ],
          "onlyFor": [ ],
          "notFor": [ ],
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
                "where": "the settlement of the event",
                "turns": 5,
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
                "sort": "enemyArmy",
                "things": [
                  {
                    "kind": "unit",
                    "key": "Unit_Heron",
                    "name": "Heron"
                  }
                ],
                "names": [ ],
                "gain": false,
                "does": [ ],
                "opens": [ ]
              }
            ],
            "notShown": [ ]
          },
          "costs": true
        }
      ]
    }
  ]
};
