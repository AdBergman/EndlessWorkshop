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
          "kind": "population",
          "key": "Population_Owls",
          "name": "Night Owls"
        }
      ],
      "units": 0,
      "heroes": 0
    }
  ],
  "winningOver": {
    "protectorateSlots": [
      {
        "amount": 1,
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
        "onlyFor": [ ]
      }
    ],
    "rebuilding": {
      "amount": "50 per Moon",
      "currency": {
        "kind": "term",
        "key": "GameIndustry",
        "name": "Labour"
      },
      "rises": {
        "base": 0,
        "by": [
          {
            "amount": 50,
            "per": "Moon"
          }
        ]
      }
    }
  }
};
