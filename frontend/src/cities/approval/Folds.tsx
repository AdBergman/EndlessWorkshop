import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import type { Building } from "@/game/cityTypes";
import { forWhom, theFactions } from "@/game/forWhom";
import { GameText } from "@/game/GameText";
import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import { ThingLink } from "@/game/ThingLink";
import type { ApprovalCause, EffectLine, ForATime, Kind, Ref } from "@/game/types";
import { textInWords } from "@/game/words";
import { eraOf } from "../cityList";
import { eraInWords } from "../words";
import styles from "./Approval.module.css";
import { forATime } from "./words";

interface FoldsProps {
  causes: ApprovalCause[];
  /** All that a game can be played with. */
  factions: Ref[];
  /** Who reads it: what it cannot have is left out. */
  faction?: Named;
  /** With what they do besides, for improvements among the causes. */
  improvements?: Building[];
  /** Where no table says them. */
  events?: ForATime[];
}

const kinds: { kind: Kind; title: string }[] = [
  { kind: "councilorEffect", title: "Councilors" },
  { kind: "pointOfInterest", title: "Anomalies" },
  { kind: "population", title: "Populations" },
  { kind: "minorFaction", title: "Protectorates" },
  { kind: "status", title: "Statuses" },
  { kind: "trait", title: "Hero traits" },
];

/** Every single thing that changes Approval, folded: a player has few of these. */
export function Folds({ causes, factions, faction, improvements = [], events = [] }: FoldsProps) {
  const own = causes.filter((cause) => isFor(cause, faction));
  const buildings = own.flatMap(({ by }) => improvements.find(({ ref }) => ref.key === by.key) ?? []);
  return (
    <div className={styles.folds}>
      <Improvements buildings={buildings} faction={faction} />
      {kinds.map(({ kind, title }) => (
        <Causes key={kind} title={title} causes={own.filter(({ by }) => by.kind === kind)} factions={factions} faction={faction} />
      ))}
      {events.length > 0 && (
        <Fold title="Events">
          {events.map((some) => (
            <li key={some.turns}>
              <GameText text={forATime(some, true)} />
            </li>
          ))}
        </Fold>
      )}
    </div>
  );
}

function Improvements({ buildings, faction }: { buildings: Building[]; faction?: Named }) {
  const { addressWith } = useAddress();
  if (buildings.length === 0) return null;
  return (
    <Fold title={`Improvements (${buildings.length})`}>
      {buildings.map((building) => (
        <li key={building.ref.key}>
          <Link to={addressWith({ view: null, open: building.ref.key })}>{building.ref.name}</Link> ({eraInWords(eraOf({ building }, faction))}):{" "}
          <Lines lines={building.effects} />
        </li>
      ))}
    </Fold>
  );
}

interface CausesProps extends Pick<FoldsProps, "causes" | "factions" | "faction"> {
  title: string;
}

/** What does the same stands together: "−3 Approval on Citizens: Hydracorn, Last Lord". */
function Causes({ title, causes, factions, faction }: CausesProps) {
  if (causes.length === 0) return null;
  const groups = Map.groupBy(causes, ({ needs, lines }) => [needs?.at, ...lines.map(({ text }) => textInWords(text))].join());
  return (
    <Fold title={`${title} (${new Set(causes.map(({ by }) => by.name)).size})`}>
      {[...groups].map(([words, same]) => (
        <li key={words}>
          {same[0].lines.length > 0 ? <Lines lines={same[0].lines} /> : "No fixed amount"}:{" "}
          {withOneName(same).map(({ by, needs, onlyFor }, index) => {
            const notes = [needs && amountInWords(needs, faction), !faction && forWhom(onlyFor, factions)].filter(Boolean);
            return (
              <Fragment key={by.key}>
                {index > 0 && ", "}
                <ThingLink thing={by} />
                {notes.length > 0 && <span className="muted"> ({notes.join(", ")})</span>}
              </Fragment>
            );
          })}
        </li>
      ))}
    </Fold>
  );
}

/** Several statuses of one name that do the same are one to a player. */
const withOneName = (causes: ApprovalCause[]) => causes.filter(({ by }, index) => causes.findIndex((one) => one.by.name === by.name) === index);

/** "15 in the empire". As long as nobody has chosen a faction, also "10 for the Aspects". */
function amountInWords({ at, exceptions }: NonNullable<ApprovalCause["needs"]>, faction?: Named): string {
  const own = exceptions.find(({ factions }) => factions.some(({ key }) => key === faction?.key))?.at ?? at;
  return [`${own} in the empire`, ...(faction ? [] : exceptions.map((other) => `${other.at} for ${theFactions(other.factions)}`))].join(", ");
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
