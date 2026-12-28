import { useAddress } from "@/app/useAddress";
import { erasToChoose, readEra } from "@/game/eras";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import type { Unit } from "@/game/unitTypes";
import { stepInWords } from "@/game/unitWords";
import { countOf } from "@/parts/countOf";
import { FilterLine } from "@/parts/FilterLine";
import { Choice, SearchBox, TypedInput, type Option } from "@/parts/Toolbar";
import { eraOf } from "./paths";
import { allMajor, allMinor, limits, noFaction, noFilters, relatedTo } from "./unitList";

interface UnitFiltersProps {
  units: Unit[];
  /** What passes the filters. Undefined while the units are on the way. */
  result?: SearchResult<Unit>;
}

/** The filters that are not needed every time, folded behind one button. */
const more = ["tier", ...limits.map((limit) => limit.id)];

/** Every filter stands in the address and nowhere else. */
export function UnitFilters({ units, result }: UnitFiltersProps) {
  const { params, adjust, go } = useAddress();
  const value = (name: string) => params.get(name) ?? "";
  const options = {
    faction: factionOptions(units),
    era: eraOptions,
    class: optionsOf(units.map((unit) => ({ value: unit.unitClass.key, name: unit.unitClass.name }))),
    tier: optionsOf(units.map((unit) => ({ value: String(unit.tier), name: stepInWords(unit.tier) }))),
  };
  const choice = (name: keyof typeof options, label: string, all: string) => (
    <Choice label={label} all={all} options={options[name]} value={value(name)} onChange={(chosen) => adjust({ [name]: chosen })} />
  );
  const wordsOf = (name: keyof typeof options) => options[name].find((option) => option.value === value(name))?.name;
  const chosen = (["faction", "era", "class", "tier"] as const).map((name) => ({ name, words: wordsOf(name) }));
  const numbered = limits.map(({ id, title }) => ({ name: id, words: value(id) && `${title} ${value(id)}` }));
  const shared = units.flatMap(relatedTo).find((ref) => ref.key === value("with"))?.name;

  const era = readEra(params.get("era"));
  const faction = value("faction") && (kindInWords[value("faction")] ?? `in ${wordsOf("faction")}`);

  return (
    <>
      <FilterLine
        search={
          <SearchBox
            label="Search units and abilities"
            example="Names and what they do: against flying"
            value={value("q")}
            onChange={(q) => adjust({ q })}
          />
        }
        choices={
          <>
            {choice("faction", "Faction", "All factions")}
            {choice("era", "Era", "All Eras")}
            {choice("class", "Class", "All classes")}
          </>
        }
        more={
          <>
            {choice("tier", "Step", "All steps")}
            {limits.map((limit) => (
              <label key={limit.id}>
                {limit.title}{" "}
                <TypedInput
                  type="number"
                  min="0"
                  placeholder="Any"
                  value={value(limit.id)}
                  onChange={(amount) => adjust({ [limit.id]: amount })}
                />
              </label>
            ))}
          </>
        }
        moreOn={more.filter(value).length}
        onClearMore={() => adjust(Object.fromEntries(more.map((name) => [name, null])))}
        filters={[...chosen, ...numbered, { name: "with", words: shared, chipOnly: true }]}
        onRemove={(name) => adjust({ [name]: null })}
        onReset={() => adjust({ ...noFilters, sort: null })}
        count={result && countInWords(result.found, units.length, era !== undefined)}
      >
        <MyGameButton />
      </FilterLine>
      {result && (
        <SearchNotes
          result={result}
          inside={[faction, era && `by Era ${era}`].filter(Boolean).join(" ")}
          all="units"
          onShowMore={() => go({ faction: null, era: null })}
          onNarrow={({ kind, key }) => adjust({ [kind === "unitClass" ? "class" : "with"]: key })}
        />
      )}
    </>
  );
}

/** What the faction filter can say beside a faction, for "not …". */
const kindInWords: Record<string, string> = {
  [allMajor]: "in a major faction",
  [allMinor]: "in a minor faction",
  [noFaction]: "among those without a faction",
};

const eraOptions = Array.from({ length: erasToChoose }, (_, index) => ({ value: `${index + 1}`, name: `By Era ${index + 1}` }));

function countInWords(found: Unit[], all: number, byEra: boolean): string {
  const withoutEra = byEra ? found.filter((unit) => eraOf(unit) === undefined).length : 0;
  return `${countOf(found.length, all, "units")}${withoutEra > 0 ? `, ${withoutEra} with no fixed Era` : ""}`;
}

function optionsOf(all: Option[]): Option[] {
  const different = new Map(all.map((option) => [option.value, option]));
  return [...different.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
}

function factionOptions(units: Unit[]): Option[] {
  const factions = optionsOf(
    units.flatMap(({ faction }) => (faction ? { value: faction.key, name: faction.name, group: groupOf(faction.kind) } : [])),
  );
  const [major, minor] = [groupOf("majorFaction"), groupOf("minorFaction")].map((group) =>
    factions.filter((faction) => faction.group === group),
  );
  const kinds = [
    { value: allMajor, name: "All major factions" },
    { value: allMinor, name: "All minor factions" },
  ];
  const none = units.some((unit) => !unit.faction) ? [{ value: noFaction, name: "No faction" }] : [];
  return [...kinds, ...major, ...minor, ...none];
}

const groupOf = (kind: string) => (kind === "majorFaction" ? "Major factions" : "Minor factions");
