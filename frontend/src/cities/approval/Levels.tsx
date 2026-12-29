import type { Approval, ApprovalStep } from "@/game/types";
import { allOf, signed, turns } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { WithoutTitle } from "@/parts/WithoutTitle";
import styles from "./Approval.module.css";
import { sharesInWords } from "./words";

/** What each level does, in the City and for the empire. */
export function Levels({ approval: { steps, overthrow } }: { approval: Approval }) {
  if (steps.length === 0) return null;
  const isLowest = (step: ApprovalStep) => step === steps[0];
  const columns: Column<ApprovalStep>[] = [
    { id: "level", title: "Level", className: styles.first, cell: ({ name }) => <strong className={styles.name}>{name}</strong> },
    {
      id: "approval",
      title: "Approval",
      className: styles.second,
      place: "top",
      cell: (step) => `${step.from} to ${step === steps.at(-1) ? "" : "below "}${step.to}`,
    },
    {
      id: "city",
      title: "In the City",
      wraps: 260,
      place: "text",
      cell: (step) => (
        <>
          <WithoutTitle>
            <span className="muted">In the City </span>
          </WithoutTitle>
          {sharesInWords(step.inCity)}
          {isLowest(step) && (
            <p className={styles.also}>
              Rebel Armies appear regularly and use up Population, says the game's text. After how many turns: Not known.
            </p>
          )}
        </>
      ),
    },
    {
      id: "empire",
      title: "The average of your Cities, for the empire",
      wraps: 300,
      place: "text",
      cell: (step) => (
        <>
          <WithoutTitle>
            <span className="muted">The average, for the empire </span>
          </WithoutTitle>
          {sharesInWords(step.inEmpire)}
          {isLowest(step) && overthrow && (
            <p className={styles.also}>
              After {turns(overthrow.after)} there at Normal speed all Councilors lose their seats, all Decrees end, and every City has{" "}
              {sharesInWords(overthrow.inCities)} for {turns(overthrow.lasts)}. After that {signed(overthrow.gives)} Approval for {turns(overthrow.givesFor)}.
            </p>
          )}
        </>
      ),
    },
  ];
  return (
    <>
      <DataTable label="What Approval gives" columns={columns} rows={steps} rowKey={({ name }) => name} empty={undefined} />
      <WhatMatters steps={steps} />
    </>
  );
}

/** "In a City only 25, 60 and 85 matter: below 60 it loses the +15%." */
function WhatMatters({ steps }: { steps: ApprovalStep[] }) {
  if (steps.length < 2) return null;
  const gain = steps.find(({ inCity }) => inCity.some(({ percent }) => percent > 0));
  const [percent, ...others] = new Set(gain?.inCity.map((share) => share.percent));
  return (
    <p className={styles.under}>
      In a City only {allOf(steps.slice(1).map(({ from }) => `${from}`))} matter
      {gain && others.length === 0 && `: below ${gain.from} it loses the ${signed(percent)}%`}. For the average of your empire every point counts.
    </p>
  );
}
