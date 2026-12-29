// Says how much script a visitor loads, packed as the server sends it, and fails before that is too much. After `npm run build`.
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";

const DIST = process.argv[2] ?? "dist";
const MOST_KB_FOR_EVERY_PAGE = 110;
/** All that a first look at a page loads, with what every page needs and what it shares with others. */
const MOST_KB_FOR_ONE_PAGE = 142;
/** Each file is one more round to the server. See the groups in vite.config.ts. */
const MOST_FILES_FOR_ONE_PAGE = 20;
/** Pages of the site before the rebuild. They go, and nobody makes them smaller. */
const OLD_PAGES = ["AdminImportPage", "CodexPage", "GameSummaryPage"];

const read = (file) => readFileSync(`${DIST}/assets/${file}`, "utf8");
const nameOf = (file) => file.replace(/-[\w-]{8}\.js$/, "");
const found = (text, pattern) => [...text.matchAll(pattern)].map(([, file]) => file);

/** These files and everything that they cannot start without. */
function withImports(files, all = new Set()) {
  for (const file of files.filter((one) => !all.has(one))) {
    all.add(file);
    withImports(found(read(file), /(?:from|import)\s*["'`]\.\/([^"'`]+\.js)["'`]/g), all);
  }
  return all;
}

const packed = (files) => [...files].reduce((sum, file) => sum + gzipSync(read(file)).length, 0) / 1024;

const problems = [];
function check(what, files, most) {
  const size = packed(files);
  console.log(`${size.toFixed(1).padStart(6)} KB of ${most} in ${String(files.size).padStart(2)} files  ${what}`);
  if (size > most) problems.push(`${what} loads ${size.toFixed(1)} KB of script, and ${most} KB is the most.`);
  if (files.size > MOST_FILES_FOR_ONE_PAGE) problems.push(`${what} loads ${files.size} scripts, and ${MOST_FILES_FOR_ONE_PAGE} is the most.`);
}

const pages = readdirSync(DIST).filter((file) => file.endsWith(".html"));
const scriptsOf = (page) => found(readFileSync(`${DIST}/${page}`, "utf8"), /src="\/assets\/([^"]+\.js)"/g);
const forAll = withImports(pages.flatMap(scriptsOf));
check("every page", forAll, MOST_KB_FOR_EVERY_PAGE);

const later = new Set([...forAll].flatMap((file) => found(read(file), /import\(["'`]\.\/([^"'`]+\.js)["'`]\)/g)));
for (const page of [...later].filter((file) => !OLD_PAGES.includes(nameOf(file))).sort()) {
  check(nameOf(page), withImports([page], new Set(forAll)), MOST_KB_FOR_ONE_PAGE);
}

if (scriptsOf("encyclopedia.html").length) problems.push("The encyclopedia is read without a script, and now its page loads one.");
if (later.size === 0) problems.push("No page was found that is loaded on its own. Has the build another form now?");
problems.forEach((problem) => console.error(problem));
process.exitCode = problems.length ? 1 : 0;
