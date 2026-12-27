import { useState } from "react";
import { useAddress } from "@/app/useAddress";
import { erasToChoose, readEra } from "@/game/eras";
import { asFilters, useMyGame } from "@/game/myGame";
import type { Unit } from "@/game/types";
import { Choice, SearchBox, Toolbar, TypedInput, type Option } from "@/parts/Toolbar";
import { eraOf } from "./paths";
import { allMajor, allMinor, limits, noFaction, noFilters, relatedTo } from "./unitList";
import styles from "./UnitsPage.module.css";
import { stepInWords } from "./words";

interface UnitFiltersProps {
  units: Unit[];
  /** What passes the filters. Undefined while the units are on the way. */
  found?: Unit[];
}

/** The filters that are not needed every time, folded behind one button. */
const more = ["tier", ...limits.map((limit) => limit.id)];

/** Every filter stands in the address and nowhere else. */
export function UnitFilters({ units, found }: UnitFiltersProps) {
  const { params, adjust } = useAddress();
  const value = (name: string) => params.get(name) ?? "";
  const active = more.filter(value).length;
  const [moreOpen, setMoreOpen] = useState(active > 0);
  const [game] = useMyGame();
  const mine = Object.entries(asFilters(game)).filter(([, wanted]) => wanted);
  const sharedKey = params.get("with");
  const shared = sharedKey && units.flatMap(relatedTo).find((ref) => ref.key === sharedKey);

  return (
    <>
      <Toolbar>
        <SearchBox
          label="Search units and abilities"
          placeholder="Search units, abilities, technologies…"
          value={value("q")}
          onChange={(q) => adjust({ q })}
        />
        <Choice
          label="Faction"
          all="All factions"
          options={factionOptions(units)}
          value={value("faction")}
          onChange={(faction) => adjust({ faction })}
        />
        <Choice
          label="Era"
          all="All Eras"
          options={eraOptions}
          value={String(readEra(params.get("era")) ?? "")}
          onChange={(era) => adjust({ era })}
        />
        <Choice
          label="Class"
          all="All classes"
          options={optionsOf(units.map((unit) => ({ value: unit.unitClass.key, name: unit.unitClass.name })))}
          value={value("class")}
          onChange={(unitClass) => adjust({ class: unitClass })}
        />
        <button aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)}>
          More {active > 0 ? `(${active})` : moreOpen ? "−" : "+"}
        </button>
        <button className="quiet" onClick={() => adjust({ ...noFilters, sort: null })}>
          Reset
        </button>
        {mine.some(([name, wanted]) => value(name) !== wanted) && (
          <button onClick={() => adjust(Object.fromEntries(mine))}>My game</button>
        )}
        <small className={styles.count} aria-live="polite">
          {found && countInWords(found, units.length, readEra(params.get("era")) !== undefined)}
        </small>
      </Toolbar>
      {moreOpen && (
        <div className={styles.more}>
          <Choice
            label="Step"
            all="All steps"
            options={optionsOf(units.map((unit) => ({ value: String(unit.tier), name: stepInWords(unit.tier) })))}
            value={value("tier")}
            onChange={(tier) => adjust({ tier })}
          />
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
          <button onClick={() => adjust(Object.fromEntries(more.map((name) => [name, null])))}>Clear these</button>
        </div>
      )}
      {shared && (
        <div className={styles.chosen}>
          <button aria-label={`Show units without ${shared.name} too`} onClick={() => adjust({ with: null })}>
            {shared.name} ×
          </button>
        </div>
      )}
    </>
  );
}

const eraOptions = Array.from({ length: erasToChoose }, (_, index) => ({ value: `${index + 1}`, name: `By Era ${index + 1}` }));

function countInWords(found: Unit[], all: number, byEra: boolean): string {
  const withoutEra = byEra ? found.filter((unit) => eraOf(unit) === undefined).length : 0;
  return `${found.length} of ${all} units${withoutEra > 0 ? `, ${withoutEra} with no fixed Era` : ""}`;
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
