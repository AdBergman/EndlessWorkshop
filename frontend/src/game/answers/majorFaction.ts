import type { MajorFactionAnswer } from "../factionTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const majorFaction: MajorFactionAnswer = {
  "ref": {
    "kind": "majorFaction",
    "key": "Faction_Reed",
    "name": "Reed Folk"
  },
  "quote": "Must you?",
  "introduction": [
    {
      "text": "Folk with big ears."
    }
  ],
  "summary": [
    {
      "text": "Turns light off."
    }
  ],
  "lore": [
    {
      "text": "It began with a lamp."
    }
  ],
  "affinity": "Quiet Side",
  "affinityEffects": [
    {
      "text": [
        {
          "text": "The Reed Folk cannot shout."
        }
      ]
    },
    {
      "text": [
        {
          "text": "+2 Songs at Dusk"
        }
      ]
    },
    {
      "text": [
        {
          "text": "+1 Damp if it rains"
        }
      ],
      "notInTooltip": true
    }
  ],
  "difficulty": "Hard",
  "archetype": "Neighbours",
  "archetypeText": [
    {
      "text": "They mean it."
    }
  ],
  "leader": "Old Rushes",
  "howItPlays": [
    {
      "title": "Hushed",
      "text": [
        {
          "text": "More of it."
        }
      ]
    }
  ],
  "traits": [
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Rope",
        "name": "Born with Rope"
      },
      "effects": [
        {
          "text": [
            {
              "text": "Knows how to tie a knot"
            }
          ]
        }
      ],
      "gives": [
        {
          "kind": "technology",
          "key": "Tech_Rope",
          "name": "Rope"
        }
      ],
      "statuses": [ ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Dark",
        "name": "Dark Nights"
      },
      "effects": [
        {
          "text": [
            {
              "text": "Lamps are a matter of opinion"
            }
          ]
        }
      ],
      "gives": [ ],
      "statuses": [ ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Moss",
        "name": "Moss Beds"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+3 Moss on Beds"
            }
          ],
          "notInTooltip": true
        }
      ],
      "gives": [ ],
      "statuses": [ ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Whisper",
        "name": "Whispers"
      },
      "text": [
        {
          "text": "They hear everything."
        }
      ],
      "effects": [
        {
          "text": [
            {
              "text": "+2 Ears"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Adds an effect to "
            },
            {
              "text": "Reed Torch",
              "bold": true
            },
            {
              "text": ":"
            }
          ]
        },
        {
          "text": [
            {
              "text": "+1 Whisper per Moth"
            }
          ],
          "under": true
        },
        {
          "text": [
            {
              "text": "+3 Moss on Beds"
            }
          ],
          "notInTooltip": true
        }
      ],
      "gives": [ ],
      "statuses": [ ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Feet",
        "name": "Cold Feet"
      },
      "effects": [
        {
          "text": [
            {
              "text": "Applies Sulking to everybody"
            }
          ]
        },
        {
          "text": [
            {
              "text": "-2 Songs on Beds"
            }
          ]
        },
        {
          "text": [
            {
              "text": "15 Moss per "
            },
            {
              "text": "Boot",
              "bold": true
            }
          ],
          "really": {
            "amount": "+10 Moss per Boot on Beds, +5 Damp per Boot on Beds"
          }
        }
      ],
      "gives": [ ],
      "statuses": [
        {
          "ref": {
            "kind": "status",
            "key": "Status_Sulk",
            "name": "Sulking"
          },
          "effects": [
            {
              "text": [
                {
                  "text": "-1 Songs"
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Supper",
        "name": "Late Supper"
      },
      "effects": [
        {
          "text": [
            {
              "text": "After a late Supper:"
            }
          ],
          "really": {
            "amount": "+4 Say per Course",
            "leftOpen": true
          }
        }
      ],
      "gives": [ ],
      "statuses": [ ]
    }
  ],
  "startsWith": [ ],
  "playedByTheComputer": [
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Moody",
        "name": "Moody"
      },
      "text": [
        {
          "text": "Never says why."
        }
      ]
    }
  ],
  "gauges": [ ],
  "beforeTheStances": {
    "title": "Undecided",
    "text": [
      {
        "text": "Nobody may do anything yet."
      }
    ]
  },
  "stances": [
    {
      "name": "Hushed",
      "forms": [
        {
          "openedBy": [
            {
              "quest": {
                "kind": "quest",
                "key": "Story_Reed_1_Next",
                "name": "Lights Out"
              },
              "answer": "Blow it out",
              "sometimes": false
            },
            {
              "quest": {
                "kind": "quest",
                "key": "Story_Reed_2_Quiet",
                "name": "Hush Now"
              },
              "answer": "Blow it out",
              "sometimes": false
            }
          ],
          "effects": [
            {
              "text": [
                {
                  "text": "+1 Lamp Cap"
                }
              ]
            },
            {
              "text": [
                {
                  "text": "+1 Yawns on Beds"
                }
              ]
            },
            {
              "text": [
                {
                  "text": "+2 Yawns where nobody hushes"
                }
              ]
            },
            {
              "text": [
                {
                  "text": "-10% Labour cost on "
                },
                {
                  "text": "Soup Kitchen",
                  "bold": true
                }
              ]
            }
          ],
          "actions": [
            {
              "action": {
                "kind": "factionAction",
                "key": "Act_Hush",
                "name": "Hush"
              },
              "clergy": "Applauded",
              "forbidden": false,
              "priceTimes": 0.5,
              "where": "settlement",
              "gives": [
                {
                  "text": [
                    {
                      "text": "+3 Naps on Village"
                    }
                  ]
                },
                {
                  "text": [
                    {
                      "text": "+4 Dreams on Village"
                    }
                  ]
                }
              ],
              "then": [
                {
                  "status": {
                    "kind": "status",
                    "key": "Status_Sulk",
                    "name": "Sulking"
                  },
                  "on": "settlements",
                  "turns": 4,
                  "text": [
                    {
                      "text": "It passes."
                    }
                  ],
                  "effects": [
                    {
                      "text": [
                        {
                          "text": "-1 Songs"
                        }
                      ]
                    }
                  ]
                }
              ],
              "councilEventChance": 0.25
            },
            {
              "action": {
                "kind": "factionAction",
                "key": "Act_Wave",
                "name": "Wave"
              },
              "clergy": "Shrugged At",
              "forbidden": false,
              "gives": [
                {
                  "text": [
                    {
                      "text": "+2 Hands"
                    }
                  ]
                }
              ],
              "then": [ ]
            }
          ]
        },
        {
          "openedBy": [
            {
              "quest": {
                "kind": "quest",
                "key": "Story_Reed_2_Quiet",
                "name": "Hush Now"
              },
              "answer": "Sit in the dark",
              "sometimes": true
            }
          ],
          "effects": [ ],
          "actions": [
            {
              "action": {
                "kind": "factionAction",
                "key": "Act_Hush",
                "name": "Hush"
              },
              "clergy": "Applauded",
              "forbidden": false,
              "gives": [ ],
              "then": [
                {
                  "status": {
                    "kind": "status",
                    "key": "Status_Sulk",
                    "name": "Sulking"
                  },
                  "on": "settlements",
                  "turns": 2,
                  "text": [
                    {
                      "text": "It passes."
                    }
                  ],
                  "effects": [
                    {
                      "text": [
                        {
                          "text": "-1 Songs"
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            {
              "action": {
                "kind": "factionAction",
                "key": "Act_Wave",
                "name": "Wave"
              },
              "clergy": "Shrugged At",
              "forbidden": false,
              "gives": [ ],
              "then": [ ]
            }
          ]
        }
      ]
    },
    {
      "name": "Loud",
      "forms": [
        {
          "openedBy": [
            {
              "quest": {
                "kind": "quest",
                "key": "Story_Reed_1_Next",
                "name": "Lights Out"
              },
              "answer": "Hit the drum",
              "sometimes": false
            }
          ],
          "effects": [ ],
          "actions": [
            {
              "action": {
                "kind": "factionAction",
                "key": "Act_Hush",
                "name": "Hush"
              },
              "clergy": "Frowned Upon",
              "forbidden": true,
              "gives": [ ],
              "then": [ ]
            },
            {
              "action": {
                "kind": "factionAction",
                "key": "Act_Wave",
                "name": "Wave"
              },
              "clergy": "Applauded",
              "forbidden": false,
              "gives": [ ],
              "then": [ ]
            }
          ]
        }
      ]
    }
  ],
  "actions": [
    {
      "ref": {
        "kind": "factionAction",
        "key": "Act_Hush",
        "name": "Hush"
      },
      "text": [
        {
          "text": "Everybody is quiet."
        }
      ],
      "costs": [
        {
          "amount": "12 + 2 × Moths",
          "currency": {
            "kind": "term",
            "key": "GameScience",
            "name": "Ideas"
          },
          "rises": {
            "base": 12,
            "by": [
              {
                "amount": 2,
                "per": "Moths",
                "perEra": false
              }
            ]
          }
        }
      ],
      "numbers": [
        {
          "unit": "turns",
          "name": "Length of a Hush",
          "amount": {
            "base": 5,
            "by": [
              {
                "amount": 5,
                "per": "Moths",
                "perEra": false
              }
            ]
          }
        },
        {
          "unit": "percent",
          "name": "Chance that somebody snores",
          "amount": {
            "base": 100,
            "by": [
              {
                "amount": -20,
                "per": "Moths",
                "perEra": false
              }
            ]
          }
        }
      ]
    },
    {
      "ref": {
        "kind": "factionAction",
        "key": "Act_Wave",
        "name": "Wave"
      },
      "text": [
        {
          "text": "Somebody waves back."
        }
      ],
      "costs": [
        {
          "amount": "20",
          "currency": {
            "kind": "term",
            "key": "GameDust",
            "name": "Copper"
          }
        }
      ],
      "numbers": [ ]
    }
  ],
  "otherPowers": [ ],
  "howProjectsArePaid": [
    {
      "text": "All Ideas of an evening go into it."
    }
  ],
  "highestLevel": 2,
  "prices": [
    {
      "text": "A Reed Torch costs 3 Copper to blow out, and 2 more for each one after the first, but never more than 9.",
      "rises": {
        "base": 1,
        "by": [
          {
            "amount": 2,
            "perEra": false
          }
        ],
        "most": 9
      },
      "changedBy": [
        {
          "by": {
            "kind": "status",
            "key": "Status_Sulk",
            "name": "Sulking"
          },
          "how": "share",
          "amount": -0.5
        }
      ]
    }
  ],
  "terms": [
    {
      "ref": {
        "kind": "term",
        "key": "GameWhisper",
        "name": "Murmur"
      },
      "text": [
        {
          "text": "The Reed Folk talk like this near a "
        },
        {
          "text": "wick",
          "link": {
            "kind": "term",
            "key": "BattleWick",
            "name": "Wick"
          }
        },
        {
          "text": "."
        }
      ]
    }
  ],
  "ownSeats": [ ],
  "units": [
    {
      "ref": {
        "kind": "unit",
        "key": "Unit_Heron",
        "name": "Heron"
      },
      "unitClass": {
        "kind": "unitClass",
        "key": "Class_Torch",
        "name": "Torchbearer"
      },
      "tier": 0,
      "health": 44,
      "fromTheStart": false,
      "era": 3
    }
  ],
  "heroes": [ ],
  "technologies": [
    {
      "ref": {
        "kind": "technology",
        "key": "Tech_Wick",
        "name": "Endless Wick"
      },
      "opens": [ ],
      "opensToo": [ ],
      "gives": [
        {
          "thing": {
            "kind": "trait",
            "key": "Trait_Lantern_Units",
            "name": "First Lights"
          }
        }
      ],
      "effects": [ ],
      "requires": [ ],
      "excludes": [ ],
      "sources": [
        {
          "way": "quest",
          "from": {
            "kind": "quest",
            "key": "Quest_Dark",
            "name": "Afraid of the Dark"
          },
          "answer": "Light a candle",
          "sometimes": false,
          "onlyFor": [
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
  "buildings": [
    {
      "ref": {
        "kind": "district",
        "key": "District_Torch",
        "name": "Reed Torch"
      },
      "costs": [
        {
          "purpose": "build",
          "amount": 6,
          "currency": {
            "kind": "resource",
            "key": "Resource_Moth",
            "name": "Moths"
          },
          "grows": {
            "from": 6,
            "by": [
              {
                "amount": 3,
                "per": "Reed Torch",
                "itself": true
              }
            ]
          }
        }
      ],
      "effects": [
        {
          "text": [
            {
              "text": "+3 "
            },
            {
              "text": " Soup for each adjacent Pond or Deep Pond",
              "icon": "FoodColored"
            }
          ],
          "change": {
            "how": "gives",
            "of": [
              "food"
            ]
          }
        }
      ],
      "givesUnits": [ ],
      "sources": [
        {
          "way": "quest",
          "from": {
            "kind": "quest",
            "key": "Quest_Dark",
            "name": "Afraid of the Dark"
          },
          "sometimes": false,
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Reed",
              "name": "Reed Folk"
            }
          ]
        }
      ]
    },
    {
      "ref": {
        "kind": "improvement",
        "key": "Improvement_Reed_Soup",
        "name": "Soup Kitchen"
      },
      "era": 1,
      "costs": [ ],
      "effects": [
        {
          "text": [
            {
              "text": "+15% "
            },
            {
              "text": " Soup in this City",
              "icon": "FoodColored"
            }
          ],
          "change": {
            "how": "gives",
            "of": [
              "food"
            ]
          }
        },
        {
          "text": [
            {
              "text": "+2 "
            },
            {
              "text": " Copper on Reed Torch",
              "icon": "DustColored"
            }
          ],
          "change": {
            "how": "gives",
            "of": [
              "dust"
            ]
          }
        },
        {
          "text": [
            {
              "text": "+1 Night Honey on Empire"
            }
          ]
        },
        {
          "text": [
            {
              "text": "-15% "
            },
            {
              "text": " Copper cost on ",
              "icon": "DustColored"
            },
            {
              "text": " Lamp Posts Districts",
              "icon": "Flame"
            }
          ],
          "change": {
            "how": "saves",
            "of": [
              "dust"
            ]
          }
        }
      ],
      "givesUnits": [ ],
      "forOthers": {
        "factions": 2,
        "era": 1,
        "same": false
      },
      "sources": [ ]
    }
  ],
  "sharedBuildings": [ ],
  "cannotHave": {
    "count": 1,
    "technologies": [ ],
    "buildings": [
      {
        "kind": "district",
        "key": "District_Post",
        "name": "Lamp Post"
      }
    ],
    "openedByPeoples": [
      {
        "kind": "improvement",
        "key": "Improvement_Perch",
        "name": "Long Perch"
      }
    ]
  },
  "populations": [ ],
  "story": {
    "starts": [
      {
        "speed": "Night",
        "turn": 5
      }
    ],
    "chapters": [
      {
        "number": 1,
        "steps": [
          [
            {
              "kind": "quest",
              "key": "Story_Reed_1",
              "name": "Lights Out"
            }
          ]
        ]
      },
      {
        "number": 2,
        "steps": [
          [
            {
              "kind": "quest",
              "key": "Story_Reed_2_Loud",
              "name": "Bang the Drum"
            },
            {
              "kind": "quest",
              "key": "Story_Reed_2_Quiet",
              "name": "Hush Now"
            }
          ]
        ]
      },
      {
        "number": 3,
        "steps": [
          [
            {
              "kind": "quest",
              "key": "Story_Reed_3",
              "name": "Three Knocks"
            }
          ],
          [
            {
              "kind": "quest",
              "key": "Story_Reed_3_Open",
              "name": "Somebody Is There"
            },
            {
              "kind": "quest",
              "key": "Story_Reed_3_Shut",
              "name": "Nobody Is There"
            }
          ]
        ]
      }
    ],
    "sideQuests": [
      {
        "kind": "quest",
        "key": "Side_Reed_1",
        "name": "A Lost Slipper"
      }
    ]
  },
  "versions": [
    {
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Owl",
        "name": "Owl Court"
      },
      "isTheOriginal": false,
      "onlyThere": [
        {
          "kind": "trait",
          "key": "Trait_Owl_Stare",
          "name": "Stare"
        }
      ],
      "onlyHere": [
        {
          "kind": "trait",
          "key": "Trait_Reed_Dark",
          "name": "Dark Nights"
        },
        {
          "kind": "trait",
          "key": "Trait_Reed_Whisper",
          "name": "Whispers"
        },
        {
          "kind": "trait",
          "key": "Trait_Reed_Feet",
          "name": "Cold Feet"
        },
        {
          "kind": "trait",
          "key": "Trait_Reed_Supper",
          "name": "Late Supper"
        }
      ]
    }
  ],
  "inFiles": "onlyAskedFor"
};
