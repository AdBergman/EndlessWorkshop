import type { SearchAnswer } from "../types";

/** Written by a backend test from its invented game file. Do not edit; see AnswerFile.java. */
export const search: SearchAnswer = {
  "q": "light",
  "all": 14,
  "kinds": [
    {
      "kind": "quest",
      "count": 3
    },
    {
      "kind": "technology",
      "count": 2
    },
    {
      "kind": "councilorEffect",
      "count": 1
    },
    {
      "kind": "deed",
      "count": 1
    },
    {
      "kind": "majorFaction",
      "count": 1
    },
    {
      "kind": "resource",
      "count": 1
    },
    {
      "kind": "status",
      "count": 1
    },
    {
      "kind": "term",
      "count": 1
    },
    {
      "kind": "trait",
      "count": 1
    },
    {
      "kind": "unit",
      "count": 1
    },
    {
      "kind": "victoryCondition",
      "count": 1
    }
  ],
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
      },
      "line": "Torchbearer; Glow",
      "sources": [
        {
          "way": "gauge",
          "name": "Oil Level",
          "opens": "evolution",
          "step": 2,
          "sometimes": false,
          "onlyFor": [
            {
              "kind": "majorFaction",
              "key": "Faction_Lantern",
              "name": "Lantern Guild"
            }
          ]
        }
      ]
    },
    {
      "ref": {
        "kind": "quest",
        "key": "Story_Reed_1",
        "name": "Lights Out"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
      "place": {
        "faction": {
          "kind": "majorFaction",
          "key": "Faction_Reed",
          "name": "Reed Folk"
        },
        "chapter": 1,
        "step": 1,
        "after": [ ]
      },
      "line": "Somebody has to turn off the light."
    },
    {
      "ref": {
        "kind": "quest",
        "key": "Story_Reed_1_Next",
        "name": "Lights Out"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Reed",
        "name": "Reed Folk"
      },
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
      "line": "Blow it out / Hit the drum"
    },
    {
      "ref": {
        "kind": "trait",
        "key": "Trait_Lantern_Units",
        "name": "First Lights"
      },
      "faction": {
        "kind": "majorFaction",
        "key": "Faction_Lantern",
        "name": "Lantern Guild"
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
        "kind": "councilorEffect",
        "key": "Council_Candle",
        "name": "Candlelight"
      },
      "line": "+1 Songs"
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
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        }
      ],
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
        "kind": "quest",
        "key": "Quest_Dark",
        "name": "Afraid of the Dark"
      },
      "line": "Light a candle / Go to bed"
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
      "onlyFor": [
        {
          "kind": "majorFaction",
          "key": "Faction_Lantern",
          "name": "Lantern Guild"
        }
      ],
      "line": "Twice the light, half the lamp."
    },
    {
      "ref": {
        "kind": "status",
        "key": "Status_Night_Shift",
        "name": "Night Shift"
      },
      "on": "empire",
      "line": "−0.5 Light for each Owl with a Lamp",
      "from": [
        {
          "kind": "ability",
          "count": 1,
          "name": "Wide Hat"
        }
      ]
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
