import { useMemo } from "react";
import { Navigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { readEra } from "@/game/eras";
import { useAnswer } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Ref } from "@/game/types";
import type { Unit, UnitsAnswer } from "@/game/unitTypes";
import art from "@/parts/art/units.webp";
import smallArt from "@/parts/art/units-small.webp";
import { Banner } from "@/parts/Banner";
import { Chips } from "@/parts/Chips";
import { DataTable } from "@/parts/DataTable";
import { Inspector } from "@/parts/Inspector";
import { PickedBar } from "@/parts/PickedBar";
import { sorted } from "@/parts/sorted";
import styles from "@/parts/TablePage.module.css";
import { Tabs } from "@/parts/Tabs";
import { useKept } from "@/parts/useKept";
import { phone, useMedia } from "@/parts/useMedia";
import { usePanel } from "@/parts/usePanel";
import { unitColumns, type RosterTab } from "./columns";
import { EvolutionPaths } from "./EvolutionPaths";
import { firstEraOf, withPaths } from "./paths";
import { UnitComparison } from "./UnitComparison";
import { UnitFilters } from "./UnitFilters";
import { UnitInspector } from "./UnitInspector";
import { findUnits, fromOldAddress, noFilters, pathFactions } from "./unitList";

const mostCompared = 4;

/* How this page reads what the browser has kept. */
const isTrue = (kept: unknown) => kept === true;
const readKeys = (kept: unknown) =>
  Array.isArray(kept) ? kept.filter((key) => typeof key === "string").slice(0, mostCompared) : [];

export default function UnitsPage() {
  const [compact, changeCompact] = useKept("units.compact", isTrue);
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Military" title="Unit archive" art={art} smallArt={smallArt} low={compact} />
      <Answer of="units">
        <Units compact={compact} setCompact={(next) => changeCompact(() => next)} />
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
  const { params, addressWith, go, adjust } = useAddress();
  const onPhone = useMedia(phone);
  const [{ era: myEra }] = useMyGame();
  const [pickedKeys, changePicked] = useKept("units.compared", readKeys);

  const tab = tabs.find((one) => one.id === params.get("view")) ?? tabs[0];
  const sorting = sortingFrom(params.get("sort"));
  const pathFaction = pathFactions(units).find((faction) => faction.key === params.get("of")) ?? pathFactions(units)[0];
  const abilitiesByKey = new Map(abilities.map((ability) => [ability.ref.key, ability]));
  const isKnown = (key: string) => units.some((unit) => unit.ref.key === key);
  const picked = pickedKeys.filter(isKnown);

  const onPick = (unit: Unit) => {
    const { key } = unit.ref;
    const others = (keys: string[]) => keys.filter((other) => other !== key && isKnown(other));
    if (picked.includes(key)) return () => changePicked(others);
    return picked.length < mostCompared ? () => changePicked((keys) => [...others(keys), key].slice(-mostCompared)) : undefined;
  };
  const onOpen = (unit: Ref) => panel.open(unit.key);

  const era = readEra(params.get("era"));
  const columns = tab.id === "paths" ? [] : unitColumns(tab.id, { abilities: abilitiesByKey, era, picked, onPick, onOpen });
  const result = findUnits(units, params, { classes, abilities: abilitiesByKey });
  const rows = sorted(result.found, columns, sorting);
  // It would say the same in every row.
  const leftOut = params.has("faction") && rows.every((unit) => unit.faction?.key === params.get("faction")) ? "faction" : "";

  const isFirstForm = (unit: Unit) => unit.faction?.key === pathFaction?.key && !unit.evolvesFrom;
  const firstShown = tab.id === "paths" ? units.find(isFirstForm) : rows[0];
  const panel = usePanel(answer && units, firstShown);
  const { shown } = panel;

  const compare = () => {
    const at = era ?? myEra ?? firstEraOf(...units.filter((unit) => picked.includes(unit.ref.key)));
    go({ compare: picked.join(","), at: `${at}` });
  };
  const showSharing = (ref: Ref) =>
    go({
      ...noFilters,
      sort: null,
      with: ref.key,
      view: ref.kind === "ability" ? "abilities" : "recruitment",
      ...(panel.covering && { open: null }),
    });
  const sort = (column: string) => {
    const down = sorting?.column === column && !sorting.down;
    adjust({ sort: down ? `-${column}` : column });
  };

  const noSuchEra = params.has("era") && !era ? { era: null } : undefined;
  const translated = noSuchEra ?? (answer && fromOldAddress(params, units));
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
            {!panel.covering && (
              <button ref={panel.openButton} aria-pressed={panel.isOpen} onClick={panel.toggle}>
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
      {tab.id !== "paths" && <UnitFilters units={units} result={answer && result} />}
      {!onPhone && (
        <Chosen
          units={units.filter((unit) => picked.includes(unit.ref.key))}
          onRemove={(unit) => onPick(unit)?.()}
          onClear={() => changePicked(() => [])}
        />
      )}
      <div className={`${styles.workspace} ${panel.isOpen ? styles.withPanel : ""}`}>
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
            columns={columns.filter((column) => column.id !== leftOut)}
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
        {panel.isOpen && (
          <Inspector
            label="Unit inspector"
            shownKey={shown?.ref.key ?? ""}
            covering={panel.covering}
            openButton={panel.openButton}
            onBack={panel.onBack}
            onClose={panel.onClose}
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
            {panel.isGone && <p>This unit is not in the current game data.</p>}
          </Inspector>
        )}
      </div>
      {!onPhone && <small>Select up to four units to compare. Open a name for details.</small>}
      {onPhone && (
        <PickedBar
          count={picked.length}
          isFull={picked.length === mostCompared}
          onCompare={compare}
          onClear={() => changePicked(() => [])}
        />
      )}
      <UnitComparison
        units={units}
        classes={classes}
        abilities={abilitiesByKey}
        criticalDamagePercent={criticalDamagePercent}
      />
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

interface ChosenProps {
  units: Unit[];
  onRemove: (unit: Unit) => void;
  onClear: () => void;
}

/** The units picked for a comparison. They stay when the filters change. */
function Chosen({ units, onRemove, onClear }: ChosenProps) {
  if (units.length === 0) return null;
  return (
    <Chips
      chips={units.map((unit) => ({
        key: unit.ref.key,
        name: unit.ref.name,
        label: `Remove ${unit.ref.name} from comparison`,
        onRemove: () => onRemove(unit),
      }))}
    >
      <button className="quiet" onClick={onClear}>
        Clear all
      </button>
    </Chips>
  );
}
