import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { heroes, nobodysTarget } from "@/game/against";
import { erasToChoose, readEra } from "@/game/eras";
import { Emblem } from "@/game/Emblem";
import { heroIcon, unitClassIcon } from "@/game/icons";
import { MyGameButton } from "@/game/MyGameButton";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import type { Ref } from "@/game/types";
import type { PathUnit } from "@/game/units/paths";
import { stepInWords } from "@/game/unitWords";
import { anyOf } from "@/game/words";
import { Filtered, type Filter, type FilterOption } from "@/parts/Filtered";
import { Icon } from "@/parts/Icon";
import { SearchBox, TypedInput } from "@/parts/Toolbar";
import { allMajor, allMinor, findUnits, limits, noFaction, noFilters, passes, relatedTo, type Known } from "./unitList";
import styles from "./UnitFilters.module.css";

interface UnitFiltersProps {
  units: PathUnit[];
  known: Known;
  /** What passes the filters. Undefined while the units are on the way. */
  result?: SearchResult<PathUnit>;
  /** What belongs to the whole table. */
  whole: ReactNode;
  children: ReactNode;
}

/** The page with its title and its filters. Every filter stands in the address and nowhere else. */
export function UnitFilters({ units, known, result, whole, children }: UnitFiltersProps) {
  const { params, go, filterBy } = useAddress();
  const value = (name: string) => params.get(name) ?? "";

  const filter = (name: keyof typeof passes, title: string, options: FilterOption[], more?: Partial<Filter>): Filter => {
    // Asked for each option, and the same for all of them.
    let others: PathUnit[] | undefined;
    const count = (option: string) => {
      const without = new URLSearchParams(params);
      without.delete(name);
      others ??= findUnits(units, without, known).found;
      return others.filter((unit) => passes[name](unit, option, known)).length;
    };
    return { name, title, options, count, ...more };
  };
  const classes = optionsOf(units.map(({ unitClass: { key, name } }) => ({ value: key, name, icon: <Icon src={unitClassIcon(key) ?? ""} /> })));
  const spared = nobodysTarget(units.map(({ unitClass }) => unitClass), known.classBonuses);
  const isSpared = (key: string) => key !== value("against") && spared.some((one) => one.key === key);
  const foes = [...classes.filter((one) => !isSpared(one.value)), { value: heroes, name: "Heroes", icon: <Icon src={heroIcon} /> }];
  const sparedNames = [...new Set(spared.map(({ name }) => name))].sort();
  const filters = [
    filter("class", "Class", classes),
    filter("era", "Era", eraOptions, { note: "What can be had by then" }),
    filter("against", "Good against", foes.map((foe) => ({ ...foe, words: `Good against ${foe.name}` })), {
      note: spared.length > 0 ? `No class has a bonus against ${anyOf(sparedNames)}.` : "Does more Damage by its class",
    }),
    filter("faction", "Faction", factionOptions(units), { isInTitle: true }),
    filter("tier", "Step", optionsOf(units.map(({ tier }) => ({ value: `${tier}`, name: stepInWords(tier) })))),
  ];
  const others = [
    { name: "q", words: value("q") && `“${value("q")}”` },
    ...limits.map(({ id, title }) => ({ name: id, words: value(id) && `${title} ${value(id)}` })),
    { name: "with", words: units.flatMap(relatedTo).find((ref) => ref.key === value("with"))?.name },
  ];

  const faction = factionOptions(units).find((one) => one.value === value("faction"))?.name;
  const isAll = Object.keys(noFilters).every((name) => !value(name));
  const inside = [value("faction") && (kindInWords[value("faction")] ?? `in ${faction}`), readEra(value("era")) && `by Era ${value("era")}`];
  return (
    <Filtered
      title={result ? titleOf(result.found.length, value("faction"), faction, isAll) : "Units"}
      filters={filters}
      isWaiting={!result}
      others={others}
      search={
        <>
          <SearchBox
            label="Search units and abilities"
            example="Names and what they do: against flying"
            value={value("q")}
            onChange={(q) => filterBy({ q })}
          />
          <MyGameButton />
        </>
      }
      more={
        <div role="group" aria-label="Numbers">
          <h2>Numbers</h2>
          {limits.map(({ id, label }) => (
            <label key={id} className={styles.limit}>
              {label}
              <TypedInput type="number" min="0" placeholder="Any" value={value(id)} onChange={(amount) => filterBy({ [id]: amount })} />
            </label>
          ))}
        </div>
      }
      onReset={() => filterBy({ ...noFilters, sort: null })}
      whole={whole}
    >
      {result && (
        <SearchNotes
          result={result}
          inside={inside.filter(Boolean).join(" ")}
          all="units"
          onShowMore={() => go({ faction: null, era: null })}
          onNarrow={({ kind, key }) => filterBy({ [kind === "unitClass" ? "class" : "with"]: key })}
        />
      )}
      {children}
    </Filtered>
  );
}

/** "All 212 units", "24 units of the Kin of Sheredyn", "3 units". */
function titleOf(amount: number, wanted: string, faction: string | undefined, isAll: boolean): string {
  const units = `${amount} unit${amount === 1 ? "" : "s"}`;
  if (wanted === noFaction) return `${units} of no faction`;
  if (wanted === allMajor) return `${units} of the major factions`;
  if (wanted === allMinor) return `${units} of the minor factions`;
  if (faction) return `${units} of ${/^the /i.test(faction) ? "" : "the "}${faction}`;
  return isAll ? `All ${units}` : units;
}

/** What the faction filter can say beside a faction, for "not …". */
const kindInWords: Record<string, string> = {
  [allMajor]: "in a major faction",
  [allMinor]: "in a minor faction",
  [noFaction]: "among those without a faction",
};

const eraOptions = Array.from({ length: erasToChoose }, (_, index) => ({ value: `${index + 1}`, name: `By Era ${index + 1}` }));

function optionsOf(all: FilterOption[]): FilterOption[] {
  const different = new Map(all.map((option) => [option.value, option]));
  return [...different.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
}

function factionOptions(units: PathUnit[]): FilterOption[] {
  const of = (kind: Ref["kind"]) =>
    optionsOf(
      units.flatMap(({ faction }) => (faction?.kind === kind ? { value: faction.key, name: faction.name, icon: <Emblem faction={faction} /> } : [])),
    );
  return [
    { value: allMajor, name: "All major factions" },
    ...of("majorFaction"),
    { value: allMinor, name: "All minor factions" },
    ...of("minorFaction"),
    ...(units.some((unit) => !unit.faction) ? [{ value: noFaction, name: "No faction" }] : []),
  ];
}
