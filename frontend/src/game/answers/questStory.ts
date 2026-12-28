import type { QuestStoryAnswer } from "../questTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const questStory: QuestStoryAnswer = {
  "faction": {
    "kind": "majorFaction",
    "key": "Faction_Reed",
    "name": "Reed Folk"
  },
  "starts": [
    {
      "speed": "Night",
      "turn": 5
    }
  ],
  "chapters": 3,
  "quests": 7,
  "choices": 3,
  "steps": [
    {
      "quest": {
        "kind": "quest",
        "key": "Story_Reed_1",
        "name": "Lights Out"
      },
      "place": {
        "faction": {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        },
        "chapter": 1,
        "step": 1,
        "after": [ ]
      },
      "answers": [
        {
          "tasks": [
            {
              "objective": [
                {
                  "text": "Have at least 3 "
                },
                {
                  "text": "Flame Wicks for 1 turn",
                  "icon": "Flame"
                }
              ],
              "numbers": [
                {
                  "number": 3,
                  "turns": 1
                },
                {
                  "number": 5,
                  "turns": 1
                }
              ],
              "story": [
                {
                  "text": "Get enough "
                },
                {
                  "text": "Wicks",
                  "bold": true
                },
                {
                  "text": " together."
                }
              ],
              "price": [ ],
              "onlyIf": [ ],
              "where": [ ],
              "leadsTo": {
                "quest": {
                  "kind": "quest",
                  "key": "Story_Reed_1_Next",
                  "name": "Lights Out"
                },
                "place": {
                  "faction": {
                    "kind": "majorFaction",
                    "key": "Faction_Reed",
                    "name": "Reed Folk"
                  },
                  "chapter": 1,
                  "step": 2,
                  "after": [ ]
                }
              },
              "failsWhen": [ ]
            }
          ],
          "gives": {
            "shown": [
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
                },
                "gain": true,
                "does": [ ],
                "opens": [ ]
              }
            ],
            "notShown": [ ]
          }
        }
      ],
      "roads": [ ]
    },
    {
      "quest": {
        "kind": "quest",
        "key": "Story_Reed_1_Next",
        "name": "Lights Out"
      },
      "place": {
        "faction": {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        },
        "chapter": 1,
        "step": 2,
        "after": [ ]
      },
      "answers": [
        {
          "word": "Blow it out",
          "tasks": [
            {
              "objective": null,
              "atOnce": true,
              "numbers": [ ],
              "price": [ ],
              "onlyIf": [ ],
              "where": [ ],
              "leadsTo": {
                "quest": {
                  "kind": "quest",
                  "key": "Story_Reed_2_Quiet",
                  "name": "Hush Now"
                },
                "place": {
                  "faction": {
                    "kind": "majorFaction",
                    "key": "Faction_Reed",
                    "name": "Reed Folk"
                  },
                  "chapter": 2,
                  "step": 1,
                  "after": [
                    "Blow it out"
                  ]
                }
              },
              "failsWhen": [ ]
            }
          ],
          "gives": {
            "shown": [
              {
                "sort": "stance",
                "things": [ ],
                "names": [
                  "Hushed"
                ],
                "does": [ ],
                "opens": [ ]
              }
            ],
            "notShown": [ ]
          }
        },
        {
          "word": "Hit the drum",
          "tasks": [
            {
              "objective": null,
              "atOnce": true,
              "numbers": [ ],
              "price": [ ],
              "onlyIf": [
                "nobody sleeps"
              ],
              "where": [ ],
              "leadsTo": {
                "quest": {
                  "kind": "quest",
                  "key": "Story_Reed_2_Loud",
                  "name": "Bang the Drum"
                },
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
                }
              },
              "failsWhen": [ ]
            }
          ],
          "gives": {
            "shown": [
              {
                "sort": "stance",
                "things": [ ],
                "names": [
                  "Loud"
                ],
                "does": [ ],
                "opens": [ ]
              }
            ],
            "notShown": [ ]
          }
        }
      ],
      "roads": [
        {
          "after": [
            "Blow it out"
          ],
          "steps": [
            {
              "quest": {
                "kind": "quest",
                "key": "Story_Reed_2_Quiet",
                "name": "Hush Now"
              },
              "place": {
                "faction": {
                  "kind": "majorFaction",
                  "key": "Faction_Reed",
                  "name": "Reed Folk"
                },
                "chapter": 2,
                "step": 1,
                "after": [
                  "Blow it out"
                ]
              },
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
                      "failsWhen": [ ]
                    }
                  ],
                  "gives": {
                    "shown": [
                      {
                        "sort": "stance",
                        "things": [ ],
                        "names": [
                          "Hushed"
                        ],
                        "does": [ ],
                        "opens": [ ]
                      }
                    ],
                    "notShown": [ ]
                  }
                },
                {
                  "word": "Sit in the dark",
                  "tasks": [
                    {
                      "objective": null,
                      "atOnce": true,
                      "numbers": [ ],
                      "price": [ ],
                      "onlyIf": [ ],
                      "where": [ ],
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
                      "failsWhen": [ ],
                      "gives": {
                        "shown": [
                          {
                            "sort": "stance",
                            "things": [ ],
                            "names": [
                              "Hushed"
                            ],
                            "does": [ ],
                            "opens": [ ]
                          }
                        ],
                        "notShown": [ ]
                      }
                    },
                    {
                      "objective": null,
                      "atOnce": true,
                      "numbers": [ ],
                      "price": [ ],
                      "onlyIf": [
                        "it is night"
                      ],
                      "where": [ ],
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
                      "failsWhen": [ ],
                      "gives": {
                        "shown": [ ],
                        "notShown": [ ]
                      }
                    }
                  ]
                }
              ],
              "roads": [ ]
            }
          ]
        },
        {
          "after": [
            "Hit the drum"
          ],
          "steps": [
            {
              "quest": {
                "kind": "quest",
                "key": "Story_Reed_2_Loud",
                "name": "Bang the Drum"
              },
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
                      "onlyIf": [ ],
                      "where": [
                        "the Hero the quest picks is Old Pike"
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
                        "You turn the light on"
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
              "roads": [ ]
            }
          ]
        }
      ]
    },
    {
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
      },
      "answers": [
        {
          "word": "Open the door",
          "tasks": [
            {
              "objective": null,
              "atOnce": true,
              "numbers": [ ],
              "price": [ ],
              "onlyIf": [ ],
              "where": [ ],
              "leadsTo": {
                "quest": {
                  "kind": "quest",
                  "key": "Story_Reed_3_Open",
                  "name": "Somebody Is There"
                },
                "place": {
                  "faction": {
                    "kind": "majorFaction",
                    "key": "Faction_Reed",
                    "name": "Reed Folk"
                  },
                  "chapter": 3,
                  "step": 1,
                  "after": [
                    "Open the door"
                  ]
                }
              },
              "failsWhen": [ ]
            }
          ],
          "gives": {
            "shown": [
              {
                "sort": "heroJoins",
                "things": [ ],
                "names": [
                  "The Slipperer"
                ],
                "level": {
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
                },
                "gain": true,
                "does": [ ],
                "opens": [ ]
              },
              {
                "sort": "leader",
                "things": [ ],
                "names": [
                  "Judge Hoo"
                ],
                "does": [ ],
                "opens": [ ]
              }
            ],
            "notShown": [ ]
          }
        },
        {
          "word": "Bolt the door",
          "tasks": [
            {
              "objective": null,
              "atOnce": true,
              "numbers": [ ],
              "price": [ ],
              "onlyIf": [ ],
              "where": [ ],
              "leadsTo": {
                "quest": {
                  "kind": "quest",
                  "key": "Story_Reed_3_Shut",
                  "name": "Nobody Is There"
                },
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
                }
              },
              "failsWhen": [ ]
            }
          ],
          "gives": {
            "shown": [
              {
                "sort": "councilSeat",
                "things": [ ],
                "names": [
                  "Seat of the Oil"
                ],
                "gain": true,
                "does": [ ],
                "opens": [ ]
              },
              {
                "sort": "empireEffect",
                "things": [ ],
                "names": [ ],
                "does": [
                  {
                    "text": [
                      {
                        "text": "+1 Moon"
                      }
                    ]
                  }
                ],
                "opens": [ ]
              },
              {
                "sort": "priceChange",
                "things": [ ],
                "names": [ ],
                "amount": {
                  "value": -50,
                  "percent": true
                },
                "gain": true,
                "does": [
                  {
                    "text": [
                      {
                        "text": "-50% cost on Hush"
                      }
                    ]
                  }
                ],
                "opens": [ ]
              },
              {
                "sort": "notableJoins",
                "things": [
                  {
                    "kind": "notable",
                    "key": "Notable_Candle",
                    "name": "Aunt Candle"
                  }
                ],
                "names": [ ],
                "gain": true,
                "does": [
                  {
                    "text": [
                      {
                        "text": "+5 Warm Nights"
                      }
                    ]
                  },
                  {
                    "text": [
                      {
                        "text": "+3 "
                      },
                      {
                        "text": " Copper on Reed Torch",
                        "icon": "DustColored"
                      }
                    ]
                  },
                  {
                    "text": [
                      {
                        "text": "-10% "
                      },
                      {
                        "text": " Soup consumption",
                        "icon": "FoodColored"
                      }
                    ]
                  }
                ],
                "opens": [ ]
              }
            ],
            "notShown": [ ]
          }
        }
      ],
      "roads": [
        {
          "after": [
            "Open the door"
          ],
          "steps": [
            {
              "quest": {
                "kind": "quest",
                "key": "Story_Reed_3_Open",
                "name": "Somebody Is There"
              },
              "place": {
                "faction": {
                  "kind": "majorFaction",
                  "key": "Faction_Reed",
                  "name": "Reed Folk"
                },
                "chapter": 3,
                "step": 1,
                "after": [
                  "Open the door"
                ]
              },
              "answers": [
                {
                  "tasks": [
                    {
                      "objective": [
                        {
                          "text": "Stand at the door"
                        }
                      ],
                      "numbers": [ ],
                      "price": [ ],
                      "onlyIf": [ ],
                      "where": [
                        "the tile has a door"
                      ],
                      "last": true,
                      "failsWhen": [ ],
                      "gives": {
                        "shown": [
                          {
                            "sort": "army",
                            "things": [
                              {
                                "kind": "unit",
                                "key": "Unit_Heron",
                                "name": "Heron"
                              }
                            ],
                            "names": [ ],
                            "gain": true,
                            "does": [ ],
                            "opens": [ ]
                          }
                        ],
                        "notShown": [ ]
                      }
                    },
                    {
                      "objective": [
                        {
                          "text": "Look through the window"
                        }
                      ],
                      "numbers": [ ],
                      "price": [ ],
                      "onlyIf": [ ],
                      "where": [
                        "the tile has a window"
                      ],
                      "last": true,
                      "failsWhen": [ ],
                      "gives": {
                        "shown": [
                          {
                            "sort": "amount",
                            "things": [
                              {
                                "kind": "resource",
                                "key": "Resource_Oil",
                                "name": "Lamp Oil"
                              }
                            ],
                            "names": [ ],
                            "amount": {
                              "by": {
                                "count": "tidefalls",
                                "from": 0,
                                "values": [
                                  -5,
                                  -10
                                ]
                              }
                            },
                            "gain": false,
                            "does": [ ],
                            "opens": [ ]
                          }
                        ],
                        "notShown": [ ]
                      }
                    },
                    {
                      "objective": [
                        {
                          "text": "Wait"
                        }
                      ],
                      "numbers": [ ],
                      "price": [ ],
                      "onlyIf": [ ],
                      "where": [ ],
                      "instead": "noPlace",
                      "last": true,
                      "failsWhen": [ ],
                      "gives": {
                        "shown": [
                          {
                            "sort": "enemyArmy",
                            "things": [
                              {
                                "kind": "unit",
                                "key": "Unit_Heron",
                                "name": "Heron"
                              },
                              {
                                "kind": "unit",
                                "key": "Unit_Heron",
                                "name": "Heron"
                              }
                            ],
                            "names": [ ],
                            "amount": {
                              "value": 1
                            },
                            "more": 2,
                            "gain": false,
                            "does": [ ],
                            "opens": [ ]
                          }
                        ],
                        "notShown": [ ]
                      }
                    }
                  ]
                }
              ],
              "roads": [ ]
            }
          ]
        },
        {
          "after": [
            "Bolt the door"
          ],
          "steps": [
            {
              "quest": {
                "kind": "quest",
                "key": "Story_Reed_3_Shut",
                "name": "Nobody Is There"
              },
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
              ],
              "roads": [ ]
            }
          ]
        }
      ]
    }
  ],
  "afterFailure": [
    {
      "of": {
        "quest": {
          "kind": "quest",
          "key": "Story_Reed_2_Loud",
          "name": "Bang the Drum"
        },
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
        }
      },
      "steps": [
        {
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
          },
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
                "shown": [ ],
                "notShown": [ ]
              }
            }
          ],
          "roads": [ ]
        }
      ]
    }
  ]
};
