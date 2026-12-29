import type { ThingAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const thingAskedFor: ThingAnswer = {
  "ref": {
    "kind": "status",
    "key": "Status_Dazzled_2",
    "name": "Dazzled, badly"
  },
  "onlyADraft": true,
  "status": {
    "on": "unit",
    "inBattle": true,
    "good": false
  },
  "broughtBy": [
    {
      "by": {
        "kind": "ability",
        "key": "Ability_Lost",
        "name": "Lost Trick"
      },
      "reaches": [
        "target"
      ],
      "lasts": "battle",
      "origin": "notKnown"
    },
    {
      "by": {
        "kind": "ability",
        "key": "Ability_Bully",
        "name": "Unkind Word"
      },
      "reaches": [
        "target"
      ],
      "lasts": "battle",
      "origin": "nothing"
    }
  ],
  "askedForBy": [
    {
      "words": "If the target has the status Dazzled, badly",
      "by": [
        {
          "by": {
            "kind": "ability",
            "key": "Ability_Bully",
            "name": "Unkind Word"
          },
          "origin": "nothing"
        }
      ]
    }
  ],
  "takesTheEffectOf": [
    {
      "kind": "status",
      "key": "Status_Dazzled",
      "name": "Dazzled"
    }
  ],
  "inFiles": "values"
};
