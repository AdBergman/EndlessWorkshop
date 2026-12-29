import { GameText } from "@/game/GameText";
import { amountAsText } from "@/game/helpsWith";
import type { Approval, ApprovalStep, Share } from "@/game/types";
import { allOf, turns } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { phone, useMedia } from "@/parts/useMedia";
import { WithoutTitle } from "@/parts/WithoutTitle";
import styles from "./Approval.module.css";
import { sharesAsText } from "./words";

/** What each level does, in the City and for the empire. */
export function Levels({ approval: { steps, overthrow } }: { approval: Approval }) {
  const onPhone = useMedia(phone);
  if (steps.length === 0) return null;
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
      title: "Effect, by the City's Approval",
      wraps: 260,
      place: "text",
      cell: (step) => (
        <>
          <WithoutTitle>
            <span className="muted">By the City's Approval </span>
          </WithoutTitle>
          <Change shares={step.inCity} />
        </>
      ),
    },
    {
      id: "empire",
      title: "Effect, by the average of all Cities",
      wraps: 300,
      place: "text",
      cell: (step) => (
        <>
          <WithoutTitle>
            <span className="muted">By the average of all Cities </span>
          </WithoutTitle>
          <Change shares={step.inEmpire} />
        </>
      ),
    },
  ];
  return (
    <>
      <DataTable label="Levels" hideTitles={onPhone || undefined} columns={columns} rows={steps} rowKey={({ name }) => name} empty={undefined} />
      <div className={styles.under}>
        {steps.length > 1 && (
          <p>
            Only the limits {allOf(steps.slice(1).map(({ from }) => `${from}`))} count. Points in between change nothing in that City, but they raise
            the average.
          </p>
        )}
        <p>In a City that is {steps[0].name}, Rebel Armies appear (interval not known) and use up Population.</p>
        {overthrow && (
          <p>
            When the average of all Cities is {steps[0].name} for {turns(overthrow.after)} at Normal speed, all Councilors lose their seats, all
            Decrees end, and every City has <GameText text={sharesAsText(overthrow.inCities)} /> for {turns(overthrow.lasts)}, then{" "}
            <GameText text={amountAsText("approval", overthrow.gives)} /> for {turns(overthrow.givesFor)}.
          </p>
        )}
      </div>
    </>
  );
}

/** Without a change it says so, because the other levels have one. */
const Change = ({ shares }: { shares: Share[] }) =>
  shares.length > 0 ? <GameText text={sharesAsText(shares)} /> : <span className="muted">No change</span>;
