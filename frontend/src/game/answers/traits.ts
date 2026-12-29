import type { KindAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const traits: KindAnswer = {
  "rows": [
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Chair",
        "name": "A Chair at the Top"
      },
      "points": 10,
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
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Anybody",
        "name": "Anything Goes"
      },
      "points": 15,
      "text": [
        {
          "text": "Only for factions that players make."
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
      "text": [
        {
          "text": "Enables Reed Units."
        }
      ],
      "saysAll": true
    },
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
      "from": [
        {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        },
        {
          "kind": "majorFaction",
          "key": "Faction_Owl",
          "name": "Owl Court"
        },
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
        "key": "Trait_Borrowed",
        "name": "Borrowed Stare"
      },
      "points": 20,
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
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Broth",
        "name": "Broth for All"
      },
      "faction": {
        "kind": "minorFaction",
        "key": "Minor_Marsh",
        "name": "Marsh Choir"
      },
      "effects": [
        {
          "text": [
            {
              "text": "When it rains:"
            }
          ]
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
          "change": {
            "how": "gives",
            "of": [
              "food"
            ]
          }
        }
      ],
      "from": [
        {
          "kind": "quest",
          "key": "Quest_Marsh_2",
          "name": "The Third Voice"
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Feet",
        "name": "Cold Feet"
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
              "text": "Applies Sulking to everybody"
            }
          ]
        },
        {
          "text": [
            {
              "text": "- 2 Songs"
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
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Dark",
        "name": "Dark Nights"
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
              "text": "Lamps are a matter of opinion"
            }
          ]
        }
      ],
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "HeroTrait_Drowsy",
        "name": "Drowsy"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+1 Warmth"
            }
          ]
        },
        {
          "text": [
            {
              "text": "This Hero is "
            },
            {
              "text": "Drowsy",
              "bold": true
            },
            {
              "text": " and cannot have a Pillow."
            }
          ],
          "change": {
            "how": "takes",
            "of": [ ]
          }
        }
      ],
      "from": [
        {
          "kind": "hero",
          "key": "Hero_Ember",
          "name": "Ember"
        },
        {
          "kind": "partnerEffect",
          "key": "Partner_Hum",
          "name": "Humming"
        }
      ],
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Lantern_Posts",
        "name": "Dry Posts"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "effects": [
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
              "text": "Adds an effect to Lamp Post:"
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
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Lantern_Embers",
        "name": "Embers"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "text": [
        {
          "text": "They glow for whoever is near."
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Choir_1",
        "name": "Evensong"
      },
      "faction": {
        "kind": "minorFaction",
        "key": "Minor_Marsh",
        "name": "Marsh Choir"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+4 Songs"
            }
          ]
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Choir_2",
        "name": "Evensong"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+4 Songs"
            }
          ]
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Fast",
        "name": "Fasting"
      },
      "faction": {
        "kind": "minorFaction",
        "key": "Minor_Marsh",
        "name": "Marsh Choir"
      },
      "effects": [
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
          "change": {
            "how": "takes",
            "of": [
              "food"
            ]
          }
        }
      ],
      "from": [
        {
          "kind": "quest",
          "key": "Quest_Marsh_2",
          "name": "The Third Voice"
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Lantern_Units",
        "name": "First Lights"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "effects": [
        {
          "text": [
            {
              "text": "Two of them are up already"
            }
          ]
        }
      ],
      "from": [
        {
          "kind": "technology",
          "key": "Tech_Wick",
          "name": "Endless Wick"
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Boots",
        "name": "Heavy Boots"
      },
      "points": 5,
      "effects": [
        {
          "text": [
            {
              "text": "- 2 Songs"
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
              "text": "Unable to build Lamp Post"
            }
          ]
        }
      ]
    },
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
      "text": [
        {
          "text": "Enables Lantern Units."
        }
      ],
      "saysAll": true
    },
    {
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
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Supper",
        "name": "Late Supper"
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
              "text": "After a late Supper:"
            }
          ],
          "really": {
            "amount": "+4 Say per Course",
            "leftOpen": true
          }
        }
      ],
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Drum_1",
        "name": "Long Beat"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+2 Noise"
            }
          ]
        }
      ],
      "origin": "nothing"
    },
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
      "from": [
        {
          "kind": "victoryPath",
          "key": "Path_Bright",
          "name": "Outshine"
        }
      ],
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Moody",
        "name": "Moody"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "text": [
        {
          "text": "Never says why."
        }
      ],
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Moss",
        "name": "Moss Beds"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Lantern_Shoes",
        "name": "New Shoes"
      },
      "effects": [
        {
          "text": [
            {
              "text": "Comes with:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "+1 Shoes"
            }
          ],
          "really": {
            "amount": "+1 Left Shoe, +1 Right Shoe"
          }
        },
        {
          "text": [
            {
              "text": "+2 Jars"
            }
          ],
          "really": {
            "amount": "+2 Jars per Shelf"
          }
        },
        {
          "text": [
            {
              "text": "+4 Laces"
            }
          ]
        }
      ],
      "from": [
        {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        },
        {
          "kind": "quest",
          "key": "Story_Lantern",
          "name": "A Long Evening"
        },
        {
          "kind": "victoryPath",
          "key": "Path_Bright",
          "name": "Outshine"
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Lantern_Battle",
        "name": "Night Eyes"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "text": [
        {
          "text": "They see you first."
        }
      ],
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_NoLamps",
        "name": "No Lamps"
      },
      "points": -5,
      "text": [
        {
          "text": "It is dark at home."
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_AtOnce",
        "name": "Rope at Once"
      },
      "points": 10,
      "brings": [
        {
          "kind": "technology",
          "key": "Tech_Rope",
          "name": "Rope"
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Rushes",
        "name": "Rushes"
      },
      "points": 0,
      "text": [
        {
          "text": "They whisper back."
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Drum_2",
        "name": "Short Beat"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+2 Noise"
            }
          ]
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Sleepy",
        "name": "Sleepy"
      },
      "points": 0,
      "text": [
        {
          "text": "It forgets its turn."
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Owl_Stare",
        "name": "Stare"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Owl",
        "name": "Owl Court"
      },
      "text": [
        {
          "text": "Nobody looks away first."
        }
      ],
      "from": [
        {
          "kind": "trait",
          "key": "Trait_Borrowed",
          "name": "Borrowed Stare"
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Flattery",
        "name": "Sweet Talk"
      },
      "from": [
        {
          "kind": "quest",
          "key": "Side_Reed_1",
          "name": "A Lost Slipper"
        },
        {
          "kind": "quest",
          "key": "Story_Reed_2_Loud",
          "name": "Bang the Drum"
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
        "kind": "trait",
        "key": "Trait_Torches",
        "name": "Torches for All"
      },
      "brings": [
        {
          "kind": "district",
          "key": "District_Torch",
          "name": "Reed Torch"
        }
      ],
      "from": [
        {
          "kind": "victoryPath",
          "key": "Path_Late",
          "name": "Outlast"
        }
      ],
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Mirrors",
        "name": "Twin Mirrors"
      },
      "points": 10,
      "brings": [
        {
          "kind": "technology",
          "key": "Tech_Mirror",
          "name": "Twin Mirror"
        }
      ]
    },
    {
      "ref": {
        "kind": "trait",
        "key": "HeroTrait_Warm_Home",
        "name": "Warm Home"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+2 "
            },
            {
              "text": " Copper per Hero Level on Haven",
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
      ],
      "from": [
        {
          "kind": "hero",
          "key": "Hero_Ember",
          "name": "Ember"
        }
      ],
      "saysAll": true
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Reed_Whisper",
        "name": "Whispers"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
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
          ]
        }
      ],
      "saysAll": true
    }
  ]
};
