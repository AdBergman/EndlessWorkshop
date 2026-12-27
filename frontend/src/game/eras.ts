/** How many Eras a game has. The filters are drawn before anything is loaded, so they cannot wait for /api/game/info. */
export const lastEra = 6;

/** "2" of an address as a number. Undefined for anything that is no Era. */
export function readEra(text: string | null): number | undefined {
  const era = Number(text);
  return Number.isInteger(era) && era >= 1 && era <= lastEra ? era : undefined;
}
