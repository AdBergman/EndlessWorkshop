/** How many Eras the game has. The filters are drawn before anything is loaded; the panel of My game asks the backend. */
export const erasToChoose = 6;

/** Where an Era stands on a page that has all of them under each other. In an address: "#era-2". */
export const placeOfEra = (era: number) => `era-${era}`;

/** "2" of an address as a number. Undefined for anything that is no Era of the game. */
export function readEra(text: string | null): number | undefined {
  const era = Number(text);
  return Number.isInteger(era) && era >= 1 && era <= erasToChoose && text === `${era}` ? era : undefined;
}
