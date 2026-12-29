import type { ReactNode } from "react";
import type { AddressChanges } from "@/app/useAddress";
import { Emblem } from "@/game/Emblem";
import { erasToChoose } from "@/game/eras";
import { nameOfYield, pictureOf, yieldsToChoose } from "@/game/helpsWith";
import { theFactions } from "@/game/forWhom";
import { textIcon } from "@/game/icons";
import { MyGameButton } from "@/game/MyGameButton";
import { readAmount, useMyGame } from "@/game/myGame";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction, YieldKind } from "@/game/types";
import { Filtered, type Filter } from "@/parts/Filtered";
import { Icon } from "@/parts/Icon";
import type { Tab } from "@/parts/Tabs";
import { SearchBox, TypedInput } from "@/parts/Toolbar";
import styles from "./ResearchFilters.module.css";
import { amountWith, needs, type Filters, type Need } from "./technologyList";
import type { Question } from "./whatHelps";

interface ResearchFiltersProps {
  tabs: { label: string; tabs: Tab[] };
  technologies: Technology[];
  factions: MajorFaction[];
  filters: Filters;
  /** The question about another yield, for the same faction. */
  ask: (kind: YieldKind) => Question;
  /** How many are left. Undefined while something is on the way that the list needs. */
  amount?: number;
  onChange: (changes: AddressChanges) => void;
  /** What belongs to the whole table. */
  whole: ReactNode;
  children: ReactNode;
}

/** All that a filter can have in the address, taken out. */
export const noFilters = { q: null, faction: null, own: null, field: null, era: null, helps: null, needs: null };

/** Research with its title and its filters. Every filter stands in the address and nowhere else. */
export function ResearchFilters({ tabs, technologies, factions, filters, ask, amount, onChange, whole, children }: ResearchFiltersProps) {
  const { q, faction, isOwn, field, era, question } = filters;
  const countWith = (choice: (value: string) => Partial<Filters>) => (value: string) => amountWith(technologies, filters, choice(value));
  const all: Filter[] = [
    {
      name: "faction",
      title: "Faction",
      options: factions.map((one) => ({ value: one.key, name: one.name, whose: `of ${theFactions([one])}`, icon: <Emblem faction={one} /> })),
      count: countWith((key) => ({ faction: factions.find((one) => one.key === key) })),
    },
    ...(faction
      ? [
          {
            name: "own",
            title: "Unique",
            options: [{ value: "1", name: `Unique to the ${faction.name}` }],
            count: countWith(() => ({ isOwn: true })),
          },
        ]
      : []),
    {
      name: "era",
      title: "Era",
      options: Array.from({ length: erasToChoose }, (_, index) => ({ value: `${index + 1}`, name: `Era ${index + 1}` })),
      count: countWith((value) => ({ era: Number(value) })),
    },
    {
      name: "helps",
      title: "Yield",
      note: "Gains and savings",
      options: yieldsToChoose
        .filter((kind) => !faction?.noUseFor.includes(kind))
        .map((kind) => ({
          value: kind,
          name: nameOfYield(kind),
          words: `${nameOfYield(kind)} yield`,
          icon: <Icon {...textIcon(pictureOf(kind))!} />,
        })),
      count: countWith((kind) => ({ question: ask(kind as YieldKind) })),
    },
    {
      name: "field",
      title: "Field",
      options: [...new Set(technologies.map((technology) => technology.field))]
        .sort((a, b) => a.localeCompare(b, "en"))
        .map((name) => ({ value: name, name })),
      count: countWith((name) => ({ field: name })),
    },
    { name: "needs", title: "Requires", options: needs, count: countWith((value) => ({ needs: value as Need })) },
  ];
  const isAll = !q && !faction && !field && !era && !filters.needs && !question;
  return (
    <Filtered
      title={amount === undefined ? "Technologies" : titleOf(amount, isAll)}
      tabs={tabs}
      filters={all}
      others={[{ name: "q", words: q && `“${q}”` }]}
      search={
        <>
          <SearchBox
            label="Search technologies and unlocks"
            example="Name or unlock: Bridge"
            value={q}
            onChange={(typed) => onChange({ q: typed })}
          />
          <MyGameButton />
          {faction && <MyAmount />}
        </>
      }
      onChange={(changes) => onChange(changes.faction === null && isOwn ? { ...changes, own: null } : changes)}
      onReset={() => onChange({ ...noFilters, sort: null })}
      whole={whole}
    >
      {children}
    </Filtered>
  );
}

/** "All 164 technologies", "3 technologies". */
function titleOf(amount: number, isAll: boolean): string {
  const technologies = `${amount} ${amount === 1 ? "technology" : "technologies"}`;
  return isAll ? `All ${technologies}` : technologies;
}

/** How many technologies the reader has by now. Kept with My game, and used on this page only. */
function MyAmount() {
  const [{ technologies }, change] = useMyGame();
  return (
    <div role="group" aria-label="Next price">
      <h2>Next price</h2>
      <label className={styles.amount}>
        Already researched:
        <TypedInput
          type="number"
          min={1}
          value={technologies?.toString() ?? ""}
          onChange={(text) => change((before) => ({ ...before, technologies: readAmount(text) }))}
        />
      </label>
    </div>
  );
}
