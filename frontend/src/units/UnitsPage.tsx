import { useMemo, type CSSProperties } from "react";
import { Navigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Amounts } from "@/game/AboutAmounts";
import { Answer } from "@/game/Answer";
import { readEra } from "@/game/eras";
import { factionColor } from "@/game/factionColor";
import { useAnswer } from "@/game/load";
import { NothingFound } from "@/game/NothingFound";
import { useMyGame } from "@/game/myGame";
import { Opened } from "@/game/Opened";
import { TakeAlong } from "@/game/TakeAlong";
import type { Ref } from "@/game/types";
import { areWholeLines, eraOf, firstEraOf, inLines, stepInLine, strokesUnder, withPaths, type PathUnit } from "@/game/units/paths";
import type { UnitsAnswer } from "@/game/unitTypes";
import { unknown } from "@/game/unitWords";
import { WithoutRow } from "@/game/WithoutRow";
import { allOf } from "@/game/words";
import { DataTable } from "@/parts/DataTable";
import { Explained, Notes } from "@/parts/HowItWorks";
import { sorted, sortingFrom } from "@/parts/sorted";
import { thenToCount } from "@/parts/thenToCount";
import { useKept } from "@/parts/useKept";
import { useOpened } from "@/parts/useOpened";
import { rowClass, unitColumns } from "./columns";
import { HowAFightWorks } from "./HowAFightWorks";
import { LevelChoice } from "./LevelChoice";
import { mostCompared, Picked, PickedAloud, ToCompare } from "./Picking";
import picking from "./Picking.module.css";
import { Strokes } from "./Strokes";
import { takenRows } from "./taken";
import { UnitComparison } from "./UnitComparison";
import { UnitDetails } from "./UnitDetails";
import look from "./UnitDetails.module.css";
import { UnitFilters } from "./UnitFilters";
import { findUnits, fromOldAddress, noComparison, noFilters } from "./unitList";
import { gainedAt, gainedInWords } from "./veterancy";

/* How this page reads what the browser has kept. */
const readKeys = (kept: unknown) =>
  Array.isArray(kept) ? kept.filter((key) => typeof key === "string").slice(0, mostCompared) : [];

export default function UnitsPage() {
  return (
    <main className="page">
      <Answer of="units" title="Units">
        <Units />
      </Answer>
    </main>
  );
}

const nothingYet: Omit<UnitsAnswer, "fight"> = { units: [], classes: [], abilities: [], criticalDamagePercent: null, veterancy: null };

function Units() {
  const answer = useAnswer<UnitsAnswer>("/units");
  const { classes, criticalDamagePercent, veterancy, ...data } = answer ?? nothingYet;
  const units = useMemo(() => inLines(withPaths(data.units)), [data.units]);
  const { params, addressWith, go, adjust, filterBy } = useAddress();
  const [{ era: myEra }] = useMyGame();
  const [pickedKeys, changePicked] = useKept("units.compared", readKeys);

  const levels = (veterancy ?? []).map((one) => one.level);
  const level = levels.find((one) => `${one}` === params.get("veterancy")) ?? 0;
  const gained = gainedAt(level, veterancy ?? []);
  const onLevel = (chosen: number) => adjust({ veterancy: chosen > 0 ? `${chosen}` : null });

  const abilities = new Map(data.abilities.map((ability) => [ability.ref.key, ability]));
  const known = { classes, abilities, classBonuses: answer?.fight.classBonuses ?? [], gained };
  const result = findUnits(units, params, known);
  const q = params.get("q") ?? "";
  const isHidden = result.found.length === 0 && findUnits(units, new URLSearchParams({ q }), known).found.length > 0;

  const era = readEra(params.get("era"));
  const needs = {
    abilities,
    gained,
    era,
    saysFaction: new Set(result.found.map(({ faction }) => faction?.key)).size > 1,
    onOpen: (unit: Ref) => opened.open(unit.key),
  };
  const asked = sortingFrom(params.get("sort"));
  // An old address can ask for a column that is gone.
  const sorting = unitColumns(needs).some(({ id, sortValue }) => id === asked?.column && sortValue) ? asked : undefined;
  const rows = sorted(result.found, unitColumns(needs), sorting);
  const lines = !sorting && areWholeLines(rows) ? rows : undefined;
  const columns = unitColumns({ ...needs, lines, onByLine: sorting && (() => adjust({ sort: null })) });

  const opened = useOpened(answer && units);
  const { shown, gone } = opened;

  const picked = pickedKeys.flatMap((key) => units.find((unit) => unit.ref.key === key) ?? []);
  const pick = (chosen: PathUnit[]) => changePicked(() => chosen.map(({ ref }) => ref.key));
  const compare = (compared: PathUnit[]) =>
    go({ compare: compared.map(({ ref }) => ref.key).join(","), at: `${era ?? myEra ?? firstEraOf(...compared)}` });

  const showSharing = ({ key }: Ref) => go({ ...noFilters, sort: null, with: key });
  const showWhoIsGoodAgainst = (foe: string) => thenToCount(() => go({ ...noFilters, ...noComparison, against: foe, explain: null }));

  const noSuchEra = params.has("era") && !era ? { era: null } : undefined;
  const translated = noSuchEra ?? (answer && fromOldAddress(params, units));
  if (translated) return <Navigate to={addressWith(translated)} replace />;

  const details = (
    <Opened
      kind="Unit"
      opened={opened}
      inPlaces={3}
      className={`${look.details} ${lines ? "" : look.flat}`}
      style={{ "--steps": shown && lines ? stepInLine(shown) : 0, "--tone": factionColor(shown?.faction) } as CSSProperties}
    >
      {shown && lines && <Strokes strokes={strokesUnder(shown, lines)} />}
      {shown && answer && (
        <UnitDetails
          unit={shown}
          units={units}
          raw={data.units.find(({ ref }) => ref.key === shown.ref.key)!}
          {...known}
          fight={answer.fight}
          era={era}
          outsideFilters={!rows.includes(shown)}
          comparing={<ToCompare unit={shown} picked={picked} onPick={pick} onClose={opened.close} />}
          onOpen={needs.onOpen}
          onShowSharing={showSharing}
        />
      )}
      {gone && <WithoutRow key={gone} thing={gone} />}
    </Opened>
  );
  const withoutEra = era ? rows.filter((unit) => eraOf(unit) === undefined).length : 0;
  return (
    <>
      <UnitFilters
        units={units}
        known={known}
        result={answer && result}
        whole={
          <>
            <LevelChoice levels={levels} chosen={level} onChoose={onLevel} />
            <TakeAlong name="units" table="Units" rows={() => takenRows(rows, level, gained, abilities)} />
          </>
        }
      >
        <div className={picking.list}>
          <PickedAloud units={picked} />
          {picked.length > 0 && <Picked units={picked} all={units} onPick={pick} onCompare={() => compare(picked)} />}
          <DataTable
            label="Units"
            columns={columns}
            rows={rows}
            rowKey={(unit) => unit.ref.key}
            hasKeys
            rowClass={rowClass(lines)}
            sorting={sorting}
            onSort={(sort) => adjust({ sort })}
            openKey={shown?.ref.key}
            opened={details}
            pickedKeys={picked.map(({ ref }) => ref.key)}
            empty={
              answer ? (
                <NothingFound one="unit" question={q} onWithoutFilters={isHidden ? () => filterBy({ ...noFilters, q }) : undefined} />
              ) : (
                "Loading units"
              )
            }
          />
        </div>
        {rows.length > 0 && (
          <Notes>
            {lines && <p>A grey number is the same as one step before.</p>}
            {rows.some(({ combat, upkeep }) => !combat || upkeep === null) && <p>{unknown} is not known: the game's files do not say it.</p>}
            {level > 0 && <p>{gainedInWords(level, gained)}</p>}
            {veterancy && level > 0 && <p>{experienceInWords(veterancy.slice(0, level))}</p>}
            {withoutEra > 0 && <p>{withoutEra} of these have no fixed Era.</p>}
          </Notes>
        )}
        {answer && (
          <Explained id="fight" title="How a fight works">
            <HowAFightWorks fight={answer.fight} criticalDamagePercent={criticalDamagePercent} units={units} onAgainst={showWhoIsGoodAgainst} />
            <Amounts things={answer.abilities} />
          </Explained>
        )}
      </UnitFilters>
      {answer && (
        <UnitComparison
          units={units}
          classes={classes}
          abilities={abilities}
          criticalDamagePercent={criticalDamagePercent}
          veterancy={veterancy ?? []}
          level={level}
          fight={answer.fight}
          onAgainst={showWhoIsGoodAgainst}
        />
      )}
    </>
  );
}

/** "It takes 300 Experience for level 1 and 800 more for level 2." */
function experienceInWords(levels: NonNullable<UnitsAnswer["veterancy"]>): string | undefined {
  if (levels.some(({ experience }) => experience === null)) return undefined;
  const steps = levels.map(({ level, experience }, index) => `${experience!.toLocaleString("en")} ${index > 0 ? "more" : "Experience"} for level ${level}`);
  return `It takes ${allOf(steps)}.`;
}
