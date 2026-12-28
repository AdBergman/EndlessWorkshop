import { apart, roundBetween, valuesAtTheSide } from "./chartScale";

describe("the values at the side of a chart", () => {
  it.each([
    [0, 151517, [0, 40000, 80000, 120000, 160000]],
    // A treasury can be in debt.
    [-728, 14335, [0, 4000, 8000, 12000, 16000]],
    [-9000, 10000, [-5000, 0, 5000, 10000]],
    [0, 8, [0, 2, 4, 6, 8]],
    [0, 1, [0, 1]],
    [0, 0, [0, 1]],
    [5, 3.5, [0, 1, 2, 3, 4]],
    [-9, -2, [-8, -4, 0]],
    [0, 100, [0, 25, 50, 75, 100]],
  ])("from %d to %d are round, and 0 is one of them", (lowest, highest, values) => {
    expect(valuesAtTheSide(lowest, highest)).toEqual(values);
  });

  it("hold everything, whatever the size", () => {
    for (let power = -2; power < 9; power += 0.37) {
      const highest = 10 ** power;
      for (const lowest of [0, -highest / 7, -highest]) {
        const values = valuesAtTheSide(lowest, highest);
        expect(values.length).toBeLessThanOrEqual(5);
        expect(values).toContain(0);
        expect(values[0] - (values[1] - values[0])).toBeLessThan(lowest);
        expect(values.at(-1)).toBeGreaterThanOrEqual(highest);
      }
    }
  });
});

describe("the numbers under a chart", () => {
  it("begin with the first and end with the last, and no two touch", () => {
    expect(roundBetween(1, 208, 12)).toEqual([1, 20, 40, 60, 80, 100, 120, 140, 160, 180, 208]);
    expect(roundBetween(1, 208, 9)).toEqual([1, 25, 50, 75, 100, 125, 150, 175, 208]);
    expect(roundBetween(1, 5, 12)).toEqual([1, 2, 3, 4, 5]);
    expect(roundBetween(1, 1, 12)).toEqual([1]);
  });
});

describe("names beside each other", () => {
  it("move apart, stay in their order and between the edges", () => {
    expect(apart([50, 10, 51], 15, 0, 100)).toEqual([50, 10, 65]);
    expect(apart([99, 100, 98], 15, 0, 100)).toEqual([85, 100, 70]);
    expect(apart([0, 0], 15, 0, 100)).toEqual([0, 15]);
  });
});
