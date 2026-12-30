import type { CitiesAnswer } from "../cityTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const cities: CitiesAnswer = {
  "districts": [
    {
      "building": {
        "ref": {
          "kind": "district",
          "key": "District_HeroDen",
          "name": "Attic"
        },
        "eraByFaction": [ ],
        "onlyFor": [ ],
        "costs": [ ],
        "yields": [
          {
            "of": "dust",
            "amount": 2,
            "when": "per Moth",
            "districts": [ ]
          }
        ],
        "saves": [ ],
        "effects": [
          {
            "text": [
              {
                "text": "+2 "
              },
              {
                "text": " Copper per Moth",
                "icon": "DustColored"
              }
            ],
            "districts": [ ],
            "change": {
              "how": "gives",
              "of": [
                "dust"
              ]
            }
          }
        ],
        "givesUnits": [ ],
        "sources": [ ]
      },
      "builtBy": "A Hero builds it out of boxes.",
      "adjacency": [ ],
      "priceChanges": [ ],
      "placement": [
        {
          "text": [
            {
              "text": "Not built from a city."
            }
          ]
        }
      ],
      "levels": [ ],
      "traits": [ ]
    },
    {
      "building": {
        "ref": {
          "kind": "district",
          "key": "District_Post",
          "name": "Lamp Post"
        },
        "era": 1,
        "eraByFaction": [
          {
            "faction": {
              "kind": "majorFaction",
              "key": "Faction_Lantern",
              "name": "Lantern Guild"
            },
            "era": 2
          },
          {
            "faction": {
              "kind": "majorFaction",
              "key": "Faction_Owl",
              "name": "Owl Court"
            },
            "era": 1
          }
        ],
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
        ],
        "limit": "onePerTerritory",
        "costs": [
          {
            "purpose": "build",
            "rule": "40 + 10 × Lamp Posts + 3 × Districts built + change to the District cost, at most 900",
            "currency": {
              "kind": "term",
              "key": "GameIndustry",
              "name": "Labour"
            },
            "grows": {
              "from": 40,
              "by": [
                {
                  "amount": 10,
                  "per": "Lamp Post",
                  "itself": true
                },
                {
                  "amount": 3,
                  "per": "District",
                  "itself": true
                }
              ]
            }
          },
          {
            "purpose": "build",
            "rule": "5 × Moths",
            "currency": {
              "kind": "term",
              "key": "GameDust",
              "name": "Copper"
            }
          }
        ],
        "yields": [
          {
            "of": "dust",
            "amount": 4,
            "when": "per Level",
            "perLevel": true,
            "districts": [ ]
          },
          {
            "of": "food",
            "amount": 1,
            "when": "for each adjacent Bog",
            "districts": [ ]
          }
        ],
        "saves": [ ],
        "effects": [
          {
            "text": [
              {
                "text": "+4 "
              },
              {
                "text": " Copper per ",
                "icon": "DustColored"
              },
              {
                "text": "Level",
                "link": {
                  "kind": "term",
                  "key": "GameDistrictLevel",
                  "name": "Level"
                }
              }
            ],
            "districts": [ ],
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
                "text": "+10 Night Honey stock capacity on Empire"
              }
            ],
            "districts": [ ]
          },
          {
            "text": [
              {
                "text": "-10% Labour cost on Soup Kitchen"
              }
            ],
            "districts": [ ]
          },
          {
            "text": [
              {
                "text": "Flame Honey slots on ",
                "icon": "Flame"
              },
              {
                "text": "Wicks",
                "link": {
                  "kind": "term",
                  "key": "BattleWick",
                  "name": "Wick"
                }
              },
              {
                "text": ", more with each "
              },
              {
                "text": "District Level",
                "link": {
                  "kind": "term",
                  "key": "GameDistrictLevel",
                  "name": "Level"
                }
              },
              {
                "text": "; how many is not known"
              }
            ],
            "districts": [ ],
            "notFor": [
              {
                "kind": "majorFaction",
                "key": "Faction_Lantern",
                "name": "Lantern Guild"
              }
            ],
            "atHigherLevels": [
              {
                "text": "More "
              },
              {
                "text": " Honey slots",
                "icon": "Flame"
              },
              {
                "text": ", how many is not known"
              }
            ]
          }
        ],
        "givesUnits": [ ],
        "sources": [
          {
            "way": "technology",
            "from": {
              "kind": "technology",
              "key": "Tech_Rope",
              "name": "Rope"
            },
            "era": 1,
            "sometimes": false,
            "onlyFor": [
              {
                "kind": "majorFaction",
                "key": "Faction_Owl",
                "name": "Owl Court"
              }
            ]
          },
          {
            "way": "technology",
            "from": {
              "kind": "technology",
              "key": "Tech_Lens",
              "name": "Ground Lens"
            },
            "era": 2,
            "sometimes": false,
            "onlyFor": [
              {
                "kind": "majorFaction",
                "key": "Faction_Lantern",
                "name": "Lantern Guild"
              }
            ]
          }
        ],
        "lore": [
          {
            "text": "Moths meet here."
          }
        ]
      },
      "adjacency": [
        {
          "text": [
            {
              "text": "+1 "
            },
            {
              "text": " Soup for each adjacent Bog",
              "icon": "FoodColored"
            }
          ],
          "of": "food",
          "amount": 1,
          "each": true,
          "beside": [
            {
              "name": "Bog",
              "districts": [ ]
            }
          ]
        },
        {
          "text": [
            {
              "text": "-2 "
            },
            {
              "text": " Soup if adjacent to ",
              "icon": "FoodColored"
            },
            {
              "text": " Lamp Posts Districts",
              "icon": "Flame"
            }
          ],
          "of": "food",
          "amount": -2,
          "each": false,
          "beside": [
            {
              "name": "Lamp Post",
              "districts": [
                {
                  "kind": "district",
                  "key": "District_Post",
                  "name": "Lamp Post"
                },
                {
                  "kind": "district",
                  "key": "District_Torch",
                  "name": "Reed Torch"
                }
              ]
            }
          ]
        }
      ],
      "priceChanges": [ ],
      "placement": [
        {
          "text": [
            {
              "text": "Beside a "
            },
            {
              "text": "wick",
              "link": {
                "kind": "term",
                "key": "BattleWick",
                "name": "Wick"
              }
            }
          ],
          "byGame": true
        },
        {
          "text": [
            {
              "text": "Not in a Bog."
            }
          ]
        },
        {
          "text": null
        }
      ],
      "levels": [
        {
          "number": 2,
          "name": "Tall Lamp Post",
          "needs": [
            {
              "amount": 3,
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
              "of": {
                "kind": "district",
                "key": "District_Torch",
                "name": "Reed Torch"
              },
              "onlyFor": [
                {
                  "kind": "majorFaction",
                  "key": "Faction_Owl",
                  "name": "Owl Court"
                }
              ],
              "notConfirmed": true
            }
          ],
          "adds": [
            {
              "text": [
                {
                  "text": "+4 "
                },
                {
                  "text": " Copper",
                  "icon": "DustColored"
                }
              ],
              "change": {
                "how": "gives",
                "of": [
                  "dust"
                ]
              }
            }
          ]
        },
        {
          "number": 3,
          "name": null,
          "needs": [
            {
              "amount": 5,
              "onlyFor": [
                {
                  "kind": "majorFaction",
                  "key": "Faction_Lantern",
                  "name": "Lantern Guild"
                }
              ]
            },
            {
              "amount": 5,
              "onlyFor": [
                {
                  "kind": "majorFaction",
                  "key": "Faction_Owl",
                  "name": "Owl Court"
                }
              ],
              "notConfirmed": true
            }
          ],
          "adds": [
            {
              "text": [
                {
                  "text": "+2 "
                },
                {
                  "text": " Copper per ",
                  "icon": "DustColored"
                },
                {
                  "text": "Level",
                  "link": {
                    "kind": "term",
                    "key": "GameDistrictLevel",
                    "name": "Level"
                  }
                }
              ],
              "change": {
                "how": "gives",
                "of": [
                  "dust"
                ]
              }
            }
          ]
        }
      ],
      "doubt": "Not certain: the game's data does not say who can have the level.",
      "traits": [
        {
          "faction": {
            "kind": "majorFaction",
            "key": "Faction_Lantern",
            "name": "Lantern Guild"
          },
          "lines": [
            {
              "text": [
                {
                  "text": "Posts hold no Night Honey."
                }
              ]
            },
            {
              "text": [
                {
                  "text": "+3 Wicks per "
                },
                {
                  "text": "Level",
                  "link": {
                    "kind": "term",
                    "key": "GameDistrictLevel",
                    "name": "Level"
                  }
                }
              ]
            }
          ],
          "general": [
            {
              "text": [
                {
                  "text": "+2 Moths on Districts of level 2 or higher"
                }
              ],
              "notInTooltip": true
            }
          ]
        }
      ],
      "inFiles": "values"
    },
    {
      "building": {
        "ref": {
          "kind": "district",
          "key": "District_Torch",
          "name": "Reed Torch"
        },
        "eraByFaction": [ ],
        "onlyFor": [
          {
            "kind": "majorFaction",
            "key": "Faction_Reed",
            "name": "Reed Folk"
          }
        ],
        "standsFor": {
          "kind": "district",
          "key": "District_Post",
          "name": "Lamp Post"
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
        "yields": [
          {
            "of": "food",
            "amount": 3,
            "when": "for each adjacent Pond or Deep Pond",
            "districts": [ ]
          }
        ],
        "saves": [ ],
        "effects": [ ],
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
      "adjacency": [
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
          "of": "food",
          "amount": 3,
          "each": true,
          "beside": [
            {
              "name": "Pond",
              "districts": [ ]
            },
            {
              "name": "Deep Pond",
              "districts": [ ]
            }
          ]
        }
      ],
      "priceChanges": [
        {
          "text": [
            {
              "text": "+3 Moths cost on "
            },
            {
              "text": "Reed Torch",
              "bold": true
            }
          ]
        }
      ],
      "placement": [ ],
      "levels": [ ],
      "traits": [
        {
          "faction": {
            "kind": "majorFaction",
            "key": "Faction_Reed",
            "name": "Reed Folk"
          },
          "lines": [
            {
              "text": [
                {
                  "text": "+1 Whisper per Moth"
                }
              ]
            }
          ],
          "general": [ ]
        }
      ],
      "inFiles": "values"
    }
  ],
  "improvements": [
    {
      "ref": {
        "kind": "improvement",
        "key": "Improvement_Perch",
        "name": "Long Perch"
      },
      "eraByFaction": [ ],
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
      ],
      "limit": "onePerEmpire",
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
      "yields": [ ],
      "saves": [ ],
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
    },
    {
      "ref": {
        "kind": "improvement",
        "key": "Improvement_Reed_Soup",
        "name": "Soup Kitchen"
      },
      "era": 1,
      "eraByFaction": [ ],
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        }
      ],
      "standsFor": {
        "kind": "improvement",
        "key": "Improvement_Soup",
        "name": "Soup Kitchen"
      },
      "costs": [ ],
      "yields": [
        {
          "of": "food",
          "when": "in this City",
          "districts": [ ]
        },
        {
          "of": "dust",
          "amount": 2,
          "when": "on Reed Torch",
          "districts": [
            {
              "kind": "district",
              "key": "District_Torch",
              "name": "Reed Torch"
            }
          ]
        }
      ],
      "saves": [
        "dust"
      ],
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
          "districts": [ ],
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
          "districts": [
            {
              "kind": "district",
              "key": "District_Torch",
              "name": "Reed Torch"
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
          ],
          "districts": [ ]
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
          "districts": [
            {
              "kind": "district",
              "key": "District_Post",
              "name": "Lamp Post"
            },
            {
              "kind": "district",
              "key": "District_Torch",
              "name": "Reed Torch"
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
      "sources": [ ]
    },
    {
      "ref": {
        "kind": "improvement",
        "key": "Improvement_Soup",
        "name": "Soup Kitchen"
      },
      "era": 1,
      "eraByFaction": [
        {
          "faction": {
            "kind": "majorFaction",
            "key": "Faction_Lantern",
            "name": "Lantern Guild"
          },
          "era": 1
        },
        {
          "faction": {
            "kind": "majorFaction",
            "key": "Faction_Owl",
            "name": "Owl Court"
          },
          "era": 2
        }
      ],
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
      ],
      "limit": "onePerCity",
      "costs": [
        {
          "purpose": "build",
          "amount": 80,
          "currency": {
            "kind": "term",
            "key": "GameIndustry",
            "name": "Labour"
          }
        }
      ],
      "yields": [ ],
      "saves": [ ],
      "effects": [
        {
          "text": [
            {
              "text": "-1 Supper eaten"
            }
          ],
          "districts": [ ]
        },
        {
          "text": [
            {
              "text": "+2 Songs"
            }
          ],
          "districts": [ ]
        }
      ],
      "givesUnits": [ ],
      "sources": [
        {
          "way": "technology",
          "from": {
            "kind": "technology",
            "key": "Tech_Rope",
            "name": "Rope"
          },
          "era": 1,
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
      ],
      "lore": [
        {
          "text": "Open until the pot is empty."
        }
      ],
      "inFiles": "values"
    }
  ],
  "resources": [
    {
      "ref": {
        "kind": "resource",
        "key": "Resource_Oil",
        "name": "Lamp Oil"
      },
      "group": "strategic",
      "text": [
        {
          "text": "Burns."
        }
      ],
      "marketPrice": null,
      "booster": [ ],
      "givenBy": [ ],
      "usedBy": [
        {
          "kind": "extractor",
          "key": "Extractor_Honey",
          "name": "Honey Press"
        },
        {
          "kind": "unit",
          "key": "Unit_Beacon",
          "name": "Beacon"
        }
      ],
      "inFiles": "onlyAskedFor"
    },
    {
      "ref": {
        "kind": "resource",
        "key": "Resource_Honey",
        "name": "Night Honey"
      },
      "group": "luxury",
      "text": [
        {
          "text": "Tastes of nothing by day."
        }
      ],
      "marketPrice": {
        "first": 50,
        "least": 22,
        "forEachBought": 2,
        "turns": 7,
        "atStock": [
          {
            "stock": 0,
            "price": 50
          },
          {
            "stock": 20,
            "price": 30
          },
          {
            "stock": 60,
            "price": 22
          }
        ]
      },
      "booster": [
        {
          "text": [
            {
              "text": "-1 Supper eaten"
            }
          ]
        },
        {
          "text": [
            {
              "text": "+2 Songs"
            }
          ]
        }
      ],
      "extractor": {
        "ref": {
          "kind": "extractor",
          "key": "Extractor_Honey",
          "name": "Honey Press"
        },
        "costs": [
          {
            "purpose": "build",
            "amount": 25,
            "currency": {
              "kind": "term",
              "key": "GameIndustry",
              "name": "Labour"
            }
          },
          {
            "purpose": "build",
            "amount": 2,
            "currency": {
              "kind": "resource",
              "key": "Resource_Oil",
              "name": "Lamp Oil"
            }
          }
        ],
        "effects": [
          {
            "text": [
              {
                "text": "+1 Night Honey per Level"
              }
            ]
          }
        ]
      },
      "deposit": {
        "kind": "resourceDeposit",
        "key": "Deposit_Honey",
        "name": "Honey Hollow"
      },
      "givenBy": [
        {
          "ref": {
            "kind": "improvement",
            "key": "Improvement_Reed_Soup",
            "name": "Soup Kitchen"
          },
          "faction": {
            "kind": "majorFaction",
            "key": "Faction_Reed",
            "name": "Reed Folk"
          },
          "effects": [
            {
              "text": [
                {
                  "text": "+1 Night Honey on Empire"
                }
              ]
            }
          ]
        }
      ],
      "usedBy": [ ],
      "inFiles": "values"
    }
  ],
  "notInPrices": [
    {
      "name": "Attic",
      "district": {
        "kind": "district",
        "key": "District_HeroDen",
        "name": "Attic"
      }
    },
    {
      "name": "Reed Torch",
      "district": {
        "kind": "district",
        "key": "District_Torch",
        "name": "Reed Torch"
      }
    },
    {
      "name": "Town Hall"
    }
  ],
  "levelWeights": [
    {
      "name": "Attic",
      "district": {
        "kind": "district",
        "key": "District_HeroDen",
        "name": "Attic"
      },
      "weight": 4,
      "onlyFor": [ ],
      "text": [
        {
          "text": "This "
        },
        {
          "text": "thing",
          "link": {
            "kind": "term",
            "key": "BattleWick",
            "name": "Wick"
          }
        },
        {
          "text": " counts as 4 things."
        }
      ]
    },
    {
      "name": "Lamp Post",
      "district": {
        "kind": "district",
        "key": "District_Post",
        "name": "Lamp Post"
      },
      "weight": 2,
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        }
      ],
      "text": [
        {
          "text": "Counts as 2 things."
        }
      ]
    },
    {
      "name": "Town Hall",
      "weight": 2,
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Owl",
          "name": "Owl Court"
        }
      ],
      "text": [
        {
          "text": "Counts as 2 things."
        }
      ]
    }
  ],
  "notForLevels": [
    {
      "kind": "district",
      "key": "District_Torch",
      "name": "Reed Torch"
    }
  ],
  "resourceRules": {
    "buying": 2,
    "selling": 0.25,
    "booster": {
      "forEachCity": 4,
      "leastCities": 2,
      "forEachOtherTerritory": 5,
      "turns": 6,
      "followsSpeed": true
    },
    "onEveryDeposit": [
      {
        "text": [
          {
            "text": "Adds 3 Patience"
          }
        ]
      }
    ]
  }
};
