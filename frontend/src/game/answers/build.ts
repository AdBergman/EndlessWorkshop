import type { BuildAnswer } from "../technologyTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const build: BuildAnswer = {
  "uuid": "5a1f0c1e-0000-4000-8000-000000000001",
  "name": "Bright",
  "selectedFaction": "lantern",
  "techIds": [
    "Tech_Lens",
    "rope",
    "Endless Wick",
    "Necrophage_Technology_09_v2",
    "Candle Making"
  ],
  "createdAt": "2025-11-03T20:15:00",
  "faction": {
    "kind": "majorFaction",
    "key": "Faction_Lantern",
    "name": "Lantern Guild"
  },
  "technologies": [
    {
      "stored": "Tech_Lens",
      "technology": {
        "kind": "technology",
        "key": "Tech_Lens",
        "name": "Ground Lens"
      },
      "forThisFaction": true
    },
    {
      "stored": "rope",
      "technology": {
        "kind": "technology",
        "key": "Tech_Rope",
        "name": "Rope"
      },
      "forThisFaction": true
    },
    {
      "stored": "Endless Wick",
      "technology": {
        "kind": "technology",
        "key": "Tech_Wick",
        "name": "Endless Wick"
      },
      "forThisFaction": false
    },
    {
      "stored": "Necrophage_Technology_09_v2",
      "oldName": "Keystones",
      "forThisFaction": false
    },
    {
      "stored": "Candle Making",
      "forThisFaction": false
    }
  ]
};
