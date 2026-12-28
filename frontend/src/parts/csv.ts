/** Undefined: the cell stays empty. */
export type CsvValue = string | number | undefined;

/** The text of a file that a spreadsheet opens as a table. */
export function toCsv(rows: CsvValue[][]): string {
  // The mark at the beginning tells Excel how the letters are written, or it would spoil every one that is not English.
  return `\uFEFF${rows.map((row) => `${row.map(cell).join(",")}\r\n`).join("")}`;
}

function cell(value: CsvValue): string {
  if (typeof value !== "string") return `${value ?? ""}`;
  // A spreadsheet takes "+6 Dust" and "=1+1" for a formula. Behind a space they are words.
  const words = /^\s*[=+\-@]/.test(value) ? ` ${value.trimStart()}` : value;
  return `"${words.replaceAll('"', '""')}"`;
}
