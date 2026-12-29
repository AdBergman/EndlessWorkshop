import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

/* Keeps the borders of the table in docs/backend/rebuild-architecture.md. */

const SRC = resolve(__dirname, "..");
/** Of the site before the rebuild. They are on their way out and not checked. The new pages share only the Seo of `components`. */
const OLD = ["api", "components", "data", "features", "hooks", "lib", "pages", "stores", "types", "utils"];
/** The frame knows every page. */
const UNCHECKED = [...OLD, "app", "tests"];
const FOR_ALL = ["app", "components"];
/** Every other folder is a page, a new one too. */
const MAY_USE: Record<string, string[]> = { parts: FOR_ALL, game: [...FOR_ALL, "parts"] };
const OF_A_PAGE = [...FOR_ALL, "parts", "game"];

const folderOf = (path: string) => relative(SRC, path).split("/")[0];

const usedBy = (file: string) =>
  [...readFileSync(file, "utf8").matchAll(/(?:from|import|mock)\s*\(?\s*["'](@\/|\.\.?\/)([^"']+)["']/g)].map(([, start, rest]) =>
    folderOf(start === "@/" ? join(SRC, rest) : resolve(file, "..", start + rest)),
  );

it("lets a page use what is shared, and never another page", () => {
  const files = readdirSync(SRC, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(tsx?|css)$/.test(entry.name))
    .map(({ parentPath, name }) => join(parentPath, name))
    .filter((file) => relative(SRC, file).includes("/") && !UNCHECKED.includes(folderOf(file)))
    // A test may open the page that its links lead to.
    .filter((file) => !file.includes(".test."));

  const broken = files.flatMap((file) => {
    const home = folderOf(file);
    const mayUse = [home, ...(MAY_USE[home] ?? OF_A_PAGE)];
    return usedBy(file)
      .filter((folder) => !mayUse.includes(folder))
      .map((folder) => `${relative(SRC, file)} uses ${folder}`);
  });

  expect(files.length).toBeGreaterThan(0);
  expect(broken).toEqual([]);
});
