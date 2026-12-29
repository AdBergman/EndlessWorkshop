import type { ThingAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const thingCompanion: ThingAnswer = {
  "ref": {
    "kind": "partnerEffect",
    "key": "Partner_Hum",
    "name": "Humming"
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
    },
    {
      "text": [
        {
          "text": "+3 Songs"
        }
      ]
    }
  ],
  "whoHas": [
    {
      "kind": "notable",
      "key": "Notable_Elder_Marsh",
      "name": "Mother Midge",
      "faction": {
        "kind": "minorFaction",
        "key": "Minor_Marsh",
        "name": "Marsh Choir"
      }
    }
  ],
  "brings": [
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
      ]
    }
  ]
};
