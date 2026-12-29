import { useEffect, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { usePopup } from "@/app/usePopup";
import { Emblem } from "@/game/Emblem";
import { mostPlans, type Plan } from "@/game/plan/keptPlans";
import { noRoom, type OpenPlan, type Plans } from "@/game/plan/usePlans";
import styles from "./MyPlans.module.css";

const id = "my-plans-button";

let isAwaited = false;

/** Where the keyboard goes on when another plan is open. Coming from a shared plan, the button may have to load first. */
export function goToMyPlans() {
  const button = document.getElementById(id);
  isAwaited = !button;
  button?.focus();
}

interface MyPlansProps {
  plans: Plans;
  open: OpenPlan;
  onFaction: (key: string) => void;
}

/** All plans of the reader behind one button, and what can be done with the one that is open. */
export function MyPlans({ plans, open, onFaction }: MyPlansProps) {
  const { button, popup, isOpen, close, toggle } = usePopup();
  const [isNaming, setNaming] = useState(false);
  useEffect(() => {
    if (isAwaited && document.activeElement === document.body) goToMyPlans();
    isAwaited = false;
  }, []);
  const isFull = plans.plans.length >= mostPlans;
  /** What was pressed is gone, so the keyboard goes on at the button of the popup. */
  const andClose = (action: () => void) => () => {
    flushSync(() => {
      action();
      close();
    });
    goToMyPlans();
  };
  if (isNaming) {
    const end = () => {
      flushSync(() => setNaming(false));
      goToMyPlans();
    };
    // Two plans that are not kept yet have the same number.
    return <NameField key={`${open.plan.faction.key} ${open.plan.id}`} name={open.plan.name} onName={open.rename} onEnd={end} />;
  }
  return (
    <div className={styles.plans}>
      <button ref={button} id={id} className={styles.button} aria-expanded={isOpen} aria-controls="my-plans" onClick={toggle}>
        My plans
      </button>
      <section ref={popup} id="my-plans" aria-label="My plans" hidden={!isOpen} className={styles.panel}>
        {isOpen && (
          <>
            <PlanList
              plans={open.isKept ? plans.plans : [open.plan, ...plans.plans]}
              open={open.plan}
              onChoose={(plan) =>
                andClose(() => {
                  plans.choose(plan);
                  onFaction(plan.faction.key);
                })()
              }
            />
            <div className={styles.foot}>
              <button
                // An empty one is new already.
                disabled={open.steps.length === 0 || isFull}
                title={isFull ? noRoom : undefined}
                onClick={andClose(open.start)}
              >
                New
              </button>
              <button
                onClick={() => {
                  close();
                  setNaming(true);
                }}
              >
                Rename
              </button>
              <button disabled={!open.isKept} onClick={andClose(open.delete)}>
                Delete
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

interface PlanListProps {
  plans: Plan[];
  open?: Plan;
  onChoose: (plan: Plan) => void;
}

/** Those of a faction stand together. */
export const PlanList = ({ plans, open, onChoose }: PlanListProps) => (
  <ul className={styles.list}>
    {plans
      .toSorted((a, b) => a.faction.name.localeCompare(b.faction.name, "en") || a.id - b.id)
      .map((plan) => (
        <li key={`${plan.faction.key} ${plan.id}`}>
          <button aria-current={plan === open || undefined} onClick={() => onChoose(plan)}>
            <span>
              <Emblem faction={plan.faction} />
            </span>
            {plan.name}
          </button>
        </li>
      ))}
  </ul>
);

function NameField({ name, onName, onEnd }: { name: string; onName: (name: string) => void; onEnd: () => void }) {
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = `${new FormData(event.currentTarget).get("name")}`.trim();
    if (typed && typed !== name) onName(typed);
    onEnd();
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
        onKeyDown={(event) => event.key === "Escape" && onEnd()}
      />
      <button>Save</button>
    </form>
  );
}
