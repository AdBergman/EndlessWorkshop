/** "212 units", and while some of them are hidden "7 of 212 units". */
export const countOf = (found: number, all: number, name: string) =>
  `${found < all ? `${found.toLocaleString("en")} of ` : ""}${all.toLocaleString("en")} ${name}`;
