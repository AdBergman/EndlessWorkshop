import type { ThingAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const thingAction: ThingAnswer = {
  "ref": {
    "kind": "factionAction",
    "key": "Act_Hush",
    "name": "Hush"
  },
  "faction": {
    "kind": "majorFaction",
    "key": "Faction_Reed",
    "name": "Reed Folk"
  },
  "text": [
    {
      "text": "Everybody is quiet."
    }
  ],
  "brings": [
    {
      "ref": {
        "kind": "status",
        "key": "Status_Broth",
        "name": "Broth"
      },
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
      ]
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Sulk",
        "name": "Sulking"
      },
      "effects": [
        {
          "text": [
            {
              "text": "-1 Songs"
            }
          ]
        }
      ]
    }
  ]
};
