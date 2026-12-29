import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import type { Building } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import type { Named } from "@/game/named";
import { ThingLink } from "@/game/ThingLink";
import type { ApprovalLoss, EffectLine, Kind } from "@/game/types";
import { textInWords } from "@/game/words";
import { eraOf } from "../cityList";
import { eraInWords } from "../words";
import styles from "./Approval.module.css";

interface AllLossesProps {
  losses: ApprovalLoss[];
  improvements: Building[];
  faction?: Named;
}

/** Everything single that takes Approval, folded: a player has few of these. */
export function AllLosses({ losses, improvements, faction }: AllLossesProps) {
  const lossesOf = (kind: Kind) => losses.filter(({ by }) => by.kind === kind);
  return (
    <div className={styles.folds}>
      <Improvements losses={lossesOf("improvement")} improvements={improvements} faction={faction} />
      <Losses title="Peoples" losses={lossesOf("population")} />
      <Losses title="Councilors" losses={lossesOf("councilorEffect")} />
      <Losses title="Statuses" losses={lossesOf("status")} />
    </div>
  );
}

/** What each of them takes, and beside it all that it gives. */
function Improvements({ losses, improvements, faction }: AllLossesProps) {
  const { addressWith } = useAddress();
  const known = losses.flatMap(({ by }) => improvements.find(({ ref }) => ref.key === by.key) ?? []);
  if (known.length === 0) return null;
  return (
    <Fold title={`Improvements, and what they give (${known.length})`}>
      {known.map((building) => (
        <li key={building.ref.key}>
          <Link to={addressWith({ view: null, open: building.ref.key })}>{building.ref.name}</Link> ({eraInWords(eraOf({ building }, faction))}):{" "}
          <Lines lines={building.effects} />
        </li>
      ))}
    </Fold>
  );
}

/** What takes the same stands together: "−3 Approval on Citizens: Hydracorn, Last Lord". */
function Losses({ title, losses }: { title: string; losses: ApprovalLoss[] }) {
  const groups = Map.groupBy(losses, ({ lines }) => lines.map(({ text }) => textInWords(text)).join());
  if (groups.size === 0) return null;
  return (
    <Fold title={`${title} (${losses.length})`}>
      {[...groups].map(([words, same]) => (
        <li key={words}>
          {words ? <Lines lines={same[0].lines} /> : "Not one number"}:{" "}
          {same.map(({ by }, index) => (
            <Fragment key={by.key}>
              {index > 0 && ", "}
              <ThingLink thing={by} />
            </Fragment>
          ))}
        </li>
      ))}
    </Fold>
  );
}

const Fold = ({ title, children }: { title: string; children: ReactNode }) => (
  <details>
    <summary>{title}</summary>
    <ul>{children}</ul>
  </details>
);

/** In one sentence. */
const Lines = ({ lines }: { lines: EffectLine[] }) =>
  lines.map(({ text }, index) => (
    <Fragment key={index}>
      {index > 0 && ", "}
      <GameText text={text} />
    </Fragment>
  ));
