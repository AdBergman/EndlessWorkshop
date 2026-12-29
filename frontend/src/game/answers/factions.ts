import type { FactionsAnswer } from "../factionTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const factions: FactionsAnswer = {
  "major": [
    {
      "ref": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "summary": [
        {
          "text": "Turns "
        },
        {
          "text": "copper",
          "link": {
            "kind": "term",
            "key": "GameDust",
            "name": "Copper"
          }
        },
        {
          "text": " into light."
        }
      ],
      "affinity": "Bright Side",
      "archetype": "Neighbours",
      "difficulty": "Mild",
      "startsWith": [
        {
          "kind": "unit",
          "key": "Unit_Spark",
          "name": "Spark"
        },
        {
          "kind": "unit",
          "key": "Unit_Spark",
          "name": "Spark"
        },
        {
          "kind": "technology",
          "key": "Tech_Rope",
          "name": "Rope"
        }
      ],
      "units": 3,
      "heroes": 1
    },
    {
      "ref": {
        "kind": "majorFaction",
        "key": "Faction_Owl",
        "name": "Owl Court"
      },
      "summary": [
        {
          "text": "Watches."
        }
      ],
      "affinity": "Upper Side",
      "archetype": "Judges",
      "difficulty": "Hard",
      "variantOf": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "startsWith": [
        {
          "kind": "technology",
          "key": "Tech_Rope",
          "name": "Rope"
        }
      ],
      "units": 0,
      "heroes": 0
    },
    {
      "ref": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "summary": [
        {
          "text": "Turns light off."
        }
      ],
      "affinity": "Quiet Side",
      "archetype": "Neighbours",
      "difficulty": "Hard",
      "startsWith": [
        {
          "kind": "technology",
          "key": "Tech_Rope",
          "name": "Rope"
        }
      ],
      "units": 1,
      "heroes": 0
    }
  ],
  "minor": [
    {
      "ref": {
        "kind": "minorFaction",
        "key": "Minor_Marsh",
        "name": "Marsh Choir"
      },
      "summary": [
        {
          "text": "Nobody has heard them twice."
        }
      ],
      "temper": {
        "kind": "term",
        "key": "GameMinorFactionPeaceful",
        "name": "Gentle"
      },
      "alliance": [
        {
          "traits": [
            {
              "kind": "trait",
              "key": "Trait_Choir_1",
              "name": "Evensong"
            }
          ],
          "effects": [
            {
              "text": [
                {
                  "text": "+4 Songs"
                }
              ]
            }
          ]
        }
      ],
      "populations": [
        {
          "ref": {
            "kind": "population",
            "key": "Population_Owls",
            "name": "Night Owls"
          },
          "eats": {
            "amount": 8,
            "of": {
              "kind": "term",
              "key": "GameFood",
              "name": "Soup"
            }
          },
          "effects": [
            {
              "text": [
                {
                  "text": "+2 Songs"
                }
              ]
            }
          ],
          "work": [ ],
          "collection": [
            {
              "number": 1,
              "at": "2",
              "exceptions": [ ],
              "opens": [ ],
              "effects": [
                {
                  "text": [
                    {
                      "text": "+1 Lamp Cap"
                    }
                  ]
                }
              ]
            },
            {
              "number": 2,
              "at": "6",
              "exceptions": [
                {
                  "at": "5",
                  "factions": [
                    {
                      "kind": "majorFaction",
                      "key": "Faction_Lantern",
                      "name": "Lantern Guild"
                    }
                  ]
                }
              ],
              "opens": [
                {
                  "kind": "improvement",
                  "key": "Improvement_Perch",
                  "name": "Long Perch"
                }
              ],
              "effects": [ ]
            }
          ],
          "madeBy": [ ]
        }
      ],
      "buildings": [
        {
          "ref": {
            "kind": "improvement",
            "key": "Improvement_Perch",
            "name": "Long Perch"
          },
          "costs": [
            {
              "purpose": "build",
              "amount": 65,
              "currency": {
                "kind": "term",
                "key": "GameIndustry",
                "name": "Labour"
              }
            }
          ],
          "effects": [ ],
          "givesUnits": [
            {
              "unit": {
                "kind": "unit",
                "key": "Unit_Drifter",
                "name": "Drifter"
              },
              "amount": 2
            }
          ],
          "sources": [
            {
              "way": "population",
              "from": {
                "kind": "population",
                "key": "Population_Owls",
                "name": "Night Owls"
              },
              "step": 2,
              "sometimes": false,
              "onlyFor": [
                {
                  "kind": "majorFaction",
                  "key": "Faction_Lantern",
                  "name": "Lantern Guild"
                },
                {
                  "kind": "majorFaction",
                  "key": "Faction_Owl",
                  "name": "Owl Court"
                }
              ]
            }
          ]
        }
      ],
      "units": [ ],
      "unitClasses": [ ]
    },
    {
      "ref": {
        "kind": "minorFaction",
        "key": "Minor_Bog",
        "name": "Bog Drummers"
      },
      "summary": [
        {
          "text": "Everybody has heard them."
        }
      ],
      "temper": {
        "kind": "term",
        "key": "GameMinorFactionHostile",
        "name": "Grumpy"
      },
      "alliance": [
        {
          "traits": [
            {
              "kind": "trait",
              "key": "Trait_Drum_1",
              "name": "Long Beat"
            },
            {
              "kind": "trait",
              "key": "Trait_Drum_2",
              "name": "Short Beat"
            }
          ],
          "effects": [
            {
              "text": [
                {
                  "text": "+2 Noise"
                }
              ]
            }
          ]
        }
      ],
      "populations": [
        {
          "ref": {
            "kind": "population",
            "key": "Population_Toads",
            "name": "Toads"
          },
          "eats": null,
          "effects": [
            {
              "text": [
                {
                  "text": "-1 Copper on Reed Torch"
                }
              ]
            },
            {
              "text": [
                {
                  "text": "+2 Naps on "
                },
                {
                  "text": " Loafers",
                  "icon": "Loafer"
                }
              ]
            }
          ],
          "work": [
            "Loafers"
          ],
          "collection": [
            {
              "number": 1,
              "at": "6",
              "exceptions": [
                {
                  "at": "5",
                  "factions": [
                    {
                      "kind": "majorFaction",
                      "key": "Faction_Lantern",
                      "name": "Lantern Guild"
                    }
                  ]
                }
              ],
              "opens": [ ],
              "effects": [
                {
                  "text": [
                    {
                      "text": "+1 Lamp Cap"
                    }
                  ]
                }
              ]
            }
          ],
          "madeBy": [ ]
        }
      ],
      "buildings": [ ],
      "units": [ ],
      "unitClasses": [ ]
    }
  ],
  "tempers": [
    {
      "ref": {
        "kind": "term",
        "key": "GameMinorFactionPeaceful",
        "name": "Gentle"
      },
      "says": [
        [
          {
            "text": "Opens the door."
          }
        ],
        [
          {
            "text": "Brings a cup."
          }
        ]
      ],
      "attacksFirst": false
    },
    {
      "ref": {
        "kind": "term",
        "key": "GameMinorFactionHostile",
        "name": "Grumpy"
      },
      "says": [
        [
          {
            "text": "Does not."
          }
        ]
      ],
      "attacksFirst": true
    }
  ],
  "winningOver": {
    "protectorateSlots": [
      {
        "amount": 1,
        "fromTheStart": true,
        "onlyFor": [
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
        ]
      },
      {
        "amount": 2,
        "by": {
          "kind": "trait",
          "key": "Trait_Reed_Flattery",
          "name": "Sweet Talk"
        },
        "fromTheStart": false,
        "onlyFor": [
          {
            "kind": "majorFaction",
            "key": "Faction_Reed",
            "name": "Reed Folk"
          }
        ]
      },
      {
        "amount": 1,
        "by": {
          "kind": "technology",
          "key": "Tech_Mirror",
          "name": "Twin Mirror"
        },
        "fromTheStart": false,
        "era": 3,
        "onlyFor": [
          {
            "kind": "majorFaction",
            "key": "Faction_Lantern",
            "name": "Lantern Guild"
          }
        ]
      },
      {
        "amount": 1,
        "by": {
          "kind": "deed",
          "key": "Deed_First",
          "name": "First Light"
        },
        "fromTheStart": false,
        "asks": [
          {
            "text": "Be the first to light 12 Beacons."
          }
        ],
        "onlyFor": [ ]
      }
    ],
    "rebuilding": {
      "way": "rebuilding",
      "amount": "50 per Moon",
      "currency": {
        "kind": "term",
        "key": "GameIndustry",
        "name": "Labour"
      },
      "eachTurn": false,
      "rises": {
        "base": 0,
        "by": [
          {
            "amount": 50,
            "per": "Moon",
            "perEra": true
          }
        ]
      },
      "changedBy": [
        {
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
      ]
    },
    "cannotBribe": [
      {
        "kind": "majorFaction",
        "key": "Faction_Owl",
        "name": "Owl Court"
      }
    ],
    "cannotParley": [
      {
        "kind": "majorFaction",
        "key": "Faction_Owl",
        "name": "Owl Court"
      }
    ],
    "freeBribe": {
      "where": {
        "kind": "term",
        "key": "GameDust",
        "name": "Copper"
      },
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        }
      ]
    },
    "bribeSkills": [
      {
        "skill": {
          "kind": "heroSkill",
          "key": "Skill_Hum",
          "name": "Idle Hum"
        },
        "effects": [
          {
            "text": [
              {
                "text": "+1 Range on everybody"
              }
            ]
          }
        ],
        "heroes": [
          {
            "hero": {
              "kind": "hero",
              "key": "Hero_Ember",
              "name": "Ember"
            },
            "faction": {
              "kind": "majorFaction",
              "key": "Faction_Lantern",
              "name": "Lantern Guild"
            }
          },
          {
            "hero": {
              "kind": "hero",
              "key": "Hero_Pike",
              "name": "Old Pike"
            }
          }
        ]
      }
    ],
    "otherMeals": [
      {
        "faction": {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        },
        "by": {
          "kind": "trait",
          "key": "Trait_Lantern_Embers",
          "name": "Embers"
        }
      },
      {
        "faction": {
          "kind": "majorFaction",
          "key": "Faction_Owl",
          "name": "Owl Court"
        },
        "paidIn": {
          "kind": "term",
          "key": "GameDust",
          "name": "Copper"
        }
      },
      {
        "faction": {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        },
        "by": {
          "kind": "trait",
          "key": "Trait_Reed_Moss",
          "name": "Moss Beds"
        },
        "into": {
          "kind": "term",
          "key": "GameDust",
          "name": "Copper"
        }
      }
    ],
    "countsItsOwn": "Quiet Villages"
  },
  "sameForAll": {
    "joining": {
      "prices": [
        {
          "way": "assimilation",
          "amount": "20 per choir",
          "currency": {
            "kind": "term",
            "key": "GameInfluence",
            "name": "Say"
          },
          "eachTurn": false,
          "rises": {
            "base": 0,
            "by": [
              {
                "amount": 20,
                "per": "choir",
                "perEra": false
              }
            ]
          },
          "changedBy": [
            {
              "times": 0,
              "by": {
                "kind": "trait",
                "key": "Trait_Lantern_Embers",
                "name": "Embers"
              },
              "onlyFor": [
                {
                  "kind": "majorFaction",
                  "key": "Faction_Lantern",
                  "name": "Lantern Guild"
                }
              ]
            }
          ]
        },
        {
          "way": "bribe",
          "amount": "(40 + 30 × (Moon - 1) + 10 × songs sung) × mood",
          "currency": {
            "kind": "term",
            "key": "GameDust",
            "name": "Copper"
          },
          "eachTurn": false,
          "rises": {
            "base": 10,
            "by": [
              {
                "amount": 30,
                "per": "Moon",
                "perEra": true
              },
              {
                "amount": 10,
                "per": "songs sung",
                "perEra": false
              }
            ],
            "times": "mood"
          },
          "changedBy": [
            {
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
            },
            {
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
          ]
        }
      ],
      "populationFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        },
        {
          "kind": "majorFaction",
          "key": "Faction_Owl",
          "name": "Owl Court"
        }
      ],
      "closedBy": [
        {
          "kind": "trait",
          "key": "Trait_Reed_Whisper",
          "name": "Whispers"
        }
      ]
    },
    "asPartner": [
      {
        "text": [
          {
            "text": "+3 Songs"
          }
        ]
      }
    ]
  }
};
