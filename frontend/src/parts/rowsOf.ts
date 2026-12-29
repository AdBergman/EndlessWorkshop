import type { CsvValue } from "./csv";

/** What a DataTable shows now: its titles, and every row with its key. Not what is opened, and no headings of groups. */
export function rowsOf(label: string): CsvValue[][] {
  const table = [...document.querySelectorAll("table")].find((one) => one.getAttribute("aria-label") === label);
  const titles = [...(table?.querySelectorAll("thead th") ?? [])].map(wordsOf);
  const rows = [...(table?.querySelectorAll<HTMLElement>("tr[data-key]") ?? [])];
  return [["Key", ...titles], ...rows.map((row) => [row.dataset.key, ...[...row.children].flatMap(cellsOf)])];
}

function cellsOf(cell: Element): CsvValue[] {
  const words = wordsOf(cell);
  const value = /^[+−-]?[\d,]+(\.\d+)?$/.test(words) ? Number(words.replaceAll(",", "").replace("−", "-")) : words;
  // One cell can stand for several columns.
  return [value, ...Array<undefined>((cell as HTMLTableCellElement).colSpan - 1)];
}

/** Its words, with a semicolon between the lines. */
const wordsOf = (element: Element): string =>
  linesOf(element)
    .map((words) => words.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("; ");

const blocks = "li, p, small, dl, ul, div";

function linesOf(node: Node): string[] {
  const lines = [""];
  for (const child of node.childNodes) {
    // The key of the row has been said.
    if (child instanceof Element && child.matches("[data-folded=key]")) continue;
    // A line that stands for several has each of them in words.
    if (child instanceof HTMLElement && child.dataset.each) {
      lines.push(child.dataset.each, "");
      continue;
    }
    if (child instanceof Element && child.matches("dd")) {
      // Its term stands once, before the first of its lines: "Beside a Farm +3 Food; Works +3 Industry".
      const [first = "", ...others] = linesOf(child).filter((words) => words.trim());
      lines[lines.length - 1] += ` ${first}`;
      lines.push(...others, "");
      continue;
    }
    if (child instanceof Element && (child.matches(blocks) || child.querySelector(blocks))) lines.push(...linesOf(child), "");
    else lines[lines.length - 1] += child.textContent;
  }
  return lines;
}
