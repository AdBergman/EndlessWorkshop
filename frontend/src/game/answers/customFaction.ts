import type { CustomFactionAnswer } from "../factionTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const customFaction: CustomFactionAnswer = {
  "points": 60,
  "affinities": [
    {
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "points": 20,
      "text": [
        {
          "text": "Lantern Guild keeps the "
        },
        {
          "text": "Flame light on.",
          "icon": "Flame"
        }
      ],
      "effects": [ ],
      "brings": [ ],
      "opens": [
        {
          "kind": "factionAction",
          "key": "Act_Signal",
          "name": "Signal Fire"
        },
        {
          "kind": "technology",
          "key": "Tech_Mirror",
          "name": "Twin Mirror"
        },
        {
          "kind": "unit",
          "key": "Unit_Lighthouse",
          "name": "Lighthouse"
        }
      ],
      "closes": [ ]
    },
    {
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Owl",
        "name": "Owl Court"
      },
      "points": 15,
      "effects": [ ],
      "brings": [
        {
          "kind": "trait",
          "key": "Trait_Owl_Stare",
          "name": "Stare"
        }
      ],
      "opens": [ ],
      "closes": [ ]
    },
    {
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "points": 10,
      "effects": [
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
      "brings": [ ],
      "opens": [ ],
      "closes": [
        {
          "thing": {
            "kind": "district",
            "key": "District_Post",
            "name": "Lamp Post"
          },
          "effects": [ ],
          "unless": [ ],
          "instead": [ ]
        }
      ]
    }
  ],
  "rosters": [
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Lantern_Crew",
        "name": "Lamp Crew"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "points": 10,
      "onlyFor": [ ],
      "notFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Crew",
        "name": "Bird Crew"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "points": 10,
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        }
      ],
      "notFor": [ ]
    }
  ],
  "battleAffinities": [
    {
      "trait": {
        "ref": {
          "kind": "trait",
          "key": "Trait_Lantern_Battle",
          "name": "Night Eyes"
        },
        "text": [
          {
            "text": "They see you first."
          }
        ],
        "effects": [ ],
        "gives": [ ],
        "statuses": [ ]
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "points": 10
    },
    {
      "trait": {
        "ref": {
          "kind": "trait",
          "key": "Trait_Quest_Battle",
          "name": "Late Prize"
        },
        "text": [
          {
            "text": "Only after a long night."
          }
        ],
        "effects": [ ],
        "gives": [ ],
        "statuses": [ ]
      },
      "points": 10
    }
  ],
  "peoples": [
    {
      "ref": {
        "kind": "population",
        "key": "Population_Wicks",
        "name": "Wicks"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "points": 0,
      "effects": [ ]
    },
    {
      "ref": {
        "kind": "population",
        "key": "Population_Toads",
        "name": "Toads"
      },
      "faction": {
        "kind": "minorFaction",
        "key": "Minor_Marsh",
        "name": "Marsh Choir"
      },
      "points": 0,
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
      ]
    }
  ],
  "leaders": [
    {
      "name": "Keeper Oda",
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      }
    },
    {
      "name": "Old Rushes",
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      }
    }
  ],
  "noQuests": [
    {
      "text": "Nobody tells a story about you."
    }
  ],
  "groups": [
    {
      "title": "Kitchen",
      "traits": [
        {
          "trait": {
            "ref": {
              "kind": "trait",
              "key": "Trait_Anybody",
              "name": "Anything Goes"
            },
            "text": [
              {
                "text": "Only for factions that players make."
              }
            ],
            "effects": [ ],
            "gives": [ ],
            "statuses": [ ]
          },
          "points": 15,
          "factions": [ ],
          "notWith": [ ],
          "notWithAffinity": [ ],
          "onlyWith": [ ],
          "closes": [ ],
          "onlySaid": [ ]
        },
        {
          "trait": {
            "ref": {
              "kind": "trait",
              "key": "Trait_Boots",
              "name": "Heavy Boots"
            },
            "effects": [
              {
                "text": [
                  {
                    "text": "-2 Songs on Dancers"
                  }
                ]
              },
              {
                "text": [
                  {
                    "text": "+4 Moss per Neighbour"
                  }
                ],
                "really": {
                  "amount": "+4 Moss per open Window"
                }
              },
              {
                "text": [
                  {
                    "text": "Ladders at most 2"
                  }
                ],
                "notInTooltip": true
              }
            ],
            "gives": [ ],
            "statuses": [ ]
          },
          "points": 5,
          "factions": [ ],
          "notWith": [ ],
          "notWithAffinity": [ ],
          "onlyWith": [ ],
          "closes": [ ],
          "onlySaid": [
            {
              "words": "Unable to build Lamp Post",
              "closedFor": [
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
          "trait": {
            "ref": {
              "kind": "trait",
              "key": "Trait_NoLamps",
              "name": "No Lamps"
            },
            "text": [
              {
                "text": "It is dark at home."
              }
            ],
            "effects": [ ],
            "gives": [ ],
            "statuses": [ ]
          },
          "points": -5,
          "factions": [ ],
          "notWith": [
            {
              "kind": "trait",
              "key": "Trait_AtOnce",
              "name": "Rope at Once"
            }
          ],
          "notWithAffinity": [
            {
              "affinity": {
                "kind": "majorFaction",
                "key": "Faction_Lantern",
                "name": "Lantern Guild"
              },
              "why": "forbidden"
            }
          ],
          "onlyWith": [ ],
          "closes": [
            {
              "thing": {
                "kind": "district",
                "key": "District_Post",
                "name": "Lamp Post"
              },
              "onlyFor": [ ]
            },
            {
              "thing": {
                "kind": "improvement",
                "key": "Improvement_Soup",
                "name": "Soup Kitchen"
              },
              "onlyFor": [ ]
            }
          ],
          "onlySaid": [ ]
        }
      ]
    },
    {
      "title": "School",
      "traits": [
        {
          "trait": {
            "ref": {
              "kind": "trait",
              "key": "Trait_AtOnce",
              "name": "Rope at Once"
            },
            "effects": [ ],
            "gives": [
              {
                "kind": "technology",
                "key": "Tech_Rope",
                "name": "Rope"
              }
            ],
            "statuses": [ ]
          },
          "points": 10,
          "factions": [ ],
          "notWith": [
            {
              "kind": "trait",
              "key": "Trait_NoLamps",
              "name": "No Lamps"
            }
          ],
          "notWithAffinity": [
            {
              "affinity": {
                "kind": "majorFaction",
                "key": "Faction_Reed",
                "name": "Reed Folk"
              },
              "why": "later",
              "era": 1
            }
          ],
          "onlyWith": [ ],
          "closes": [ ],
          "onlySaid": [ ],
          "technology": {
            "unlocks": [
              {
                "kind": "improvement",
                "key": "Improvement_Soup",
                "name": "Soup Kitchen"
              },
              {
                "kind": "action",
                "key": "Action_Dim",
                "name": "Dim the Lamps"
              }
            ],
            "effects": [ ]
          }
        },
        {
          "trait": {
            "ref": {
              "kind": "trait",
              "key": "Trait_Mirrors",
              "name": "Twin Mirrors"
            },
            "effects": [ ],
            "gives": [
              {
                "kind": "technology",
                "key": "Tech_Mirror",
                "name": "Twin Mirror"
              }
            ],
            "statuses": [ ]
          },
          "points": 10,
          "factions": [ ],
          "notWith": [ ],
          "notWithAffinity": [
            {
              "affinity": {
                "kind": "majorFaction",
                "key": "Faction_Owl",
                "name": "Owl Court"
              },
              "why": "never"
            }
          ],
          "onlyWith": [ ],
          "closes": [ ],
          "onlySaid": [ ],
          "technology": {
            "unlocks": [ ],
            "effects": [
              {
                "text": [
                  {
                    "text": "Strangers offer to carry the lamp"
                  }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      "title": "Kindred - Owl court",
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Owl",
        "name": "Owl Court"
      },
      "traits": [
        {
          "trait": {
            "ref": {
              "kind": "trait",
              "key": "Trait_Chair",
              "name": "A Chair at the Top"
            },
            "text": [
              {
                "text": "Somebody else may sit."
              }
            ],
            "effects": [
              {
                "text": [
                  {
                    "text": "It opens once you have two lamps."
                  }
                ]
              }
            ],
            "gives": [ ],
            "statuses": [ ]
          },
          "points": 10,
          "factions": [ ],
          "notWith": [ ],
          "notWithAffinity": [ ],
          "onlyWith": [ ],
          "closes": [ ],
          "onlySaid": [ ]
        },
        {
          "trait": {
            "ref": {
              "kind": "trait",
              "key": "Trait_Borrowed",
              "name": "Borrowed Stare"
            },
            "text": [
              {
                "text": "It has to go back."
              }
            ],
            "effects": [
              {
                "text": [
                  {
                    "text": "+1 Glare on Perches"
                  }
                ]
              }
            ],
            "gives": [ ],
            "statuses": [ ]
          },
          "points": 20,
          "factions": [
            {
              "kind": "majorFaction",
              "key": "Faction_Owl",
              "name": "Owl Court"
            }
          ],
          "notWith": [ ],
          "notWithAffinity": [
            {
              "affinity": {
                "kind": "majorFaction",
                "key": "Faction_Owl",
                "name": "Owl Court"
              },
              "why": "alreadyYours"
            }
          ],
          "onlyWith": [ ],
          "closes": [ ],
          "onlySaid": [ ]
        }
      ]
    },
    {
      "title": "Kindred - Reed Folk",
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "traits": [
        {
          "trait": {
            "ref": {
              "kind": "trait",
              "key": "Trait_Rushes",
              "name": "Rushes"
            },
            "text": [
              {
                "text": "They whisper back."
              }
            ],
            "effects": [ ],
            "gives": [ ],
            "statuses": [ ]
          },
          "points": 0,
          "factions": [ ],
          "notWith": [ ],
          "notWithAffinity": [ ],
          "onlyWith": [
            {
              "kind": "majorFaction",
              "key": "Faction_Reed",
              "name": "Reed Folk"
            }
          ],
          "closes": [ ],
          "onlySaid": [ ]
        }
      ]
    }
  ],
  "forTheComputer": [
    {
      "kind": "trait",
      "key": "Trait_Sleepy",
      "name": "Sleepy"
    }
  ]
};
