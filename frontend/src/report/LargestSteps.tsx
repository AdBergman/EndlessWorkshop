import { Fragment } from "react";
import { OpenedList, OpenedSection } from "@/parts/Opened";
import { roundInWords, titles } from "./chartLines";
import type { Empire, Measure } from "./readReport";
import styles from "./ReportPage.module.css";
import { largestSteps, type Step } from "./steps";
import type { TurnProps } from "./TurnLines";

type OnTurn = Pick<TurnProps, "onTurn">;

/** What the score is made of is not in the file, so what else changed on the same turn counts. The economy has its lines beside it. */
const besides: Measure[] = ["cities", "territories", "populations", "units", "technologies"];

const signed = (change: number) => (change > 0 ? "+" : "") + roundInWords(change);

/** The turns on which the score of an empire changed most. */
export function LargestSteps({ empire, onTurn }: { empire: Empire } & OnTurn) {
  const steps = largestSteps(empire);
  if (steps.length === 0) return null;
  return (
    <OpenedSection title="Largest steps of the score">
      <OpenedList>
        {steps.map(({ turn, by, score }) => {
          const others = besides.flatMap((what) => (by[what] === undefined ? [] : `${titles[what]} ${signed(by[what])}`));
          return (
            <li key={turn}>
              <TurnButton turn={turn} onTurn={onTurn}>{`Turn ${turn}`}</TurnButton>: {signed(score)}
              {others.length > 0 && <small className={styles.besides}>{others.join(", ")}</small>}
            </li>
          );
        })}
      </OpenedList>
    </OpenedSection>
  );
}

/** "on turns 68, 156 (2 Cities), 175". */
export const TurnsOf = ({ steps, onTurn }: { steps: Step[] } & OnTurn) => (
  <>
    on {steps.length === 1 ? "turn" : "turns"}{" "}
    {steps.map(({ turn, by: { cities = 0 } }, index) => (
      <Fragment key={turn}>
        {index > 0 && " "}
        <span className={styles.oneTurn}>
          <TurnButton turn={turn} onTurn={onTurn}>{`${turn}`}</TurnButton>
          {Math.abs(cities) > 1 && ` (${Math.abs(cities)} Cities)`}
          {index < steps.length - 1 && ","}
        </span>
      </Fragment>
    ))}
  </>
);

/** Everything on the page is then as it was on that turn. */
const TurnButton = ({ turn, onTurn, children }: { turn: number; children: string } & OnTurn) => (
  <button className="link" aria-label={`Show turn ${turn}`} onClick={() => onTurn(turn)}>
    {children}
  </button>
);
