import { readFileSync as read, writeFileSync as write, copyFileSync as copy } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const root = "../../";
const json = (path) => JSON.parse(read(root + path, "utf8"));
const data = (key) => json("app/src/main/resources/data/" + key + ".json");
const quest = json("docs/diagnostics/quest-branch-continuity/quest-branch-continuity-diagnostic.json");
const lines = quest.map((x) => [
  x.questLineKey.slice(13),
  x.chapter,
  x.step,
  x.label,
  ...["nextEntryKeys", "failureEntryKeys", "convergesIntoEntryKeys"].map((k) => [
    ...new Set(
      Array.from(x[k].matchAll(/Chapter(\d+)_Step(\d+)/g), (m) => Number(m[1]) + "." + Number(m[2])),
    ),
  ]),
]);
const sample = { lines };
for (const k of ["techs", "districts", "improvements", "treaties"]) sample[k] = data(k);
write("dist/sample.js", "const sample=" + JSON.stringify(sample) + ";\n");
write(
  "dist/units.js",
  "const units=" + JSON.stringify(data("units").filter((u) => u.name !== "Chosen")) + ";\n",
);
copy(root + "docs/design-references/quest-explorer-target-lore.png", "dist/quest-reference.png");
const symbols = new Set(Object.values(json("frontend/public/svg/manifest.json")));
for (const path of symbols)
  if (path.includes("UI_UnitItem_UnitClass_"))
    copy(root + "frontend/public" + path, "dist/" + path.split("_").pop());
for (const name of ["Aspect", "LastLord", "KinOfSheredyn", "Necrophage"])
  copy(root + "frontend/public/svg/factions/UI_Faction_" + name + ".svg", "dist/" + name + ".svg");
