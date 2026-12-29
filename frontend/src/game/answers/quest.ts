import type { QuestAnswer } from "../questTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const quest: QuestAnswer = {
  "ref": {
    "kind": "quest",
    "key": "Story_Reed_1_Next",
    "name": "Lights Out"
  },
  "reachable": true,
  "group": "story",
  "place": {
    "faction": {
      "kind": "majorFaction",
      "key": "Faction_Reed",
      "name": "Reed Folk"
    },
    "chapter": 1,
    "step": 2,
    "after": [ ]
  },
  "factions": [
    {
      "kind": "majorFaction",
      "key": "Faction_Reed",
      "name": "Reed Folk"
    }
  ],
  "question": [
    {
      "by": {
        "role": "advisor",
        "name": "The Neighbour"
      },
      "text": [
        {
          "text": "We have come about the light. It has been on all night, and people talk."
        }
      ],
      "onlyFor": [ ],
      "notFor": [ ],
      "onlyWith": [ ],
      "insteadOf": [ ]
    },
    {
      "by": {
        "role": "advisor",
        "name": "The Neighbour"
      },
      "text": [
        {
          "text": "Well?"
        }
      ],
      "onlyFor": [ ],
      "notFor": [ ],
      "onlyWith": [ ],
      "insteadOf": [ ]
    }
  ],
  "answers": [
    {
      "word": "Blow it out",
      "tasks": [
        {
          "objective": null,
          "atOnce": true,
          "numbers": [ ],
          "price": [ ],
          "onlyIf": [ ],
          "needs": [ ],
          "leadsTo": {
            "quest": {
              "kind": "quest",
              "key": "Story_Reed_2_Quiet",
              "name": "Hush Now"
            },
            "place": {
              "faction": {
                "kind": "majorFaction",
                "key": "Faction_Reed",
                "name": "Reed Folk"
              },
              "chapter": 2,
              "step": 1,
              "after": [
                "Blow it out"
              ]
            }
          },
          "failsWhen": [ ]
        }
      ],
      "gives": {
        "shown": [
          {
            "sort": "stance",
            "things": [ ],
            "names": [
              "Hushed"
            ],
            "does": [ ],
            "opens": [ ]
          }
        ],
        "notShown": [ ]
      }
    },
    {
      "word": "Hit the drum",
      "tasks": [
        {
          "objective": null,
          "atOnce": true,
          "numbers": [ ],
          "price": [ ],
          "onlyIf": [
            "nobody sleeps"
          ],
          "needs": [ ],
          "leadsTo": {
            "quest": {
              "kind": "quest",
              "key": "Story_Reed_2_Loud",
              "name": "Bang the Drum"
            },
            "place": {
              "faction": {
                "kind": "majorFaction",
                "key": "Faction_Reed",
                "name": "Reed Folk"
              },
              "chapter": 2,
              "step": 1,
              "after": [
                "Hit the drum"
              ]
            }
          },
          "failsWhen": [ ]
        }
      ],
      "gives": {
        "shown": [
          {
            "sort": "stance",
            "things": [ ],
            "names": [
              "Loud"
            ],
            "does": [ ],
            "opens": [ ]
          }
        ],
        "notShown": [ ]
      }
    }
  ],
  "meets": {
    "quest": {
      "kind": "quest",
      "key": "Story_Reed_3",
      "name": "Three Knocks"
    },
    "place": {
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "chapter": 3,
      "step": 1,
      "after": [ ]
    }
  },
  "endsWhen": [ ],
  "opening": [
    {
      "by": {
        "role": "advisor",
        "name": "The Neighbour"
      },
      "text": [
        {
          "text": "We have come about the light. It has been on all night, and people talk."
        }
      ],
      "onlyFor": [ ],
      "notFor": [ ],
      "onlyWith": [ ],
      "insteadOf": [ ]
    },
    {
      "by": {
        "role": "advisor",
        "name": "The Neighbour"
      },
      "text": [
        {
          "text": "Well?"
        }
      ],
      "onlyFor": [ ],
      "notFor": [ ],
      "onlyWith": [ ],
      "insteadOf": [ ]
    }
  ],
  "talks": [ ],
  "heading": {
    "title": "Lights Out · Reed Folk, chapter 1, step 2 | Endless Legend 2",
    "description": "Answers: Blow it out or Hit the drum. What each asks for, gives and leads to."
  }
};
