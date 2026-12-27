/** How many Eras the filters offer. They are drawn before anything is loaded; My game asks the backend. */
export const erasToChoose = 6;

/** "2" of an address as a number. Undefined for anything that is no Era. */
export function readEra(text: string | null): number | undefined {
  const era = Number(text);
  return Number.isInteger(era) && era > 0 ? era : undefined;
}
