import type { Empire, Turn } from "./readReport";
import { citySteps, largestSteps } from "./steps";

const nothing = { food: 0, industry: 0, dust: 0, science: 0, influence: 0, approval: 0, populations: 0, technologies: 0, units: 0, territories: 0 };
const empire = (turns: (Partial<Turn> & { turn: number })[]): Empire => ({
  index: 0,
  factionKey: null,
  factionName: null,
  lastEra: null,
  eraTurns: [],
  turns: turns.map((turn) => ({ ...nothing, score: 0, cities: 1, ...turn })),
});

describe("the steps of an empire", () => {
  it("are the five largest of the score, up or down, with what else changed", () => {
    const scores = [10, 11, 13, 113, 63, 66, 70, 70.2];
    const steps = largestSteps(empire(scores.map((score, index) => ({ turn: index + 1, score, units: index === 3 ? 4 : 2, cities: index < 4 ? 1 : 2 }))));
    expect(steps.map(({ turn, score }) => [turn, score])).toEqual([[4, 100], [5, -50], [7, 4], [6, 3], [3, 2]]);
    expect(steps[0].by).toEqual({ score: 100, units: 2 });
    expect(steps[1].by).toEqual({ score: -50, units: -2, cities: 1 });
  });

  it("are none from before the game, over a turn that the file leaves out, and where it does not know", () => {
    const steps = largestSteps(empire([{ turn: 0 }, { turn: 1, score: 500 }, { turn: 2, score: null }, { turn: 3, score: 900 }, { turn: 5, score: 9000 }]));
    expect(steps).toEqual([]);
  });

  it("say when it had more Cities, and when fewer", () => {
    const { more, fewer } = citySteps(empire([1, 3, 3, 2, 0].map((cities, index) => ({ turn: index + 1, cities }))));
    expect(more.map(({ turn, by }) => [turn, by.cities])).toEqual([[2, 2]]);
    expect(fewer.map(({ turn, by }) => [turn, by.cities])).toEqual([[4, -1], [5, -2]]);
  });
});
