/** For tests: the file of an invented game of five turns. No word in it stands anywhere else on the site. */

const measures = { food: 3, industry: 4, dust: 5, science: 6, influence: 0, approval: 50 };

/** The turns of an empire, from turn 0, from the number of its Cities on each. */
const turnsWith = (cities: number[], score: number) =>
  cities.map((amount, turn) => ({
    turn,
    ...(turn === 0
      ? { food: 0, industry: 0, dust: 0, science: 0, influence: 0, approval: 0, populations: 0, technologies: 0, units: 0, territories: 0, score: 0 }
      : { ...measures, populations: amount * 7, technologies: turn + 1, units: amount * 3, territories: amount * 2, score: score * turn }),
    cities: amount,
  }));

const empire = (empireIndex: number, faction: string, cities: number[], score: number, firstTurnPerEra: number[], finalEraIndex: number) => ({
  empireIndex,
  factionKey: `Faction_${faction}`,
  factionDisplayName: `${faction}ish`,
  techCount: 6,
  finalEraIndex,
  firstTurnPerEra,
  perTurn: turnsWith(cities, score),
});

const technology = (empireIndex: number, turn: number, key: string, name: string) => ({
  empireIndex,
  turn,
  technologyDefinitionName: key,
  technologyDisplayName: name,
});

const city = (empireIndex: number, name: string) => ({
  empireIndex,
  name,
  isCapital: true,
  territoryCount: 2,
  extensionDistrictsCount: 5,
  population: 7,
  maxPopulation: 12,
  foodStock: 10,
  maxFoodStock: 100,
  foodGainInPercent: 0.56,
  turnBeforeGrowth: 2,
  growingPopulationName: "Glimmerkin",
  approvalNetInPercent: 0.5,
  settlementApprovalDisplayName: "Humming",
  productionNet: 44.5,
  currentConstructibleDisplayName: "Quillworks",
  fortification: 100,
  numberOfPresentMilitiaUnits: 0,
  isBesieged: false,
  isMutinous: false,
  distanceWithCapital: 0,
});

/** The reader hosted it and played the Lantern Guild, as did one of the others. Two played the Reed Folk; one of them lost its only City. */
export const inventedReport = {
  version: "1.0",
  generatedAtUtc: "2031-07-09T10:11:12.1234567Z",
  gameId: "EL2_Zyxgame",
  allStats: {
    empireCount: 4,
    maxTurn: 5,
    topScoreEmpire: 2,
    topScore: 5000,
    game: { difficulty: "Murderous", mapSize: "Vastish", gameSpeed: "Snailish" },
    victory: {
      victoryPreset: "EndGameDefinition_Zyx",
      actualVictoryCondition: "VictoryPath",
      victoryConditionsEnabled: "GrottoesEmptied:True;TurnLimit:True;Population:False",
    },
    empires: [
      empire(0, "Lantern", [0, 1, 1, 2, 2, 2], 300, [1, 1, 3, 5], 3),
      empire(1, "Reed", [0, 0, 1, 1, 0, 0], 20, [1, 1, 0, 0], 1),
      empire(2, "Reed", [0, 1, 1, 1, 1, 1], 1000, [1, 1, 2, 4], 3),
      empire(3, "Lantern", [0, 0, 1, 1, 1, 1], 100, [1, 1, 4, 0], 2),
    ],
  },
  techOrder: {
    empireCount: 4,
    entryCount: 6,
    // Two are in today's game, under other names there. One is known by the name that it had. Nobody knows the mill.
    entries: [
      technology(0, 3, "Technology_Zyxmill", "%Technology_ZyxmillTitle"),
      technology(0, 1, "Tech_Rope", "Knotlore"),
      technology(0, 3, "Tech_Lens", "Glasslore"),
      technology(2, 4, "Technology_Zyxlamp", "Lamplore"),
      technology(2, 1, "Tech_Rope", "Knotlore"),
      technology(3, 2, "Tech_Rope", "Knotlore"),
    ],
  },
  cityBreakdown: { cityCount: 2, cities: [city(0, "Oddhaven"), city(2, "Wrenmoor")] },
};
