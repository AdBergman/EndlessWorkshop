import type { BuildAnswer } from "../technologyTypes";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const build: BuildAnswer = {
  "uuid": "5a1f0c1e-0000-4000-8000-000000000001",
  "name": "Bright",
  "selectedFaction": "lantern",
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
      }
    },
    {
      "stored": "rope",
      "technology": {
        "kind": "technology",
        "key": "Tech_Rope",
        "name": "Rope"
      }
    },
    {
      "stored": "Endless Wick",
      "technology": {
        "kind": "technology",
        "key": "Tech_Wick",
        "name": "Endless Wick"
      }
    },
    {
      "stored": "Necrophage_Technology_09_v2",
      "oldName": "Keystones"
    },
    {
      "stored": "Candle Making"
    }
  ]
};
