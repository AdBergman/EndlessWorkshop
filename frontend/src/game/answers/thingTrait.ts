import type { ThingAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const thingTrait: ThingAnswer = {
  "ref": {
    "kind": "trait",
    "key": "Trait_Reed_Flattery",
    "name": "Sweet Talk"
  },
  "broughtBy": [
    {
      "by": {
        "kind": "quest",
        "key": "Side_Reed_1",
        "name": "A Lost Slipper"
      },
      "forGood": true
    },
    {
      "by": {
        "kind": "quest",
        "key": "Story_Reed_2_Loud",
        "name": "Bang the Drum"
      },
      "forGood": true
    },
    {
      "by": {
        "kind": "technology",
        "key": "Tech_Mirror",
        "name": "Twin Mirror"
      }
    }
  ],
  "neededBy": [
    {
      "kind": "treaty",
      "key": "Treaty_Lamp_Loan",
      "name": "Lamp Loan"
    }
  ],
  "notWith": [
    {
      "kind": "treaty",
      "key": "Declaration_Compliment",
      "name": "Polite Nod"
    }
  ],
  "inFiles": "values"
};
