import type { ThingAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const thingTerm: ThingAnswer = {
  "ref": {
    "kind": "term",
    "key": "GameDust",
    "name": "Copper"
  },
  "text": [
    {
      "text": "Swept up by every "
    },
    {
      "text": "wick",
      "link": {
        "kind": "term",
        "key": "BattleWick",
        "name": "Wick"
      }
    },
    {
      "text": "."
    }
  ],
  "namedIn": [
    {
      "kind": "unit",
      "key": "Unit_Beacon",
      "name": "Beacon"
    },
    {
      "kind": "treaty",
      "key": "Treaty_Lamp_Loan",
      "name": "Lamp Loan"
    }
  ]
};
