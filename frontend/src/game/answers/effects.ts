import type { EffectsAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const effects: EffectsAnswer = {
  "effects": [
    {
      "ref": {
        "kind": "status",
        "key": "Status_Dazzled",
        "name": "Dazzled"
      },
      "group": "battleStatus",
      "negative": true,
      "lasts": [
        "round"
      ],
      "endsEarlier": true,
      "effects": [
        {
          "text": [
            {
              "text": "While dazzled:"
            }
          ]
        },
        {
          "text": [
            {
              "text": "-2 Range"
            }
          ],
          "under": true
        }
      ],
      "who": {
        "ability": 1,
        "unit": 1
      }
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Dazzled_2",
        "name": "Dazzled, badly"
      },
      "group": "battleStatus",
      "negative": true,
      "lasts": [
        "battle"
      ],
      "onlyADraft": true,
      "who": {
        "ability": 2
      }
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Long_Stride",
        "name": "Long Stride"
      },
      "group": "battleStatus",
      "who": {
        "ability": 1
      }
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Shaded",
        "name": "Shaded"
      },
      "group": "battleStatus",
      "lasts": [
        "battle"
      ],
      "endsEarlier": true,
      "who": {
        "ability": 1
      }
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Glare",
        "name": "Blinding Glare"
      },
      "group": "activeSkill",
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
      "does": [
        "heal",
        "shield"
      ],
      "who": {
        "equipment": 1,
        "hero": 1
      }
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Swing",
        "name": "Lantern Swing"
      },
      "group": "activeSkill",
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
      "who": {
        "heroSkill": 1
      }
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Wide_Swing",
        "name": "Wide Swing"
      },
      "group": "activeSkill",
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
      "who": {
        "heroSkill": 1
      }
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Glow",
        "name": "Glow"
      },
      "group": "passiveSkill",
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
      "does": [
        "givesStatus"
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Mirror",
        "name": "Hand Mirror"
      },
      "group": "passiveSkill",
      "text": [
        {
          "text": "Nobody nearby stays dazzled."
        }
      ],
      "does": [
        "push",
        "teleport",
        "takesStatusAway"
      ],
      "who": {
        "unit": 1
      }
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Kindle",
        "name": "Kindle"
      },
      "group": "passiveSkill",
      "effects": [
        {
          "text": [
            {
              "text": "+1 Range on everybody"
            }
          ]
        }
      ],
      "who": {
        "heroSkill": 1,
        "partnerEffect": 1,
        "unit": 1
      }
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Reach",
        "name": "Long Reach"
      },
      "group": "passiveSkill",
      "who": {
        "equipment": 1
      }
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Lost",
        "name": "Lost Trick"
      },
      "group": "passiveSkill",
      "does": [
        "damage",
        "summon",
        "givesStatus"
      ],
      "origin": "notKnown"
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Hunter",
        "name": "Moth Hunter"
      },
      "group": "passiveSkill",
      "effects": [
        {
          "text": [
            {
              "text": "+3 Speed"
            }
          ]
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "ability",
        "key": "UnitAbility_Hero_DexterityTrad",
        "name": "Patience"
      },
      "group": "passiveSkill",
      "text": [
        {
          "text": "Improves everything a little."
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Bully_Low",
        "name": "Rude Word"
      },
      "group": "passiveSkill",
      "effects": [
        {
          "text": [
            {
              "text": "Hurts 25% more, and 3% more for each Rank"
            }
          ]
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "ability",
        "key": "UnitAbility_Hero_StrengthTrad",
        "name": "Strength"
      },
      "group": "passiveSkill",
      "text": [
        {
          "text": "Adds 2 lamps."
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Flash",
        "name": "Sudden Flash"
      },
      "group": "passiveSkill",
      "text": [
        {
          "text": "Dazzles its target."
        }
      ],
      "does": [
        "damage",
        "givesStatus"
      ],
      "who": {
        "unit": 1
      }
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Bully",
        "name": "Unkind Word"
      },
      "group": "passiveSkill",
      "does": [
        "damage",
        "givesStatus"
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "ability",
        "key": "UnitAbility_Hero_ConstitutionTrad",
        "name": "Warmth"
      },
      "group": "passiveSkill",
      "text": [
        {
          "text": "Adds 8 blankets."
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Ability_Hat",
        "name": "Wide Hat"
      },
      "group": "passiveSkill",
      "does": [
        "givesStatus"
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "ability",
        "key": "UnitAbility_Hero_IntellectTrad",
        "name": "Wit"
      },
      "group": "passiveSkill",
      "text": [
        {
          "text": "Gives 5% more stories."
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "ability",
        "key": "Rule_Fog",
        "name": "Fog"
      },
      "group": "ruleOfBattle"
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Broth",
        "name": "Broth"
      },
      "group": "settlementStatus",
      "effects": [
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
      "who": {
        "factionAction": 1,
        "quest": 1
      }
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Forgotten",
        "name": "Forgotten"
      },
      "group": "settlementStatus",
      "text": [
        {
          "text": "Nobody remembers."
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Sulk",
        "name": "Sulking"
      },
      "group": "settlementStatus",
      "negative": true,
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
      ],
      "who": {
        "factionAction": 2,
        "narrativeEvent": 2,
        "quest": 1
      }
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Other_Way",
        "name": "Walks Elsewhere"
      },
      "group": "settlementStatus",
      "effects": [
        {
          "text": [
            {
              "text": "-9 Opinion"
            }
          ]
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Same_Way",
        "name": "Walks with Us"
      },
      "group": "settlementStatus",
      "effects": [
        {
          "text": [
            {
              "text": "+4 Opinion"
            }
          ]
        }
      ],
      "origin": "nothing"
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Wide_Awake",
        "name": "Wide Awake"
      },
      "group": "settlementStatus",
      "turns": 8,
      "effects": [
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
              "text": "+1 Moss"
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
      "who": {
        "ability": 1,
        "factionAction": 2,
        "quest": 2
      }
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Night_Shift",
        "name": "Night Shift"
      },
      "group": "otherStatus",
      "turns": 5,
      "text": [
        {
          "text": "Somebody has to."
        }
      ],
      "effects": [
        {
          "text": [
            {
              "text": "+1,200 Yawns"
            }
          ]
        },
        {
          "text": [
            {
              "text": "-20% Songs"
            }
          ]
        },
        {
          "text": [
            {
              "text": "-0.5 Light for each Owl with a Lamp"
            }
          ]
        },
        {
          "text": [
            {
              "text": "At least one Nap for each Lamp"
            }
          ]
        }
      ],
      "who": {
        "ability": 1
      },
      "setByTheGame": true
    }
  ]
};
