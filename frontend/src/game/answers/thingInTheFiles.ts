import type { InTheFilesAnswer } from "../codexTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const thingInTheFiles: InTheFilesAnswer = {
  "values": [
    {
      "what": "Songs",
      "how": "addsAShare",
      "value": "-0.2"
    },
    {
      "what": "Light",
      "how": "subtracts",
      "value": "0.5 × min((OwlCount - 1), LampCount)"
    },
    {
      "what": "Naps",
      "how": "atLeast",
      "value": "LampCount"
    }
  ]
};
