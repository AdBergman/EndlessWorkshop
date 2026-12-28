/** What a reader can say about their map. */
export interface GameMap {
  territories: number;
  empires: number;
}

export interface Choice {
  /** Its name in the address. */
  name: keyof GameMap;
  label: string;
  min: number;
  max: number;
  step: number;
  /** Before a reader says something. */
  start: number;
}

/** The game's maps are made for up to 8 empires. */
export const choices: Choice[] = [
  { name: "territories", label: "Territories", min: 1, max: 999, step: 10, start: 100 },
  { name: "empires", label: "Major empires", min: 2, max: 8, step: 1, start: 6 },
];

export const canBe = (value: number, { min, max }: Choice) => Number.isInteger(value) && value >= min && value <= max;

export function read(params: URLSearchParams, choice: Choice): number {
  const value = Number(params.get(choice.name));
  return canBe(value, choice) ? value : choice.start;
}

export const mapOf = (params: URLSearchParams): GameMap => ({ territories: read(params, choices[0]), empires: read(params, choices[1]) });
