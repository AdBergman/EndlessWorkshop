import { useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { MyGameButton } from "@/game/MyGameButton";
import { mostPlans, type Plan } from "@/game/plan/keptPlans";
import { totalInWords } from "@/game/plan/planWords";
import { noRoom, type OpenPlan, type Plans } from "@/game/plan/usePlans";
import type { MajorFaction } from "@/game/types";
import { countPlace } from "@/parts/thenToCount";
import { Choice, Toolbar } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { CopyLink } from "./CopyLink";
import { DownloadCsv } from "./DownloadCsv";
import styles from "./PlanHead.module.css";

/** Where the keyboard goes on when another plan is open. */
export const planChoice = "plan-choice";

interface PlanHeadProps {
  plans: Plans;
  /** All that can have a plan. */
  factions: MajorFaction[];
  onFaction: (key: string) => void;
}

/** Which plan is open, what it costs, and what can be done with the whole of it. */
export function PlanHead({ plans: { plans, open, choose }, factions, onFaction }: PlanHeadProps) {
  const [isNaming, setNaming] = useState(false);
  const choosePlan = (plan: Plan) => {
    choose(plan);
    onFaction(plan.faction.key);
  };
  const all = open && !open.isKept ? [open.plan, ...plans] : plans;
  const onPhone = useMedia(phone);
  return (
    <Toolbar>
      {open && isNaming && (
        // Two plans that are not kept yet have the same number.
        <NameField
          key={`${open.plan.faction.key} ${open.plan.id}`}
          name={open.plan.name}
          onName={open.rename}
          onEnd={() => setNaming(false)}
        />
      )}
      {!isNaming && all.length > 0 && (
        <span id={planChoice} className={styles.plan}>
          <Choice
            label="Plan"
            all={open ? undefined : "My plans"}
            options={all
              .toSorted((a, b) => a.faction.name.localeCompare(b.faction.name, "en") || a.id - b.id)
              .map(({ id, name, faction }) => ({ value: `${id}`, name, group: faction.name }))}
            value={open ? `${open.plan.id}` : ""}
            onChange={(id) => choosePlan(all.find((plan) => `${plan.id}` === id)!)}
          />
        </span>
      )}
      {open && onPhone && <CopyLink plan={open.plan} />}
      {open && <PlanActions open={open} factions={factions} isFull={plans.length >= mostPlans} onRename={() => setNaming(true)} />}
      {!open && factions.length > 0 && (
        <span className={styles.plan}>
          <Choice
            label="Faction"
            all="Choose a faction to plan"
            options={factions.map(({ key, name }) => ({ value: key, name }))}
            value=""
            onChange={onFaction}
          />
        </span>
      )}
      <MyGameButton />
      {open && (
        <span {...countPlace} className={styles.total} title="List prices, at Normal speed, before discounts">
          {totalInWords(open.total)}
        </span>
      )}
      {open && !onPhone && <DownloadCsv plan={open} factions={factions} />}
      {open && !onPhone && <CopyLink plan={open.plan} />}
    </Toolbar>
  );
}

interface PlanActionsProps {
  open: OpenPlan;
  factions: MajorFaction[];
  isFull: boolean;
  onRename: () => void;
}

/** On a phone they stand behind one button. */
function PlanActions({ open, factions, isFull, onRename }: PlanActionsProps) {
  const onPhone = useMedia(phone);
  const [isOpen, setOpen] = useState(false);
  const isEmpty = open.steps.length === 0;
  // The buttons cannot be pressed again at once, so the keyboard goes on at the plan that is open now.
  const andGoToChoice = (action: () => void) => () => {
    flushSync(action);
    document.querySelector<HTMLElement>(`#${planChoice} select`)?.focus();
  };
  return (
    <>
      {onPhone && (
        <button aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
          More
        </button>
      )}
      {(isOpen || !onPhone) && (
        <span className={styles.actions}>
          <button id={renameButton} className="quiet" onClick={onRename}>
            Rename
          </button>
          <button
            className="quiet"
            // An empty one is new already.
            disabled={isEmpty || isFull}
            title={isFull ? noRoom : undefined}
            onClick={andGoToChoice(open.start)}
          >
            New
          </button>
          <button className="quiet" disabled={!open.isKept} onClick={andGoToChoice(open.delete)}>
            Delete
          </button>
          {onPhone && <DownloadCsv plan={open} factions={factions} className="quiet" />}
        </span>
      )}
    </>
  );
}

const renameButton = "rename-plan";

function NameField({ name, onName, onEnd }: { name: string; onName: (name: string) => void; onEnd: () => void }) {
  const end = () => {
    flushSync(onEnd);
    document.getElementById(renameButton)?.focus();
  };
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = `${new FormData(event.currentTarget).get("name")}`.trim();
    if (typed && typed !== name) onName(typed);
    end();
  };
  return (
    <form className={styles.naming} onSubmit={onSubmit}>
      <input
        name="name"
        aria-label="Name of the plan"
        defaultValue={name}
        maxLength={60}
        autoFocus
        onFocus={(event) => event.target.select()}
        onKeyDown={(event) => event.key === "Escape" && end()}
      />
      <button>Save</button>
    </form>
  );
}
