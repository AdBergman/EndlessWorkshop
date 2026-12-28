import type { QuestSearchAnswer } from "../questSearchTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const questSearch: QuestSearchAnswer = {
  "q": "marsh",
  "quests": {
    "found": 3,
    "hits": [
      {
        "row": {
          "ref": {
            "kind": "quest",
            "key": "Quest_Marsh_2",
            "name": "The Third Voice"
          },
          "group": "village",
          "factions": null,
          "minorFaction": {
            "kind": "minorFaction",
            "key": "Minor_Marsh",
            "name": "Marsh Choir"
          },
          "endsWhen": [ ],
          "answers": [
            {
              "tasks": [
                {
                  "objective": null,
                  "atOnce": true,
                  "numbers": [ ],
                  "price": [ ],
                  "onlyIf": [ ],
                  "where": [ ],
                  "last": true,
                  "failsWhen": [ ]
                }
              ],
              "gives": {
                "shown": [
                  {
                    "sort": "technology",
                    "things": [
                      {
                        "kind": "technology",
                        "key": "Tech_Mirror",
                        "name": "Twin Mirror"
                      }
                    ],
                    "names": [ ],
                    "noUseFor": [
                      {
                        "kind": "majorFaction",
                        "key": "Faction_Reed",
                        "name": "Reed Folk"
                      },
                      {
                        "kind": "majorFaction",
                        "key": "Faction_Owl",
                        "name": "Owl Court"
                      }
                    ],
                    "gain": true,
                    "does": [
                      {
                        "text": [
                          {
                            "text": "Strangers offer to carry the lamp"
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
                        "key": "Status_Broth",
                        "name": "Broth"
                      }
                    ],
                    "names": [ ],
                    "noUseFor": [
                      {
                        "kind": "majorFaction",
                        "key": "Faction_Owl",
                        "name": "Owl Court"
                      }
                    ],
                    "gain": true,
                    "does": [
                      {
                        "text": [
                          {
                            "text": "-2 "
                          },
                          {
                            "text": " Soup",
                            "icon": "FoodColored"
                          }
                        ],
                        "change": {
                          "how": "takes",
                          "of": [
                            "food"
                          ]
                        }
                      }
                    ],
                    "opens": [ ]
                  },
                  {
                    "sort": "trait",
                    "things": [
                      {
                        "kind": "trait",
                        "key": "Trait_Broth",
                        "name": "Broth for All"
                      }
                    ],
                    "names": [ ],
                    "forGood": true,
                    "gain": true,
                    "does": [
                      {
                        "text": [
                          {
                            "text": "When it rains:"
                          }
                        ],
                        "notInTooltip": true
                      },
                      {
                        "text": [
                          {
                            "text": "+2 "
                          },
                          {
                            "text": " Soup",
                            "icon": "FoodColored"
                          }
                        ],
                        "under": true,
                        "notInTooltip": true,
                        "change": {
                          "how": "gives",
                          "of": [
                            "food"
                          ]
                        }
                      }
                    ],
                    "opens": [ ]
                  },
                  {
                    "sort": "trait",
                    "things": [
                      {
                        "kind": "trait",
                        "key": "Trait_Fast",
                        "name": "Fasting"
                      }
                    ],
                    "names": [ ],
                    "forGood": true,
                    "gain": false,
                    "does": [
                      {
                        "text": [
                          {
                            "text": "-1 "
                          },
                          {
                            "text": " Soup",
                            "icon": "FoodColored"
                          }
                        ],
                        "notInTooltip": true,
                        "change": {
                          "how": "takes",
                          "of": [
                            "food"
                          ]
                        }
                      }
                    ],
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
                      "value": 20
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
                        "key": "GameInfluence",
                        "name": "Say"
                      }
                    ],
                    "names": [ ],
                    "amount": {
                      "value": 4
                    },
                    "gain": true,
                    "does": [ ],
                    "opens": [ ],
                    "onlyIf": {
                      "factions": [ ],
                      "had": true
                    }
                  }
                ],
                "notShown": [ ]
              }
            }
          ]
        },
        "spot": {
          "in": "faction"
        }
      },
      {
        "row": {
          "ref": {
            "kind": "quest",
            "key": "Quest_Marsh_1",
            "name": "The Third Voice"
          },
          "group": "village",
          "factions": [
            {
              "kind": "majorFaction",
              "key": "Faction_Lantern",
              "name": "Lantern Guild"
            }
          ],
          "customFaction": true,
          "minorFaction": {
            "kind": "minorFaction",
            "key": "Minor_Marsh",
            "name": "Marsh Choir"
          },
          "endsWhen": [
            {
              "failed": true,
              "text": "Somebody sings a wrong note"
            },
            {
              "failed": false,
              "text": "The marsh dries up"
            }
          ],
          "answers": [
            {
              "tasks": [
                {
                  "objective": null,
                  "atOnce": true,
                  "numbers": [ ],
                  "price": [ ],
                  "onlyIf": [ ],
                  "where": [ ],
                  "last": true,
                  "failsWhen": [ ]
                }
              ],
              "gives": {
                "shown": [
                  {
                    "sort": "pacification",
                    "things": [ ],
                    "names": [ ],
                    "where": "the choir that asks",
                    "gain": true,
                    "does": [ ],
                    "opens": [ ]
                  }
                ],
                "notShown": [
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
                      "value": 7
                    },
                    "gain": true,
                    "does": [ ],
                    "opens": [ ],
                    "onlyIf": {
                      "text": "somebody listens and your faction has the affinity of the Reed Folk",
                      "factions": [ ]
                    }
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
                      "value": 50,
                      "percent": true
                    },
                    "gain": true,
                    "does": [ ],
                    "opens": [ ],
                    "onlyIf": {
                      "text": "somebody listens and your faction does not have the affinity of the Reed Folk",
                      "factions": [ ]
                    }
                  },
                  {
                    "sort": "amount",
                    "things": [
                      {
                        "kind": "term",
                        "key": "GameInfluence",
                        "name": "Say"
                      }
                    ],
                    "names": [ ],
                    "amount": {
                      "value": 3
                    },
                    "gain": true,
                    "does": [ ],
                    "opens": [ ],
                    "onlyIf": {
                      "text": "your faction does not have the affinity of the Reed Folk",
                      "not": true,
                      "factions": [
                        {
                          "kind": "majorFaction",
                          "key": "Faction_Reed",
                          "name": "Reed Folk"
                        }
                      ]
                    }
                  }
                ]
              }
            }
          ]
        },
        "spot": {
          "in": "faction"
        }
      },
      {
        "row": {
          "ref": {
            "kind": "quest",
            "key": "Story_Reed_3_Shut",
            "name": "Nobody Is There"
          },
          "group": "story",
          "place": {
            "faction": {
              "kind": "majorFaction",
              "key": "Faction_Reed",
              "name": "Reed Folk"
            },
            "chapter": 3,
            "step": 1,
            "after": [
              "Bolt the door"
            ]
          },
          "factions": [
            {
              "kind": "majorFaction",
              "key": "Faction_Reed",
              "name": "Reed Folk"
            }
          ],
          "endsWhen": [ ],
          "answers": [
            {
              "tasks": [
                {
                  "objective": [
                    {
                      "text": "Tell the Marsh Choir"
                    }
                  ],
                  "numbers": [ ],
                  "price": [ ],
                  "onlyIf": [
                    "the Marsh Choir is awake"
                  ],
                  "where": [ ],
                  "last": true,
                  "failsWhen": [ ]
                },
                {
                  "objective": [
                    {
                      "text": "Go to bed"
                    }
                  ],
                  "numbers": [ ],
                  "price": [ ],
                  "onlyIf": [ ],
                  "where": [ ],
                  "instead": "otherwise",
                  "last": true,
                  "failsWhen": [ ]
                }
              ],
              "gives": {
                "shown": [ ],
                "notShown": [ ]
              }
            }
          ]
        },
        "spot": {
          "in": "task",
          "answer": 0,
          "task": 0,
          "line": "Tell the Marsh Choir"
        }
      }
    ]
  },
  "events": {
    "found": 0,
    "hits": [ ]
  }
};
