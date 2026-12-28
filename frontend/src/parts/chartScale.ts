/* Where things stand in a LineChart. */

const roundSteps = [1, 2, 2.5, 4, 5, 10];

/** At most five round values at the side, up to above the highest, and 0 among them. The lowest may stand below them all. */
export function valuesAtTheSide(lowest: number, highest: number): number[] {
  const [low, high] = [Math.min(0, lowest), Math.max(0, highest)];
  const least = Math.max(1, (high - low) / 4);
  const power = 10 ** Math.floor(Math.log10(least));
  const fits = (step: number) => Math.ceil(high / step) - Math.ceil(low / step) <= 4;
  const steps = [...roundSteps, ...roundSteps.map((step) => step * 10)].map((step) => step * power);
  const step = steps.find((one) => Number.isInteger(one) && one >= least && fits(one))!;
  // Plus 0, or a little below 0 would become "-0".
  const first = Math.ceil(low / step) + 0;
  const amount = low === high ? 1 : Math.ceil(high / step) - first;
  return Array.from({ length: amount + 1 }, (_, index) => (first + index) * step);
}

/** Round numbers between the first and the last, which are always there, and no more than so many. */
export function roundBetween(first: number, last: number, most: number): number[] {
  if (last <= first) return [first];
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((one) => (last - first) / one <= most) ?? 1000;
  const between = [];
  // Not so close to the ends that two numbers would touch.
  for (let one = Math.ceil(first / step) * step; one < last; one += step) {
    if (one - first >= step * 0.6 && last - one >= step * 0.6) between.push(one);
  }
  return [first, ...between, last];
}

/** Moves names apart that would cover each other, and keeps them between the edges. In the order in which they are given. */
export function apart(places: number[], gap: number, top: number, bottom: number): number[] {
  const order = places.map((_, index) => index).sort((one, other) => places[one] - places[other]);
  const result = [...places];
  let above = top - gap;
  for (const index of order) above = result[index] = Math.max(result[index], above + gap);
  let below = bottom + gap;
  for (const index of order.reverse()) below = result[index] = Math.min(result[index], below - gap);
  return result;
}
