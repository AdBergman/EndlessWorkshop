import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import { closePopup } from "@/app/usePopup";
import { useAddress } from "@/app/useAddress";
import { useExtra } from "@/game/load";
import { NameAndDot } from "@/game/NameAndDot";
import { listed } from "@/game/listed";
import type { Named } from "@/game/named";
import { eraAt, type Step, type WorkedOut } from "@/game/plan/plan";
import { warningInWords } from "@/game/plan/planWords";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { MajorFaction } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { phone, useMedia } from "@/parts/useMedia";
import { AddHere } from "./AddHere";
import { givesColumn, unlocksColumn } from "./columns";
import { Needs } from "./Needs";
import { PlaceField } from "./PlaceField";
import styles from "./PlanTable.module.css";
import { Science } from "./Science";
import type { TechnologyDetailsProps } from "./TechnologyDetails";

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
  const { addressWith } = useAddress();
  const onPhone = useMedia(phone);
  const [addBefore, setAddBefore] = useState<Named>();
  const { steps, starting } = plan;
  const canChange = open && (!onPhone || isChanging);
  // The table stands without them. They have the pictures of the units.
  const units = useExtra<UnitsAnswer>("/units");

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

  const place: Column<Step> = {
    id: "name",
    title: "Technology",
    className: styles.name,
    wraps: 230,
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
            <PlaceField
              id={idOf("place", step)}
              name={planned.name}
              place={place}
              last={plan.total.technologies}
              onMove={(to) => moveTo(step, steps.findIndex((other) => other.place === to), idOf("place", step))}
            />
          ) : (
            <span className={styles.place}>{place ?? "–"}</span>
          )}
          <div>
            {technology ? <NameAndDot thing={technology} dot onOpen={onOpen} /> : <span className="muted">{planned.name}</span>}
            {onPhone && canChange && <small>{price === undefined ? priceUnknown(step) : `${amount(price)} Science`}</small>}
          </div>
        </div>
      );
    },
  };
  const faction = factions.find(({ key }) => key === plan.faction.key);
  const itself = ({ technology }: Step) => technology;
  const needs: Column<Step> = {
    id: "needs",
    title: "Needs",
    wraps: 170,
    place: "text",
    cell: (step) => (
      <>
        <Warnings step={step} faction={plan.faction} open={open} />
        {step.technology && (!onPhone || !canChange) && (
          <Needs technology={step.technology} without={step.warnings.flatMap((warning) => ("other" in warning ? warning.other.key : []))} onOpen={onOpen} />
        )}
      </>
    ),
  };
  const price: Column<Step> = {
    id: "price",
    title: "Science",
    hint: "The list price at this place, at Normal speed, before discounts",
    numeric: true,
    place: "top",
    cell: (step) => (step.price === undefined ? <span className="muted">{priceUnknown(step)}</span> : <Science amount={step.price} />),
  };
  const sum: Column<Step> = {
    id: "sum",
    title: "Sum",
    hint: "The Science for everything up to here",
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
  const groups = Array.from({ length: eraAt(plan.has, plan.eras) }, (_, index) => index + 1).map((era) => ({
    id: `plan-era-${era}`,
    heading: (
      <GroupHeading
        title={era === 1 ? "Era 1" : `Era ${era} begins`}
        note={era === 1 && starting.length > 0 && <Starting technologies={starting.map(({ ref }) => ref)} onOpen={onOpen} />}
      />
    ),
    rows: steps.filter((step) => step.openEra === era),
  }));

  return (
    <>
      <DataTable
        label={name}
        columns={
          onPhone
            ? [place, canChange ? buttons : price, needs, ...(canChange ? [] : does)]
            : [place, { id: "field", title: "Field", leavesBelow: 1250, cell: ({ technology }) => technology?.field }, ...does, price, sum, needs, ...(open ? [buttons] : [])]
        }
        rows={steps}
        groups={groups}
        rowKey={(step) => step.planned.key}
        hasKeys
        roomForKeys={1200}
        openKey={openKey}
        opened={opened(steps.some(({ technology }) => technology?.ref.key === openKey) ? "everything" : undefined)}
        empty={
          open ? (
            <span id={nothingPlanned} tabIndex={-1}>
              Nothing planned yet. Add technologies on <Link to={addressWith({ view: null })}>Research</Link>, or begin with a game you played:{" "}
              <Link to="/summary">Game report</Link>.
            </span>
          ) : (
            "Nothing is planned here."
          )
        }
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

function Starting({ technologies, onOpen }: { technologies: Named[]; onOpen: PlanTableProps["onOpen"] }) {
  return (
    <span>
      You start with{" "}
      {listed(
        technologies.map((technology) => (
          <button className="link" onClick={() => onOpen(technology)}>
            {technology.name}
          </button>
        )),
      )}
    </span>
  );
}

/** They never stop anything, but most can be put right with one press. */
function Warnings({ step, faction, open }: { step: Step; faction: Named; open?: OpenPlan }) {
  const { planned, warnings } = step;
  // The button goes away with its warning.
  const putRight = (action: () => void) => () => act(action, `name-${planned.key}`);
  return warnings.map((warning) => (
    <div key={warning.kind === "needs" ? warning.other.key : warning.kind} className={styles.warning}>
      {warningInWords(warning, step, faction.name)}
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
  ));
}
