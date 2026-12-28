/* Reading a file that anybody can have changed: null is what it does not say, or says in a wrong shape. */

export type Values = Record<string, unknown>;

export const valuesOf = (value: unknown): Values =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Values) : {};

export const wordIn = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);

export const numberIn = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);

/** Of what nobody can have less than none. */
export const amountIn = (value: unknown): number | null => (Number(numberIn(value)) >= 0 ? numberIn(value) : null);

export const countIn = (value: unknown): number | null => (Number.isInteger(value) && Number(value) >= 0 ? Number(value) : null);

/** The number of an empire. A game has at most a handful, and a spoiled number must not make a table of a million rows. */
export const indexIn = (value: unknown): number | null => (Number(countIn(value)) < 100 ? countIn(value) : null);

export interface List<T> {
  found: T[];
  /** With those that cannot be read. */
  all: number;
}

/** Those that can be read. */
export function readAll<T>(list: unknown, read: (one: Values, index: number) => T | undefined): List<T> {
  const all: unknown[] = Array.isArray(list) ? list : [];
  return { found: all.map((one, index) => read(valuesOf(one), index)).filter((one) => one !== undefined), all: all.length };
}
