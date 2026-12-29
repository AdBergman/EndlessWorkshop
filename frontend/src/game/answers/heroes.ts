import type { HeroesAnswer } from "../heroTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const heroes: HeroesAnswer = {
  "heroes": [
    {
      "ref": {
        "kind": "hero",
        "key": "Hero_Ember",
        "name": "Ember"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "heroClass": "Lamplighter",
      "unitClass": {
        "kind": "unitClass",
        "key": "Class_Torch_Hero",
        "name": "Torchbearer"
      },
      "start": {
        "health": 120,
        "damageMin": 10,
        "damageMax": 14,
        "defense": 0,
        "criticalChance": 0.05,
        "movement": 3,
        "might": 4,
        "determination": 5,
        "intuition": 3,
        "resilience": 2
      },
      "withGear": {
        "health": 120,
        "damageMin": 12,
        "damageMax": 18,
        "defense": 10,
        "criticalChance": 0.05,
        "movement": 3,
        "might": 6,
        "determination": 5,
        "intuition": 3,
        "resilience": 2
      },
      "perLevel": {
        "health": 8,
        "damage": 1
      },
      "range": 3,
      "gear": [
        {
          "kind": "equipment",
          "key": "Equipment_Snuffer",
          "name": "Silver Snuffer"
        }
      ],
      "traits": [
        {
          "kind": "trait",
          "key": "HeroTrait_Drowsy",
          "name": "Drowsy"
        },
        {
          "kind": "trait",
          "key": "HeroTrait_Warm_Home",
          "name": "Warm Home"
        }
      ],
      "councilorEffect": {
        "kind": "councilorEffect",
        "key": "Council_Oil",
        "name": "Oil for All"
      },
      "abilities": [
        {
          "kind": "ability",
          "key": "Ability_Glare",
          "name": "Blinding Glare"
        },
        {
          "kind": "ability",
          "key": "Ability_Glow",
          "name": "Glow"
        }
      ],
      "trees": [
        {
          "kind": "heroSkillTree",
          "key": "Tree_Lantern",
          "name": "Tree of Lanterns"
        },
        {
          "kind": "heroSkillTree",
          "key": "Tree_Net",
          "name": "Tree of Nets"
        }
      ],
      "sources": [
        {
          "way": "draw",
          "sometimes": false,
          "onlyFor": [ ]
        },
        {
          "way": "market",
          "sometimes": false,
          "onlyFor": [ ]
        },
        {
          "way": "startingArmy",
          "from": {
            "kind": "trait",
            "key": "Trait_Lantern_Units",
            "name": "First Lights"
          },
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
      "drawnWithPopulation": true,
      "lore": [
        {
          "text": "Never sleeps."
        }
      ]
    },
    {
      "ref": {
        "kind": "hero",
        "key": "Hero_Pike",
        "name": "Old Pike"
      },
      "heroClass": "Fisher",
      "unitClass": {
        "kind": "unitClass",
        "key": "Class_Torch_Hero",
        "name": "Torchbearer"
      },
      "start": {
        "health": 90,
        "damageMin": 7,
        "damageMax": 21,
        "defense": 5,
        "criticalChance": 0.2,
        "movement": 4,
        "might": 4,
        "determination": 4,
        "intuition": 4,
        "resilience": 4
      },
      "withGear": {
        "health": 90,
        "damageMin": 7,
        "damageMax": 21,
        "defense": 5,
        "criticalChance": 0.2,
        "movement": 4,
        "might": 4,
        "determination": 4,
        "intuition": 4,
        "resilience": 4
      },
      "perLevel": {
        "health": 0,
        "damage": 0
      },
      "range": 3,
      "gear": [ ],
      "traits": [ ],
      "councilorEffect": {
        "kind": "councilorEffect",
        "key": "Council_Oil",
        "name": "Oil for All"
      },
      "abilities": [
        {
          "kind": "ability",
          "key": "Ability_Glow",
          "name": "Glow"
        }
      ],
      "trees": [
        {
          "kind": "heroSkillTree",
          "key": "Tree_Net",
          "name": "Tree of Nets"
        }
      ],
      "sources": [
        {
          "way": "quest",
          "from": {
            "kind": "quest",
            "key": "Quest_Dark",
            "name": "Afraid of the Dark"
          },
          "sometimes": false,
          "onlyFor": [ ]
        }
      ],
      "inFiles": "onlyAskedFor"
    }
  ],
  "classes": [
    {
      "name": "Fisher"
    },
    {
      "name": "Lamplighter",
      "text": [
        {
          "text": "Stands in front, so that others see."
        }
      ]
    }
  ],
  "unitClasses": [
    {
      "ref": {
        "kind": "unitClass",
        "key": "Class_Torch_Hero",
        "name": "Torchbearer"
      },
      "effects": [
        {
          "text": [
            {
              "text": "When attacking after moving at least 4 Tiles:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Long Stride",
              "link": {
                "kind": "status",
                "key": "Status_Long_Stride",
                "name": "Long Stride"
              }
            },
            {
              "text": " removes the Retaliation of the target"
            }
          ],
          "under": true
        }
      ]
    }
  ],
  "attributes": [
    {
      "number": "might",
      "ref": {
        "kind": "ability",
        "key": "UnitAbility_Hero_StrengthTrad",
        "name": "Strength"
      },
      "text": [
        {
          "text": "Adds 2 lamps."
        }
      ],
      "really": {
        "of": "Damage",
        "amount": "1 to the lowest and 2 to the highest per Strength"
      }
    },
    {
      "number": "determination",
      "ref": {
        "kind": "ability",
        "key": "UnitAbility_Hero_DexterityTrad",
        "name": "Patience"
      },
      "text": [
        {
          "text": "Improves everything a little."
        }
      ]
    },
    {
      "number": "intuition",
      "ref": {
        "kind": "ability",
        "key": "UnitAbility_Hero_IntellectTrad",
        "name": "Wit"
      },
      "text": [
        {
          "text": "Gives 5% more stories."
        }
      ]
    },
    {
      "number": "resilience",
      "ref": {
        "kind": "ability",
        "key": "UnitAbility_Hero_ConstitutionTrad",
        "name": "Warmth"
      },
      "text": [
        {
          "text": "Adds 8 blankets."
        }
      ]
    }
  ],
  "traits": [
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
      "counted": true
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
      "counted": false
    }
  ],
  "councilorEffects": [
    {
      "ref": {
        "kind": "councilorEffect",
        "key": "Council_Oil",
        "name": "Oil for All"
      },
      "seat": "Keeper of the Oil",
      "yields": [
        {
          "of": "dust",
          "amount": 3,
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
      "effects": [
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
              "text": "-10% "
            },
            {
              "text": " Soup consumption",
              "icon": "FoodColored"
            }
          ],
          "change": {
            "how": "saves",
            "of": [
              "food"
            ]
          }
        }
      ]
    }
  ],
  "abilities": [
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Glare",
        "name": "Blinding Glare"
      },
      "effects": [
        {
          "text": [
            {
              "text": "When looked at:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Takes 3 extra "
            },
            {
              "text": " Copper per Patience\nTakes 1 extra ",
              "icon": "ColoredCoin"
            },
            {
              "text": " Copper per Wit",
              "icon": "ColoredCoin"
            }
          ],
          "under": true,
          "really": {
            "of": "Shield",
            "amount": "3 per Patience + 2 per Wit"
          }
        },
        {
          "text": [
            {
              "text": "Ignores hats"
            }
          ],
          "under": true,
          "really": {
            "amount": "Hats help"
          }
        }
      ],
      "never": [
        {
          "text": [
            {
              "text": "Can stare again"
            }
          ]
        }
      ],
      "active": {
        "use": "Once in a battle",
        "range": 2,
        "tiles": 1,
        "growsWith": [
          "determination",
          "intuition"
        ]
      }
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Glow",
        "name": "Glow"
      },
      "effects": [
        {
          "text": [
            {
              "text": "When it burns:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Adds 3 "
            },
            {
              "text": " ",
              "icon": "Flame"
            },
            {
              "text": "Flames",
              "link": {
                "kind": "term",
                "key": "BattleWick",
                "name": "Wick"
              }
            }
          ],
          "under": true
        },
        {
          "text": [
            {
              "text": "+2 "
            },
            {
              "text": "Copper per Turn",
              "icon": "ColoredCoin"
            }
          ]
        }
      ],
      "ofClass": true
    }
  ],
  "trees": [
    {
      "ref": {
        "kind": "heroSkillTree",
        "key": "Tree_Lantern",
        "name": "Tree of Lanterns"
      },
      "type": "faction",
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "levels": [
        {
          "level": 0,
          "skills": [
            {
              "kind": "heroSkill",
              "key": "Skill_Swing",
              "name": "Lantern Swing"
            }
          ]
        }
      ]
    },
    {
      "ref": {
        "kind": "heroSkillTree",
        "key": "Tree_Net",
        "name": "Tree of Nets"
      },
      "type": "class",
      "heroClass": "Fisher",
      "levels": [
        {
          "level": 0,
          "skills": [
            {
              "kind": "heroSkill",
              "key": "Skill_Hum",
              "name": "Idle Hum"
            },
            {
              "kind": "heroSkill",
              "key": "Skill_Swing",
              "name": "Lantern Swing"
            }
          ]
        },
        {
          "level": 4,
          "skills": [
            {
              "kind": "heroSkill",
              "key": "Skill_Wide_Swing",
              "name": "Wide Swing"
            }
          ]
        }
      ]
    }
  ],
  "skills": [
    {
      "ref": {
        "kind": "heroSkill",
        "key": "Skill_Hum",
        "name": "Idle Hum"
      },
      "level": 0,
      "effects": [
        {
          "text": [
            {
              "text": "+1 Range on everybody"
            }
          ]
        }
      ],
      "needs": [ ],
      "replacedBy": [ ]
    },
    {
      "ref": {
        "kind": "heroSkill",
        "key": "Skill_Swing",
        "name": "Lantern Swing"
      },
      "level": 0,
      "active": {
        "use": "Once in a battle",
        "range": 0,
        "tiles": 7,
        "around": true,
        "growsWith": [ ]
      },
      "effects": [
        {
          "text": [
            {
              "text": "When swinging:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Gives Flames to everybody near: 2 per Patience + 1 per Wit"
            }
          ],
          "under": true
        },
        {
          "text": [
            {
              "text": "Works once per Night"
            }
          ],
          "under": true
        }
      ],
      "needs": [ ],
      "replacedBy": [
        {
          "kind": "heroSkill",
          "key": "Skill_Wide_Swing",
          "name": "Wide Swing"
        }
      ]
    },
    {
      "ref": {
        "kind": "heroSkill",
        "key": "Skill_Wide_Swing",
        "name": "Wide Swing"
      },
      "level": 4,
      "active": {
        "use": "Twice in a battle",
        "tiles": 3,
        "growsWith": [ ]
      },
      "effects": [
        {
          "text": [
            {
              "text": "Reaches everybody"
            }
          ]
        },
        {
          "text": [
            {
              "text": "Wakes everybody"
            }
          ]
        }
      ],
      "needs": [
        {
          "kind": "heroSkill",
          "key": "Skill_Swing",
          "name": "Lantern Swing"
        }
      ],
      "replacedBy": [ ]
    }
  ],
  "hirePrices": [
    [
      10,
      14,
      18
    ],
    [
      40,
      44,
      48
    ]
  ],
  "rules": {
    "drafts": [
      {
        "by": {
          "kind": "technology",
          "key": "Tech_Mirror",
          "name": "Twin Mirror"
        },
        "era": 3,
        "heroes": {
          "amount": 5,
          "fromLevel": 2,
          "toLevel": 4
        }
      },
      {
        "by": {
          "kind": "deed",
          "key": "Deed_First",
          "name": "First Light"
        },
        "text": [
          {
            "text": "Be the first to light 12 Beacons."
          }
        ],
        "heroes": {
          "amount": 2,
          "fromLevel": 8,
          "toLevel": 8
        }
      }
    ],
    "mercenaries": {
      "needs": {
        "kind": "district",
        "key": "District_Post",
        "name": "Lamp Post"
      },
      "level": {
        "first": 2,
        "more": 3
      },
      "upkeep": {
        "first": 10,
        "more": 4
      }
    },
    "seats": [
      {
        "name": "Seat of the Oil",
        "monsoons": 2,
        "onlyFor": [ ],
        "words": "It opens once 2 Monsoons have started."
      },
      {
        "name": "Seat of Dreams",
        "onlyFor": [
          {
            "kind": "majorFaction",
            "key": "Faction_Owl",
            "name": "Owl Court"
          }
        ],
        "words": "Only the Owl Court can have this seat."
      }
    ],
    "seatChange": {
      "first": 15,
      "more": 25
    },
    "havenLevel": 7
  }
};
