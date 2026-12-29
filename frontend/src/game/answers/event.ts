import type { EventAnswer } from "../eventTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const event: EventAnswer = {
  "ref": {
    "kind": "narrativeEvent",
    "key": "Event_Storm",
    "name": "The Long Storm"
  },
  "moment": "turnBegins",
  "onlyFor": [ ],
  "notFor": [
    {
      "kind": "majorFaction",
      "key": "Faction_Owl",
      "name": "Owl Court"
    }
  ],
  "broughtBy": [ ],
  "comes": {
    "fromTurn": 20,
    "afterAnother": {
      "least": 0,
      "most": 9
    },
    "when": "with a councilor with an Oil effect, and something the file does not explain"
  },
  "once": true,
  "question": [
    {
      "by": {
        "role": "narrator"
      },
      "text": [
        {
          "text": "It rumbles again, and now everybody looks at you."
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
      "word": "Hide",
      "says": "Under the table, all of you.",
      "when": "if you have not learned to hide yet, with a table",
      "onlyFor": [ ],
      "notFor": [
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
      ],
      "gives": {
        "shown": [
          {
            "sort": "equipment",
            "things": [
              {
                "kind": "equipment",
                "key": "Equipment_Rod",
                "name": "Fishing Rod"
              }
            ],
            "names": [ ],
            "wornOnlyBy": {
              "Equipment_Rod": "Fisher"
            },
            "gain": true,
            "does": [ ],
            "text": [
              {
                "text": "Catches moths, too."
              }
            ],
            "opens": [ ]
          }
        ],
        "notShown": [ ]
      },
      "lasting": true
    },
    {
      "word": "Dance",
      "onlyFor": [ ],
      "notFor": [ ],
      "gives": {
        "shown": [
          {
            "sort": "status",
            "things": [
              {
                "kind": "status",
                "key": "Status_Sulk",
                "name": "Sulking"
              }
            ],
            "names": [ ],
            "where": "the settlement of the event",
            "turns": 5,
            "gain": false,
            "does": [
              {
                "text": [
                  {
                    "text": "-1 Songs"
                  }
                ]
              }
            ],
            "opens": [ ]
          },
          {
            "sort": "enemyArmy",
            "things": [
              {
                "kind": "unit",
                "key": "Unit_Heron",
                "name": "Heron"
              }
            ],
            "names": [ ],
            "gain": false,
            "does": [ ],
            "opens": [ ]
          }
        ],
        "notShown": [ ]
      },
      "costs": true
    }
  ],
  "nobodys": [
    {
      "word": "Sit in the dark",
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Owl",
          "name": "Owl Court"
        }
      ]
    }
  ],
  "opening": [
    {
      "by": {
        "role": "narrator"
      },
      "text": [
        {
          "text": "It gets dark."
        }
      ],
      "onlyFor": [ ],
      "notFor": [ ],
      "onlyWith": [ ],
      "insteadOf": [ ]
    },
    {
      "by": {
        "role": "narrator"
      },
      "text": [
        {
          "text": "It rumbles again, and now everybody looks at you."
        }
      ],
      "onlyFor": [ ],
      "notFor": [ ],
      "onlyWith": [ ],
      "insteadOf": [ ]
    }
  ],
  "after": [
    [
      {
        "by": {
          "role": "councilor"
        },
        "text": [
          {
            "text": "It is "
          },
          {
            "text": "dark",
            "bold": true
          },
          {
            "text": " down here."
          }
        ],
        "onlyFor": [ ],
        "notFor": [ ],
        "onlyWith": [ ],
        "insteadOf": [ ]
      }
    ],
    [ ]
  ],
  "heading": {
    "title": "The Long Storm · Event | Endless Legend 2",
    "description": "Choices: Hide or Dance. The effects of each."
  }
};
