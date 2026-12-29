import type { KindAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const companions: KindAnswer = {
  "rows": [
    {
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
      "from": [
        {
          "kind": "notable",
          "key": "Notable_Elder_Marsh",
          "name": "Mother Midge"
        }
      ]
    },
    {
      "ref": {
        "kind": "partnerEffect",
        "key": "Partner_Tap",
        "name": "Tapping"
      },
      "effects": [
        {
          "text": [
            {
              "text": "+1 Range on everybody"
            }
          ]
        },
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
          "kind": "notable",
          "key": "Notable_Elder_Bog",
          "name": "Uncle Thump"
        }
      ]
    }
  ]
};
