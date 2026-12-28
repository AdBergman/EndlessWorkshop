import type { ThingAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const thingCouncil: ThingAnswer = {
  "ref": {
    "kind": "councilorEffect",
    "key": "Council_Oil",
    "name": "Oil for All"
  },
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
  ],
  "councilor": "Keeper of the Oil",
  "whoHas": [
    {
      "kind": "hero",
      "key": "Hero_Ember",
      "name": "Ember",
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      }
    },
    {
      "kind": "hero",
      "key": "Hero_Pike",
      "name": "Old Pike"
    },
    {
      "kind": "notable",
      "key": "Notable_Elder_Marsh",
      "name": "Mother Midge",
      "faction": {
        "kind": "minorFaction",
        "key": "Minor_Marsh",
        "name": "Marsh Choir"
      }
    },
    {
      "kind": "notable",
      "key": "Notable_Elder_Bog",
      "name": "Uncle Thump",
      "faction": {
        "kind": "minorFaction",
        "key": "Minor_Bog",
        "name": "Bog Drummers"
      }
    }
  ],
  "council": {
    "random": [
      {
        "era": 1,
        "of": {
          "kind": "majorFaction",
          "key": "Faction_Owl",
          "name": "Owl Court"
        }
      },
      {
        "era": 3
      }
    ],
    "heroes": [
      {
        "name": "The Slipperer",
        "quest": {
          "kind": "quest",
          "key": "Quest_Dark",
          "name": "Afraid of the Dark"
        },
        "answer": "Light a candle"
      }
    ]
  }
};
