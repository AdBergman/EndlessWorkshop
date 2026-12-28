import { useState } from "react";
import { useAddress } from "@/app/useAddress";
import { erasToChoose, readEra } from "@/game/eras";
import { asFilters, useMyGame } from "@/game/myGame";
import type { Unit } from "@/game/types";
import { Choice, SearchBox, Toolbar, TypedInput, type Option } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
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
  const [game] = useMyGame();
  const onPhone = useMedia(phone);
  const value = (name: string) => params.get(name) ?? "";
  const active = more.filter(value).length;
  // A phone starts with all of them folded: its chips say what is on.
  const [isOpen, setOpen] = useState(active > 0 && !onPhone);

  const options = {
    faction: factionOptions(units),
    era: eraOptions,
    class: optionsOf(units.map((unit) => ({ value: unit.unitClass.key, name: unit.unitClass.name }))),
    tier: optionsOf(units.map((unit) => ({ value: String(unit.tier), name: stepInWords(unit.tier) }))),
  };
  const choice = (name: keyof typeof options, label: string, all: string) => (
    <Choice label={label} all={all} options={options[name]} value={value(name)} onChange={(chosen) => adjust({ [name]: chosen })} />
  );

  const search = (
    <SearchBox
      label="Search units and abilities"
      placeholder="Search units, abilities, technologies…"
      value={value("q")}
      onChange={(q) => adjust({ q })}
    />
  );
  const choices = (
    <>
      {choice("faction", "Faction", "All factions")}
      {choice("era", "Era", "All Eras")}
      {choice("class", "Class", "All classes")}
    </>
  );
  const numbers = (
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
  );
  const reset = (
    <button className="quiet" onClick={() => adjust({ ...noFilters, sort: null })}>
      Reset
    </button>
  );
  const mine = Object.entries(asFilters(game)).filter(([, wanted]) => wanted);
  const myGame = mine.some(([name, wanted]) => value(name) !== wanted) && (
    <button onClick={() => adjust(Object.fromEntries(mine))}>My game</button>
  );
  const count = (
    <small className={styles.count} aria-live="polite">
      {found && countInWords(found, units.length, readEra(params.get("era")) !== undefined)}
    </small>
  );

  // What two units share is no choice of its own, so its chip stands there on every screen.
  const shared = { name: "with", words: units.flatMap(relatedTo).find((ref) => ref.key === value("with"))?.name };
  const chosen = (["faction", "era", "class", "tier"] as const).map((name) => ({
    name,
    words: options[name].find((option) => option.value === value(name))?.name,
  }));
  const numbered = limits.map(({ id, title }) => ({ name: id, words: value(id) && `${title} ${value(id)}` }));
  const chips = (onPhone ? [...chosen, ...numbered, shared] : [shared]).filter((chip) => chip.words);
  const removable = chips.map(({ name, words }) => (
    <button key={name} aria-label={`Remove the filter ${words}`} onClick={() => adjust({ [name]: null })}>
      {words} ×
    </button>
  ));

  if (onPhone) {
    return (
      <>
        <Toolbar>
          {search}
          <button aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
            Filters{chips.length > 0 && ` (${chips.length})`}
          </button>
        </Toolbar>
        {isOpen && (
          <div className={styles.more}>
            {choices}
            {numbers}
            {reset}
          </div>
        )}
        <div className={styles.chosen}>
          {removable}
          {myGame}
          {count}
        </div>
      </>
    );
  }
  return (
    <>
      <Toolbar>
        {search}
        {choices}
        <button aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
          More {active > 0 ? `(${active})` : isOpen ? "−" : "+"}
        </button>
        {reset}
        {myGame}
        {count}
      </Toolbar>
      {isOpen && (
        <div className={styles.more}>
          {numbers}
          <button onClick={() => adjust(Object.fromEntries(more.map((name) => [name, null])))}>Clear these</button>
        </div>
      )}
      {removable.length > 0 && <div className={styles.chosen}>{removable}</div>}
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
