import type { WinningAnswer } from "../winningTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const winning: WinningAnswer = {
  "reckoning": {
    "event": "The Owls Ask",
    "tidefall": 2,
    "onYourPath": [
      {
        "text": [
          {
            "text": "+4 Opinion"
          }
        ]
      }
    ],
    "onAnother": [
      {
        "text": [
          {
            "text": "-9 Opinion"
          }
        ]
      }
    ]
  },
  "turnsToHold": 8,
  "paths": [
    {
      "ref": {
        "kind": "victoryPath",
        "key": "Path_Bright",
        "name": "Outshine"
      },
      "text": [
        {
          "text": "Let them see it from afar."
        }
      ],
      "conditions": [
        {
          "ref": {
            "kind": "victoryCondition",
            "key": "Goal_Lenses",
            "name": "Clear Sight"
          },
          "text": [
            {
              "text": "Research 2 "
            },
            {
              "text": "lenses",
              "link": {
                "kind": "technology",
                "key": "Tech_Lens",
                "name": "Ground Lens"
              }
            },
            {
              "text": "."
            }
          ],
          "technologies": [
            {
              "kind": "technology",
              "key": "Tech_Lens",
              "name": "Ground Lens"
            },
            {
              "kind": "technology",
              "key": "Tech_Mirror",
              "name": "Twin Mirror"
            }
          ]
        },
        {
          "ref": {
            "kind": "victoryCondition",
            "key": "Goal_Choirs",
            "name": "Good Company"
          },
          "text": [
            {
              "text": "Sing with"
            }
          ],
          "byMap": {
            "rule": {
              "share": 6,
              "plus": 1,
              "always": 0.75
            },
            "unit": [
              {
                "text": "choirs",
                "bold": true
              },
              {
                "text": " of your neighbours."
              }
            ]
          },
          "technologies": [ ],
          "pacifying": {
            "cannotParley": [
              {
                "kind": "majorFaction",
                "key": "Faction_Owl",
                "name": "Owl Court"
              }
            ],
            "cannotBribe": [
              {
                "kind": "majorFaction",
                "key": "Faction_Owl",
                "name": "Owl Court"
              }
            ],
            "rebuilding": true,
            "cheaper": [
              {
                "way": "bribe",
                "change": {
                  "times": 0.75,
                  "by": {
                    "kind": "trait",
                    "key": "Trait_Reed_Flattery",
                    "name": "Sweet Talk"
                  },
                  "quest": {
                    "kind": "quest",
                    "key": "Side_Reed_1",
                    "name": "A Lost Slipper"
                  },
                  "onlyFor": [
                    {
                      "kind": "majorFaction",
                      "key": "Faction_Reed",
                      "name": "Reed Folk"
                    }
                  ]
                }
              },
              {
                "way": "bribe",
                "change": {
                  "times": 0.75,
                  "by": {
                    "kind": "technology",
                    "key": "Tech_Mirror",
                    "name": "Twin Mirror"
                  },
                  "era": 3,
                  "onlyFor": [
                    {
                      "kind": "majorFaction",
                      "key": "Faction_Lantern",
                      "name": "Lantern Guild"
                    }
                  ]
                }
              },
              {
                "way": "rebuilding",
                "change": {
                  "times": 0,
                  "by": {
                    "kind": "trait",
                    "key": "Trait_Reed_Flattery",
                    "name": "Sweet Talk"
                  },
                  "quest": {
                    "kind": "quest",
                    "key": "Side_Reed_1",
                    "name": "A Lost Slipper"
                  },
                  "onlyFor": [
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
      ],
      "gives": [
        {
          "ref": {
            "kind": "trait",
            "key": "Trait_Ladders",
            "name": "Long Ladders"
          },
          "effects": [
            {
              "text": [
                {
                  "text": "+3 Songs"
                }
              ]
            }
          ],
          "opens": [ ]
        }
      ],
      "fromQuests": [
        {
          "trait": {
            "kind": "trait",
            "key": "Trait_Lantern_Shoes",
            "name": "New Shoes"
          },
          "quest": {
            "kind": "quest",
            "key": "Story_Lantern",
            "name": "A Long Evening"
          },
          "factions": [
            {
              "kind": "majorFaction",
              "key": "Faction_Lantern",
              "name": "Lantern Guild"
            }
          ],
          "customFaction": false
        }
      ]
    },
    {
      "ref": {
        "kind": "victoryPath",
        "key": "Path_Late",
        "name": "Outlast"
      },
      "conditions": [
        {
          "ref": {
            "kind": "victoryCondition",
            "key": "Goal_Owls",
            "name": "Full House"
          },
          "text": [
            {
              "text": "Have 40 Owls."
            }
          ],
          "technologies": [ ]
        },
        {
          "ref": {
            "kind": "victoryCondition",
            "key": "Goal_Torches",
            "name": "Torchlight"
          },
          "text": [
            {
              "text": "Build 3 Reed Torches."
            }
          ],
          "technologies": [ ],
          "monument": {
            "building": {
              "kind": "district",
              "key": "District_Torch",
              "name": "Reed Torch"
            },
            "count": 3,
            "price": [
              {
                "amount": 18,
                "currency": {
                  "kind": "resource",
                  "key": "Resource_Moth",
                  "name": "Moths"
                }
              }
            ]
          }
        }
      ],
      "gives": [
        {
          "ref": {
            "kind": "trait",
            "key": "Trait_Torches",
            "name": "Torches for All"
          },
          "effects": [ ],
          "opens": [
            {
              "kind": "district",
              "key": "District_Torch",
              "name": "Reed Torch"
            }
          ]
        }
      ],
      "fromQuests": [ ]
    }
  ],
  "otherWays": [
    {
      "key": "Way_Alone",
      "name": "Last Light",
      "text": [
        {
          "text": "Be the last one awake."
        }
      ],
      "atTheLastTurn": false
    },
    {
      "key": "Way_Clock",
      "name": "Until Morning",
      "text": [
        {
          "text": "Have the most light when the night is over."
        }
      ],
      "atTheLastTurn": true
    }
  ],
  "sharedVictory": {
    "kind": "treaty",
    "key": "Treaty_SharedVictory",
    "name": "Shared Lamp"
  },
  "maps": [
    {
      "name": "One Lake",
      "tidefalls": [
        {
          "from": 10,
          "to": 14
        },
        {
          "from": 30,
          "to": 40
        },
        {
          "from": 90,
          "to": 90
        }
      ]
    },
    {
      "name": "Puddles",
      "tidefalls": [
        {
          "from": 5,
          "to": 6
        },
        {
          "from": 30,
          "to": 40
        },
        {
          "from": 90,
          "to": 90
        }
      ]
    },
    {
      "name": "Any",
      "tidefalls": null
    }
  ],
  "deeds": [
    {
      "ref": {
        "kind": "deed",
        "key": "Deed_First",
        "name": "First Light"
      },
      "text": [
        {
          "text": "Be the first to light 12 Beacons."
        }
      ],
      "tidefall": 1,
      "effects": [ ],
      "protectorateSlots": 1,
      "heroes": {
        "amount": 2,
        "fromLevel": 8,
        "toLevel": 8
      }
    },
    {
      "ref": {
        "kind": "deed",
        "key": "Deed_Second",
        "name": "Second Wind"
      },
      "text": [
        {
          "text": "Be the first to stay awake for 5 Nights."
        }
      ],
      "tidefall": 2,
      "effects": [
        {
          "text": [
            {
              "text": "+1 Songs outside battle"
            }
          ]
        }
      ]
    }
  ],
  "difficulties": [
    {
      "key": "Difficulty_Doze",
      "name": "Dozing",
      "text": [
        {
          "text": "Nobody wakes you."
        }
      ],
      "peace": { },
      "technologies": 0,
      "territories": 0,
      "armies": 0.4,
      "seesAll": false,
      "cities": {
        "influence": {
          "eras": [
            {
              "era": 1,
              "percent": -30
            },
            {
              "era": 3,
              "percent": -30
            },
            {
              "era": 6,
              "percent": -30
            }
          ]
        }
      },
      "yourUnits": {
        "damage": 25,
        "health": 25,
        "experience": 40
      },
      "theirUnits": {
        "damage": -15,
        "health": -15
      }
    },
    {
      "key": "Difficulty_Wake",
      "name": "Awake",
      "peace": {
        "untilTurn": 20
      },
      "warFromTurn": 20,
      "territories": 3,
      "armies": 1,
      "seesAll": false,
      "cities": { }
    },
    {
      "key": "Difficulty_Owl",
      "name": "As an Owl",
      "text": [
        {
          "text": "You asked for it."
        }
      ],
      "warFromTurn": 0,
      "armies": 1.25,
      "seesAll": true,
      "cities": {
        "industryAndDust": {
          "upToTerritories": 12,
          "eras": [
            {
              "era": 1,
              "percent": 20
            },
            {
              "era": 3,
              "percent": 80
            },
            {
              "era": 6,
              "percent": 640
            }
          ]
        },
        "influence": {
          "upToTerritories": 12,
          "eras": [
            {
              "era": 1,
              "percent": 40
            },
            {
              "era": 3,
              "percent": 160
            },
            {
              "era": 6,
              "percent": 1280
            }
          ]
        },
        "food": {
          "upToTerritories": 12,
          "eras": [
            {
              "era": 1,
              "percent": 60
            },
            {
              "era": 3,
              "percent": 240
            },
            {
              "era": 6,
              "percent": 1920
            }
          ]
        }
      },
      "lessIndustry": 20,
      "lessInfluence": 30,
      "theirUnits": {
        "damage": 4,
        "health": 5,
        "experience": 7,
        "eachTidefall": {
          "damage": 2,
          "health": 6.5,
          "experience": 9
        }
      },
      "lessUpkeep": {
        "percent": 2,
        "eachTidefall": 1.5
      }
    }
  ],
  "speeds": [
    {
      "key": "Speed_Nap",
      "name": "Nap",
      "lastTurn": 90,
      "prices": 1,
      "tidefalls": 1,
      "hold": 1,
      "statuses": 1,
      "turnsWithoutCapital": 6,
      "turnsWithoutDust": 7
    },
    {
      "key": "Speed_Night",
      "name": "Night",
      "lastTurn": 180,
      "describedTurn": 200,
      "prices": 1.5,
      "tidefalls": 2,
      "hold": 1.25,
      "statuses": 1,
      "turnsWithoutCapital": 12,
      "turnsWithoutDust": 14
    }
  ],
  "fixedPrices": [
    {
      "words": "To hold the pen for somebody costs 30 Influence.",
      "factions": [ ]
    },
    {
      "words": "Whoever gives up pays for the ropes.",
      "factions": [ ]
    },
    {
      "words": "To heal costs 3 Dust.",
      "factions": [ ]
    },
    {
      "words": "A change costs 15 Dust, and then more.",
      "factions": [ ]
    },
    {
      "words": "A Reed Torch costs 3 Copper to blow out, and 2 more for each one after the first, but never more than 9.",
      "factions": [
        {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        }
      ]
    }
  ]
};
