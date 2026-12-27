import { useState } from "react";
import { useAddress } from "@/app/useAddress";
import type { Unit } from "@/game/types";
import { Choice, SearchBox, Toolbar, TypedInput, type Option } from "@/parts/Toolbar";
import { limits, noFaction, noFilters, relatedTo } from "./unitList";
import styles from "./UnitsPage.module.css";

interface UnitFiltersProps {
  units: Unit[];
  /** Undefined while the units are on the way. */
  found?: number;
}

/** Every filter stands in the address and nowhere else. */
export function UnitFilters({ units, found }: UnitFiltersProps) {
  const { params, adjust } = useAddress();
  const value = (name: string) => params.get(name) ?? "";
  const active = limits.filter((limit) => value(limit.id)).length;
  const [limitsOpen, setLimitsOpen] = useState(active > 0);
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
          label="Class"
          all="All classes"
          options={optionsOf(units.map((unit) => ({ value: unit.unitClass.key, name: unit.unitClass.name })))}
          value={value("class")}
          onChange={(unitClass) => adjust({ class: unitClass })}
        />
        <Choice
          label="Tier"
          all="All tiers"
          options={optionsOf(units.map((unit) => ({ value: String(unit.tier), name: `Tier ${unit.tier}` })))}
          value={value("tier")}
          onChange={(tier) => adjust({ tier })}
        />
        <button aria-expanded={limitsOpen} onClick={() => setLimitsOpen(!limitsOpen)}>
          Stats {active > 0 ? `(${active})` : limitsOpen ? "−" : "+"}
        </button>
        <button className="quiet" onClick={() => adjust({ ...noFilters, sort: null })}>
          Reset
        </button>
        <small className={styles.count} aria-live="polite">
          {found !== undefined && `${found} / ${units.length} units`}
        </small>
      </Toolbar>
      {limitsOpen && (
        <div className={styles.limits}>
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
          <button onClick={() => adjust(Object.fromEntries(limits.map((limit) => [limit.id, null])))}>
            Clear stats
          </button>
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
  const none = units.some((unit) => !unit.faction) ? [{ value: noFaction, name: "No faction" }] : [];
  return [...major, ...minor, ...none];
}

const groupOf = (kind: string) => (kind === "majorFaction" ? "Major factions" : "Minor factions");
