import { useMemo, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { readEra } from "@/game/eras";
import { useAnswer } from "@/game/load";
import type { Ref, Unit, UnitsAnswer } from "@/game/types";
import art from "@/parts/art/units.webp";
import smallArt from "@/parts/art/units-small.webp";
import { Banner } from "@/parts/Banner";
import { DataTable } from "@/parts/DataTable";
import { Inspector } from "@/parts/Inspector";
import { sorted } from "@/parts/sorted";
import { Tabs } from "@/parts/Tabs";
import { useKept } from "@/parts/useKept";
import { phone, useMedia } from "@/parts/useMedia";
import { unitColumns, type RosterTab } from "./columns";
import { EvolutionPaths } from "./EvolutionPaths";
import { withPaths } from "./paths";
import { UnitComparison } from "./UnitComparison";
import { UnitFilters } from "./UnitFilters";
import { UnitInspector } from "./UnitInspector";
import { fromOldAddress, matchingUnits, noFilters, pathFactions } from "./unitList";
import styles from "./UnitsPage.module.css";

const mostCompared = 4;

export default function UnitsPage() {
  const [compact, setCompact] = useKept("units.compact", false);
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Military" title="Unit archive" art={art} smallArt={smallArt} low={compact} />
      <Answer of="units">
        <Units compact={compact} setCompact={setCompact} />
      </Answer>
    </main>
  );
}

const nothingYet: UnitsAnswer = { units: [], classes: [], abilities: [], criticalDamagePercent: null };

interface UnitsProps {
  compact: boolean;
  setCompact: (compact: boolean) => void;
}

function Units({ compact, setCompact }: UnitsProps) {
  const answer = useAnswer<UnitsAnswer>("/units");
  const { classes, abilities, criticalDamagePercent, ...known } = answer ?? nothingYet;
  const units = useMemo(() => withPaths(known.units), [known.units]);
  const { params, addressWith, go, adjust, back, stepState } = useAddress();
  // Too narrow for the panel beside the table. The same width as in UnitsPage.module.css.
  const narrow = useMedia("(max-width: 1220px)");
  const onPhone = useMedia(phone);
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
  const onOpen = (unit: Ref) => go({ open: unit.key }, { hasUnitBefore: shown !== undefined });

  const oneFaction = units.some((unit) => unit.faction?.key === params.get("faction"));
  const era = readEra(params.get("era"));
  const columns = tab.id === "paths" ? [] : unitColumns(tab.id, { abilities: abilitiesByKey, era, picked, onPick, onOpen });
  const rows = sorted(matchingUnits(units, params), columns, sorting);

  const openKey = params.get("open");
  const isFirstForm = (unit: Unit) => unit.faction?.key === pathFaction?.key && !unit.evolvesFrom;
  const firstShown = tab.id === "paths" ? units.find(isFirstForm) : rows[0];
  // In a wide window the panel shows the first unit until one is opened.
  const shown = openKey ? units.find((unit) => unit.ref.key === openKey) : !narrow && panelWanted ? firstShown : undefined;
  const isGone = openKey !== null && !shown && answer !== undefined;
  // Its place is kept while the units are on the way, or the table would jump when they come.
  const isComing = !answer && !narrow && panelWanted;
  const panelOpen = shown !== undefined || isGone || isComing;

  const closePanel = () => {
    setPanelWanted(false);
    if (openKey) go({ open: null });
  };
  const compare = () => go({ compare: picked.join(",") });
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

  const translated = answer && fromOldAddress(params, units);
  if (translated) return <Navigate to={addressWith(translated)} replace />;

  return (
    <div className={styles.content}>
      <div className={styles.head}>
        <Tabs
          label="Views of the units"
          tabs={tabs.map((one) => ({
            name: onPhone ? one.short : one.name,
            address: addressWith({ view: one.id === "combat" ? null : one.id }),
            current: one === tab,
          }))}
        />
        {!onPhone && (
          <div className={styles.actions}>
            {!narrow && (
              <button
                ref={inspectorButton}
                aria-pressed={panelOpen}
                onClick={() => (panelOpen ? closePanel() : setPanelWanted(true))}
              >
                Inspector
              </button>
            )}
            <label className="muted">
              <input type="checkbox" checked={compact} onChange={() => setCompact(!compact)} /> Compact
            </label>
            <button className="main-action" disabled={picked.length < 2} onClick={compare}>
              Compare ({picked.length})
            </button>
          </div>
        )}
      </div>
      {tab.id !== "paths" && <UnitFilters units={units} found={answer && rows} />}
      {!onPhone && (
        <Chosen
          units={units.filter((unit) => picked.includes(unit.ref.key))}
          onRemove={(unit) => onPick(unit)?.()}
          onClear={() => setPickedKeys([])}
        />
      )}
      <div className={`${styles.workspace} ${panelOpen ? styles.withPanel : ""}`}>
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
            // It would say the same in every row.
            columns={columns.filter((column) => !(oneFaction && column.id === "faction"))}
            rows={rows}
            rowKey={(unit) => unit.ref.key}
            sorting={sorting}
            onSort={sort}
            openKey={shown?.ref.key}
            pickedKeys={picked}
            compact={compact}
            empty={answer ? "No matches. Try fewer filters." : "Loading units"}
          />
        )}
        {panelOpen && (
          <Inspector
            label="Unit inspector"
            shownKey={shown?.ref.key ?? ""}
            covering={narrow}
            openButton={inspectorButton}
            onBack={hasUnitBefore(stepState) ? back : undefined}
            onClose={closePanel}
          >
            {shown && (
              <UnitInspector
                unit={shown}
                units={units}
                classes={classes}
                abilities={abilitiesByKey}
                criticalDamagePercent={criticalDamagePercent}
                era={era}
                gettingFirst={tab.id === "recruitment" || tab.id === "paths"}
                outsideFilters={tab.id !== "paths" && !rows.includes(shown)}
                picked={picked.includes(shown.ref.key)}
                onPick={onPick(shown)}
                onOpen={onOpen}
                onShowSharing={showSharing}
                onShowTree={
                  tab.id !== "paths" && pathFactions(units).some((faction) => faction.key === shown.faction?.key)
                    ? () => go({ view: "paths", of: shown.faction?.key, open: shown.ref.key })
                    : undefined
                }
              />
            )}
            {isGone && <p>This unit is not in the current game data.</p>}
          </Inspector>
        )}
      </div>
      {!onPhone && <small>Select up to four units to compare. Open a name for details.</small>}
      {onPhone && picked.length > 0 && (
        <section className={styles.ticked} aria-label="Comparison">
          <span aria-live="polite">{picked.length} ticked:</span>
          <button className="main-action" disabled={picked.length < 2} onClick={compare}>
            Compare
          </button>
          <button onClick={() => setPickedKeys([])}>Clear</button>
        </section>
      )}
      <UnitComparison units={units} criticalDamagePercent={criticalDamagePercent} />
    </div>
  );
}

const tabs: { id: RosterTab | "paths"; name: string; short: string }[] = [
  { id: "combat", name: "Combat", short: "Combat" },
  { id: "recruitment", name: "Recruitment", short: "Recruitment" },
  { id: "abilities", name: "Abilities", short: "Abilities" },
  { id: "paths", name: "Specialization Tree", short: "Tree" },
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
