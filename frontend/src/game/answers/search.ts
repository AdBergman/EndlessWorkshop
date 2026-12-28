import type { SearchAnswer } from "../types";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const search: SearchAnswer = {
  "q": "light",
  "hits": [
    {
      "ref": {
        "kind": "unit",
        "key": "Unit_Lighthouse",
        "name": "Lighthouse"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      }
    },
    {
      "ref": {
        "kind": "quest",
        "key": "Story_Reed_1",
        "name": "Lights Out"
      }
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Lantern_Units",
        "name": "First Lights"
      },
      "line": "Two of them are up already"
    },
    {
      "ref": {
        "kind": "deed",
        "key": "Deed_First",
        "name": "First Light"
      },
      "line": "Be the first to light 12 Beacons."
    },
    {
      "ref": {
        "kind": "victoryCondition",
        "key": "Goal_Torches",
        "name": "Torchlight"
      },
      "line": "Build 3 Reed Torches."
    },
    {
      "ref": {
        "kind": "technology",
        "key": "Tech_Lens",
        "name": "Ground Lens"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "line": "Light ×2 for each Lamp"
    },
    {
      "ref": {
        "kind": "resource",
        "key": "Resource_Oil",
        "name": "Lamp Oil"
      },
      "line": "Light ×2 for each Lamp"
    },
    {
      "ref": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "line": "They keep the lights on."
    },
    {
      "ref": {
        "kind": "technology",
        "key": "Tech_Mirror",
        "name": "Twin Mirror"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
      },
      "line": "Twice the light, half the lamp."
    },
    {
      "ref": {
        "kind": "term",
        "key": "BattleCriticalStrike",
        "name": "Flash"
      },
      "line": "Is brighter: 140% of the most light it can give."
    }
  ]
};
