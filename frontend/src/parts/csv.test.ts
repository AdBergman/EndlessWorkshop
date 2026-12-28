import { toCsv } from "./csv";

describe("a file for a spreadsheet", () => {
  it("keeps commas, quotes and lines inside their cell", () => {
    expect(toCsv([["Name", "Price"], ['The "Old", Mill', 1058], ["two\nlines", undefined]])).toBe(
      '\uFEFF"Name","Price"\r\n"The ""Old"", Mill",1058\r\n"two\nlines",\r\n',
    );
  });

  it.each(["+6 Dust", "=HYPERLINK(1)", "-15% Dust", "@cmd", "\t=1+1"])("does not let %j be a formula", (words) => {
    expect(toCsv([[words]])).toBe(`\uFEFF" ${words.trim()}"\r\n`);
  });
});
