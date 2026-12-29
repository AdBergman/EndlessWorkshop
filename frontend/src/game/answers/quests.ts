import type { QuestsAnswer } from "../questTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const quests: QuestsAnswer = {
  "stories": [
    {
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "chapters": 3,
      "quests": 3,
      "choices": 1
    },
    {
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Owl",
        "name": "Owl Court"
      },
      "chapters": 1,
      "quests": 3,
      "choices": 0
    },
    {
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "chapters": 3,
      "quests": 7,
      "choices": 3
    }
  ],
  "others": [
    {
      "ref": {
        "kind": "quest",
        "key": "Side_Reed_1",
        "name": "A Lost Slipper"
      },
      "group": "curiosity",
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
              "objective": null,
              "atOnce": true,
              "numbers": [ ],
              "price": [ ],
              "onlyIf": [ ],
              "needs": [ ],
              "last": true,
              "failsWhen": [ ]
            }
          ],
          "gives": {
            "shown": [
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
                ]
              }
            ],
            "notShown": [ ]
          }
        }
      ]
    },
    {
      "ref": {
        "kind": "quest",
        "key": "Side_Reed_2",
        "name": "A Lost Slipper"
      },
      "group": "hero",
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
              "objective": null,
              "atOnce": true,
              "numbers": [ ],
              "price": [ ],
              "onlyIf": [ ],
              "needs": [ ],
              "last": true,
              "failsWhen": [ ]
            }
          ],
          "gives": {
            "shown": [
              {
                "sort": "heroJoins",
                "things": [
                  {
                    "kind": "hero",
                    "key": "Hero_Pike",
                    "name": "Old Pike"
                  }
                ],
                "names": [ ],
                "gain": true,
                "does": [ ],
                "opens": [ ]
              }
            ],
            "notShown": [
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
                "opens": [ ],
                "atStart": true
              },
              {
                "sort": "statusEnds",
                "things": [
                  {
                    "kind": "status",
                    "key": "Status_Wide_Awake",
                    "name": "Wide Awake"
                  }
                ],
                "names": [ ],
                "where": "a unit, which one: Not known",
                "gain": false,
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
              }
            ]
          }
        }
      ]
    },
    {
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
              "needs": [ ],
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
    {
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
              "needs": [ ],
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
    }
  ]
};
