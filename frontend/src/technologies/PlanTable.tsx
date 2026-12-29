import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { closePopup } from "@/app/usePopup";
import { isFor } from "@/game/isFor";
import { useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import { beginsLater, erasOf, isFirstToWait, nextEra, opensEras, placeInTime, type Step, type WorkedOut } from "@/game/plan/plan";
import { technologies, warningInWords } from "@/game/plan/planWords";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { TechnologyDetailsProps } from "@/game/technologies/TechnologyDetails";
import { TechnologyName } from "@/game/technologies/TechnologyName";
import type { MajorFaction } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { DataTable, type Column, type RowGroup } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { phone, useMedia } from "@/parts/useMedia";
import { AddHere } from "./AddHere";
import { givesColumn, unlocksColumn } from "./columns";
import { EmptyPlan } from "./EmptyPlan";
import { EraExtras } from "./EraHeading";
import { placeInPlan } from "./eraPlace";
import { InScience } from "./InScience";
import { Needs } from "./Needs";
import { NumberField } from "./NumberField";
import { PlanBeginning } from "./PlanBeginning";
import { PlanEraHeading } from "./PlanEraHeading";
import styles from "./PlanTable.module.css";
import { Starting } from "./Starting";

const nothingPlanned = "nothing-planned";

interface PlanTableProps {
  name: string;
  plan: WorkedOut;
  factions: MajorFaction[];
  /** Undefined for a plan that is only to be read. */
  open?: OpenPlan;
  openKey?: string;
  /** The details of the open row, without what it has said. */
  opened: (said: TechnologyDetailsProps["said"]) => ReactNode;
  onOpen: (technology: Named) => void;
  /** On a phone, which has no room to read and to change at the same time. */
  isChanging?: boolean;
}

/** Does something, and moves the keyboard to the first of these that is there then and can be used. */
function act(action: () => void, ...ids: string[]) {
  flushSync(action);
  const all = ids.map((id) => document.getElementById(id));
  all.find((element) => element && !(element as HTMLButtonElement).disabled)?.focus();
}

/** The order of research. Whoever moves something with the keyboard stays at the same button of the same technology. */
export function PlanTable({ name, plan, factions, open, openKey, opened, onOpen, isChanging }: PlanTableProps) {
  const onPhone = useMedia(phone);
  const [addBefore, setAddBefore] = useState<Named>();
  const { steps, starting } = plan;
  const canChange = open && (!onPhone || isChanging);
  // The table stands without them. They have the pictures of the units.
  const units = useExtra<UnitsAnswer>("/units");
  const [game] = useMyGame();
  /** The first that a reader who plays this faction does not have, if the plan was followed. */
  const isNext = ({ place }: Step) =>
    game.faction?.key === plan.faction.key && game.technologies !== undefined && place === game.technologies - plan.known + 1;

  const idOf = (part: string, step: Step | undefined) => `${part}-${step?.planned.key}`;
  /** In front of the one at that index now, or after it when it comes from above. */
  const moveTo = (step: Step, index: number, ...focus: string[]) => {
    const isDown = index > steps.indexOf(step);
    act(() => open?.put(step.planned, steps[isDown ? index + 1 : index]?.planned.key), ...focus);
  };
  const remove = (step: Step) => {
    const index = steps.indexOf(step);
    act(() => open?.remove(step.planned), idOf("remove", steps[index + 1]), idOf("remove", steps[index - 1]), nothingPlanned);
  };

  /** What stands in the way of a step. What it needs and has before it stands in the opened row only. */
  const inTheWay = (step: Step) => (
    <>
      <Warnings
        step={step}
        plan={plan}
        open={open}
        onMoveTo={(place) => moveTo(step, steps.findIndex((other) => other.place === place), `name-${step.planned.key}`)}
        onAddBefore={() => {
          closePopup();
          setAddBefore(step.planned);
        }}
      />
      {step.perhapsKnown.map((other) => (
        <div key={other.key} className="muted">
          Requires{" "}
          <button className="link" onClick={() => onOpen(other)}>
            {other.name}
          </button>
          , if not already researched
        </div>
      ))}
      {step.technology && (!onPhone || !canChange) && (
        <Needs
          technology={step.technology}
          without={[...step.technology.requires.map(({ key }) => key), ...step.warnings.flatMap((warning) => ("other" in warning ? warning.other.key : []))]}
          onOpen={onOpen}
        />
      )}
    </>
  );
  const place: Column<Step> = {
    id: "name",
    title: "Technology",
    className: styles.name,
    wraps: 292,
    cell: (step) => {
      const { planned, technology, place, price } = step;
      return (
        <div className={`${styles.first} ${canChange ? styles.changing : ""}`}>
          {canChange && steps.indexOf(step) > 0 && (
            <button
              className={styles.addHere}
              aria-label={`Add a technology before ${planned.name}`}
              title="Add here"
              onClick={() => {
                closePopup();
                setAddBefore(planned);
              }}
            >
              +
            </button>
          )}
          {canChange && place ? (
            <NumberField
              id={idOf("place", step)}
              label={`Place of ${planned.name}`}
              value={place}
              lowest={1}
              highest={plan.total.technologies}
              onChange={(to) => moveTo(step, steps.findIndex((other) => other.place === to), idOf("place", step))}
            />
          ) : (
            <span className={styles.place}>{place ?? "–"}</span>
          )}
          <div>
            {technology ? <TechnologyName technology={technology} dot onOpen={onOpen} /> : <span className="muted">{planned.name}</span>}
            {isNext(step) && <small>Next, with {game.technologies} already researched</small>}
            {onPhone && canChange && <small>{price === undefined ? priceUnknown(step) : `${amount(price)} Science`}</small>}
            {!onPhone && inTheWay(step)}
          </div>
        </div>
      );
    },
  };
  const faction = factions.find(({ key }) => key === plan.faction.key);
  const itself = ({ technology }: Step) => technology;
  const needs: Column<Step> = {
    id: "needs",
    title: "Requires",
    wraps: 170,
    place: "text",
    cell: inTheWay,
  };
  const price: Column<Step> = {
    id: "price",
    title: "Price",
    hint: "Base price at this place, at Normal speed",
    numeric: true,
    place: "top",
    cell: (step) => (step.price === undefined ? <span className="muted">{priceUnknown(step)}</span> : <InScience amount={step.price} />),
  };
  const sum: Column<Step> = {
    id: "sum",
    title: "Sum",
    hint: "Science for everything up to here",
    numeric: true,
    cell: (step) => step.place && amount(step.sum),
  };
  const buttons: Column<Step> = {
    id: "buttons",
    title: "Change",
    place: "top",
    cell: (step) => {
      const { planned } = step;
      const index = steps.indexOf(step);
      const [up, down] = [idOf("up", step), idOf("down", step)];
      return (
        <span className={styles.buttons}>
          <button id={up} aria-label={`Move ${planned.name} up`} disabled={index === 0} onClick={() => moveTo(step, index - 1, up, down)}>
            ↑
          </button>
          <button
            id={down}
            aria-label={`Move ${planned.name} down`}
            disabled={index === steps.length - 1}
            onClick={() => moveTo(step, index + 1, down, up)}
          >
            ↓
          </button>
          <button id={idOf("remove", step)} aria-label={`Remove ${planned.name}`} onClick={() => remove(step)}>
            ✕
          </button>
        </span>
      );
    },
  };

  // A plan has more columns than Research, so they fold earlier.
  const does = [unlocksColumn(itself, { units }), { ...givesColumn(itself, { faction }), leavesBelow: 1040 }];
  const eras = erasOf(plan);
  const groups = eras.map((era): RowGroup<Step> => {
    const isFirst = era === eras[0];
    const rows = steps.filter((step) => step.openEra === era);
    const brings = plan.eras.find((start) => start.era === era)?.brings.filter((one) => isFor(one, plan.faction)) ?? [];
    const more = (
      <>
        {isFirst && <PlanBeginning plan={plan} onChange={open?.beginWith} />}
        {isFirst && starting.length > 0 && !beginsLater(plan) && <Starting technologies={starting} onOpen={onOpen} />}
        <EraExtras era={era} brings={brings}>
          {isFirst && canChange && (
            <>
              <button className="link" onClick={open.makeCheapest}>
                Cheapest order
              </button>
              <button className="link" onClick={open.sortByEra}>
                Sort by Era
              </button>
            </>
          )}
        </EraExtras>
      </>
    );
    return {
      id: placeInPlan(era),
      rows,
      heading: (
        <PlanEraHeading era={era} after={opensEras(plan).find((one) => one.era === era)?.science} steps={rows} isWhole={eras.length === 1}>
          {!onPhone && more}
        </PlanEraHeading>
      ),
      // There the heading has room for one line only.
      under: onPhone && more,
    };
  });
  const next = nextEra(plan.has, plan.eras);
  // What waits for that Era or a later one says already what it needs.
  if (next && !steps.some(({ warnings }) => warnings.some((warning) => warning.kind === "early" && warning.era >= next.era))) {
    groups.push({
      id: placeInPlan(next.era),
      rows: [],
      heading: <GroupHeading title={`Era ${next.era}`} note={`unlocks after ${next.missing} more ${next.missing === 1 ? "technology" : "technologies"}`} />,
    });
  }

  if (steps.length === 0) {
    return (
      <>
        {opened(undefined)}
        <EmptyPlan id={nothingPlanned} starting={starting} isShared={!open} onOpen={onOpen} />
      </>
    );
  }
  return (
    <>
      <DataTable
        label={name}
        columns={
          onPhone
            ? [place, canChange ? buttons : price, needs, ...(canChange ? [] : does)]
            : [place, price, sum, ...does, ...(open ? [buttons] : [])]
        }
        rows={steps}
        groups={groups}
        rowKey={(step) => step.planned.key}
        hasKeys
        roomForKeys={1200}
        openKey={openKey}
        opened={opened(steps.some(({ technology }) => technology?.ref.key === openKey) ? "everything" : undefined)}
        // Then there is no table.
        empty={undefined}
      />
      {open && addBefore && (
        <AddHere
          open={open}
          before={addBefore}
          onChoose={(technology) => act(() => open.put(technology, addBefore.key), `name-${technology.key}`)}
          onClose={() => setAddBefore(undefined)}
        />
      )}
    </>
  );
}

const amount = (science: number) => science.toLocaleString("en");
const priceUnknown = (step: Step) => (step.place ? "not known" : "not counted");

interface WarningsProps {
  step: Step;
  plan: WorkedOut;
  open?: OpenPlan;
  onMoveTo: (place: number) => void;
  onAddBefore: () => void;
}

/** They never stop anything, but most can be put right with one press. */
function Warnings({ step, plan, open, onMoveTo, onAddBefore }: WarningsProps) {
  const { planned, warnings } = step;
  // The button goes away with its warning.
  const putRight = (action: () => void) => () => act(action, `name-${planned.key}`);
  return warnings.map((warning) => {
    if (warning.kind === "early" && !isFirstToWait(warning, step, plan.steps)) return <div key="early">Too early as well</div>;
    const inTime = warning.kind === "early" && placeInTime(warning, plan);
    return (
      <div key={warning.kind === "needs" ? warning.other.key : warning.kind} className={styles.warning}>
        {warningInWords(warning, step, plan.faction.name)}
        {open && warning.kind === "early" && (
          <button className="link" onClick={() => (inTime ? onMoveTo(inTime) : onAddBefore())}>
            {inTime ? `Move it to place ${inTime}` : `Add ${technologies(warning.opensAt - warning.has)} before it`}
          </button>
        )}
        {open && warning.kind === "needs" && (
          <button className="link" onClick={putRight(() => open.put(warning.other, planned.key))}>
            {warning.isLater ? "Move it before" : "Add it before"}
          </button>
        )}
        {open && warning.kind === "exclusive" && (
          <button className="link" onClick={putRight(() => open.remove(warning.other))}>
            Remove {warning.other.name}
          </button>
        )}
      </div>
    );
  });
}
