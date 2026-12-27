import { use, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { load } from "@/game/load";
import type { Ref, Unit, UnitsAnswer } from "@/game/types";
import art from "@/parts/art/units.webp";
import smallArt from "@/parts/art/units-small.webp";
import { Banner } from "@/parts/Banner";
import { DataTable } from "@/parts/DataTable";
import { Inspector } from "@/parts/Inspector";
import { sorted } from "@/parts/sorted";
import { Tabs } from "@/parts/Tabs";
import { useKept } from "@/parts/useKept";
import { useNarrow } from "@/parts/useNarrow";
import { unitColumns, type RosterTab } from "./columns";
import { EvolutionPaths } from "./EvolutionPaths";
import { UnitComparison } from "./UnitComparison";
import { UnitFilters } from "./UnitFilters";
import { UnitInspector } from "./UnitInspector";
import { fromOldAddress, matchingUnits, noFilters, pathFactions } from "./unitList";
import styles from "./UnitsPage.module.css";

const mostCompared = 4;

export default function UnitsPage() {
  const [compact, setCompact] = useKept("units.compact", false);
  const density = { compact, setCompact };
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Military" title="Unit archive" art={art} smallArt={smallArt} low={compact} />
      <Answer of="units" waiting={<Units answer={{ units: [], classes: [], abilities: [] }} empty="Loading units" {...density} />}>
        <LoadedUnits {...density} />
      </Answer>
    </main>
  );
}

interface Density {
  compact: boolean;
  setCompact: (compact: boolean) => void;
}

function LoadedUnits(density: Density) {
  const answer = use(load<UnitsAnswer>("/units"));
  const { params, addressWith } = useAddress();
  const translated = fromOldAddress(params, answer.units);
  if (translated) return <Navigate to={addressWith(translated)} replace />;
  return <Units answer={answer} empty="No matches. Try fewer filters." {...density} />;
}

interface UnitsProps extends Density {
  answer: UnitsAnswer;
  /** Said in the table when it has no rows. */
  empty: string;
}

function Units({ answer: { units, classes, abilities }, empty, compact, setCompact }: UnitsProps) {
  const { params, addressWith, go, adjust, back, stepState } = useAddress();
  const narrow = useNarrow();
  const [panelWanted, setPanelWanted] = useState(true);
  const inspectorButton = useRef<HTMLButtonElement>(null);
  const [pickedKeys, setPickedKeys] = useKept<string[]>("units.compared", []);

  const tab = tabs.find((one) => one.id === params.get("view")) ?? tabs[0];
  const sorting = sortingFrom(params.get("sort"));
  const pathFaction = pathFactions(units).find((faction) => faction.key === params.get("of")) ?? pathFactions(units)[0];
  const abilitiesByKey = new Map(abilities.map((ability) => [ability.ref.key, ability]));
  const picked = pickedKeys.filter((key) => units.some((unit) => unit.ref.key === key));

  const onPick = (unit: Unit) => {
    const { key } = unit.ref;
    if (picked.includes(key)) return () => setPickedKeys(picked.filter((other) => other !== key));
    return picked.length < mostCompared ? () => setPickedKeys([...picked, key]) : undefined;
  };
  // The panel knows the way back to the unit it showed before.
  const onOpen = (unit: Unit) => go({ open: unit.ref.key }, { hasUnitBefore: shown !== undefined });

  const columns = tab.id === "paths" ? [] : unitColumns(tab.id, { units, abilities: abilitiesByKey, picked, onPick, onOpen });
  const rows = sorted(matchingUnits(units, params), columns, sorting);

  const openKey = params.get("open");
  const isFirstForm = (unit: Unit) => unit.faction?.key === pathFaction?.key && !unit.evolvesFrom;
  const firstShown = tab.id === "paths" ? units.find(isFirstForm) : rows[0];
  // In a wide window the panel shows the first unit until one is opened.
  const shown = openKey ? units.find((unit) => unit.ref.key === openKey) : !narrow && panelWanted ? firstShown : undefined;
  const isGone = openKey !== null && !shown && units.length > 0;

  const closePanel = () => {
    setPanelWanted(false);
    if (openKey) go({ open: null });
  };
  const togglePanel = () => {
    if (shown) return closePanel();
    setPanelWanted(true);
    if (narrow && firstShown) onOpen(firstShown);
  };
  const showSharing = (ref: Ref) =>
    go({
      ...noFilters,
      sort: null,
      with: ref.key,
      view: ref.kind === "ability" ? "abilities" : "recruitment",
      ...(narrow && { open: null }),
    });
  const sort = (column: string) => {
    const down = sorting?.column === column && !sorting.down;
    adjust({ sort: down ? `-${column}` : column });
  };

  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs
          label="Views of the units"
          tabs={tabs.map((one) => ({
            name: one.name,
            address: addressWith({ view: one.id === "combat" ? null : one.id }),
            current: one === tab,
            special: one.id === "paths",
          }))}
        />
        <div className={styles.actions}>
          <button ref={inspectorButton} aria-pressed={shown !== undefined} onClick={togglePanel}>
            Inspector
          </button>
          <label className="muted">
            <input type="checkbox" checked={compact} onChange={() => setCompact(!compact)} /> Compact
          </label>
          <button
            className="main-action"
            disabled={picked.length < 2}
            onClick={() => go({ compare: picked.join(",") })}
          >
            Compare ({picked.length})
          </button>
        </div>
      </div>
      {tab.id !== "paths" && <UnitFilters units={units} found={rows.length} />}
      <Chosen
        units={units.filter((unit) => picked.includes(unit.ref.key))}
        onRemove={(unit) => onPick(unit)?.()}
        onClear={() => setPickedKeys([])}
      />
      <div className={`${styles.workspace} ${shown || isGone ? styles.withPanel : ""}`}>
        {tab.id === "paths" ? (
          <EvolutionPaths
            units={units}
            faction={pathFaction}
            factionAddress={(faction) => addressWith({ of: faction.key, open: null })}
            openKey={shown?.ref.key}
            picked={picked}
            onPick={onPick}
            onOpen={onOpen}
          />
        ) : (
          <DataTable
            label="Unit archive"
            columns={columns}
            rows={rows}
            rowKey={(unit) => unit.ref.key}
            sorting={sorting}
            onSort={sort}
            openKey={shown?.ref.key}
            pickedKeys={picked}
            compact={compact}
            narrow={shown !== undefined && !narrow}
            empty={empty}
          />
        )}
        {(shown || isGone) && (
          <Inspector
            label="Unit inspector"
            shownKey={shown?.ref.key ?? ""}
            covering={narrow}
            openButton={inspectorButton}
            onBack={hasUnitBefore(stepState) ? back : undefined}
            onClose={closePanel}
          >
            {shown ? (
              <UnitInspector
                unit={shown}
                units={units}
                classes={classes}
                abilities={abilitiesByKey}
                outsideFilters={tab.id !== "paths" && !rows.includes(shown)}
                picked={picked.includes(shown.ref.key)}
                onPick={onPick(shown)}
                onOpen={onOpen}
                onShowSharing={showSharing}
                onShowPaths={
                  tab.id !== "paths" && pathFactions(units).some((faction) => faction.key === shown.faction?.key)
                    ? () => go({ view: "paths", of: shown.faction?.key, open: shown.ref.key })
                    : undefined
                }
              />
            ) : (
              <p>This unit is not in the current game data.</p>
            )}
          </Inspector>
        )}
      </div>
      <small>Select up to four units to compare. Open a name for details.</small>
      <UnitComparison units={units} />
    </div>
  );
}

const tabs: { id: RosterTab | "paths"; name: string }[] = [
  { id: "combat", name: "Combat" },
  { id: "recruitment", name: "Recruitment" },
  { id: "abilities", name: "Abilities" },
  { id: "paths", name: "Necrophage paths" },
];

/** `health` is upwards, `-health` is downwards. */
function sortingFrom(value: string | null) {
  if (!value) return undefined;
  return value.startsWith("-") ? { column: value.slice(1), down: true } : { column: value, down: false };
}

const hasUnitBefore = (state: unknown) => (state as { hasUnitBefore?: boolean } | null)?.hasUnitBefore === true;

interface ChosenProps {
  units: Unit[];
  onRemove: (unit: Unit) => void;
  onClear: () => void;
}

/** The units picked for a comparison. They stay when the filters change. */
function Chosen({ units, onRemove, onClear }: ChosenProps) {
  if (units.length === 0) return null;
  return (
    <div className={styles.chosen}>
      {units.map((unit) => (
        <button key={unit.ref.key} aria-label={`Remove ${unit.ref.name} from comparison`} onClick={() => onRemove(unit)}>
          {unit.ref.name} ×
        </button>
      ))}
      <button className="quiet" onClick={onClear}>
        Clear all
      </button>
    </div>
  );
}
