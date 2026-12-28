import { use, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import type { FactionTrait, FactionVersion, MajorFactionAnswer } from "@/game/factionTypes";
import { LinkOnThisPage } from "@/game/LinkOnThisPage";
import { load } from "@/game/load";
import { differentUnits } from "./differentUnits";
import { linksOf } from "./linksOf";
import { Names } from "./Names";
import { WhatItDoes } from "./Traits";
import tables from "./table.module.css";
import { allOf, isTechnologyFromTheStart, numberInWords } from "./words";
import styles from "./Difference.module.css";

interface DifferenceProps {
  faction: MajorFactionAnswer;
  /** The one that it is a version of. */
  original: FactionVersion;
}

/** What is different in a version of another faction, beside that one. Its traits stand here and nowhere else on the page. */
export function Difference({ faction, original: { faction: { key }, onlyHere, onlyThere } }: DifferenceProps) {
  const other = use(load<MajorFactionAnswer>(`/factions/${encodeURIComponent(key)}`));
  const isOneOf = (some: { key: string }[]) => (trait: FactionTrait) => some.some((one) => one.key === trait.ref.key);
  const both = faction.traits.filter((trait) => !isOneOf(onlyHere)(trait));
  const [actions, otherActions] = [onlyIn(faction, other), onlyIn(other, faction)];
  const address = addressOf(other.ref);

  const row = (title: string, here: ReactNode, there: ReactNode) => (
    <tr>
      <th scope="row">{title}</th>
      <td data-label={faction.ref.name}>{here}</td>
      <td data-label={other.ref.name}>
        <LinkOnThisPage value={linksOf(other, address)}>{there}</LinkOnThisPage>
      </td>
    </tr>
  );
  return (
    <>
      <table className={`${tables.table} ${styles.table}`} aria-labelledby="traits">
        <thead>
          <tr>
            <td />
            <th scope="col">{faction.ref.name}</th>
            <th scope="col">
              <Link to={address ?? ""}>{other.ref.name}</Link>
            </th>
          </tr>
        </thead>
        <tbody>
          {faction.gauges.length + other.gauges.length > 0 && row("Its powers open with", <Gauges faction={faction} />, <Gauges faction={other} />)}
          {row(
            both.length > 0 ? "Traits that only one has" : "Traits",
            <TraitList traits={faction.traits.filter(isOneOf(onlyHere))} />,
            <TraitList traits={other.traits.filter(isOneOf(onlyThere))} />,
          )}
          {both.length > 0 && (
            <tr>
              <th scope="row">Traits of both</th>
              <td colSpan={2}>
                <TraitList traits={both} />
              </td>
            </tr>
          )}
          {actions.length + otherActions.length > 0 &&
            row(
              "Actions that only one has",
              actions.length > 0 ? <Names things={actions} /> : "None",
              otherActions.length > 0 ? <Names things={otherActions} /> : "None",
            )}
          {row("Cannot have", <Closed faction={faction} />, <Closed faction={other} />)}
        </tbody>
      </table>
      <Units faction={faction} other={other} />
    </>
  );
}

/** The same action has the same name in both, and a key of its own. */
const onlyIn = ({ actions }: MajorFactionAnswer, other: MajorFactionAnswer) =>
  actions.map(({ ref }) => ref).filter(({ name }) => !other.actions.some(({ ref }) => ref.name === name));

function Gauges({ faction: { gauges } }: { faction: MajorFactionAnswer }) {
  if (gauges.length === 0) return "None";
  return gauges.map(({ name, unit, steps }) => (
    <p key={name}>
      <strong>{name}</strong>
      <br />
      {allOf(steps.map(({ at }) => numberInWords(at)))} {unit}
    </p>
  ));
}

function TraitList({ traits }: { traits: FactionTrait[] }) {
  return (
    <ul className={styles.traits}>
      {traits.map((trait) => (
        <li key={trait.ref.key}>
          <strong>{trait.ref.name}</strong>{" "}
          {isTechnologyFromTheStart(trait) ? <span className="muted">technology known from turn 1</span> : <WhatItDoes trait={trait} />}
        </li>
      ))}
    </ul>
  );
}

function Closed({ faction: { cannotHave: { buildings, technologies, openedByPeoples } } }: { faction: MajorFactionAnswer }) {
  const things = [...buildings, ...technologies];
  if (things.length + openedByPeoples.length === 0) return "Nothing that most others have";
  return (
    <>
      <Names things={things} />
      {openedByPeoples.length > 0 && <small>Also what other peoples open, {openedByPeoples.length} in number</small>}
    </>
  );
}

function Units({ faction, other }: { faction: MajorFactionAnswer; other: MajorFactionAnswer }) {
  const { units, sentence, onlyHere, onlyThere } = differentUnits(faction.units, other.units);
  const missing = [
    onlyHere.length > 0 && `Only the ${faction.ref.name} have the ${allOf(onlyHere)}.`,
    onlyThere.length > 0 && `Only the ${other.ref.name} have the ${allOf(onlyThere)}.`,
  ].filter(Boolean);
  if (units.length === 0) return <p className={styles.units}>{["Their units are the same.", ...missing].join(" ")}</p>;
  return (
    <details className={styles.units}>
      <summary>
        <strong>
          {units.length} of {faction.units.length} units differ
        </strong>
        : {sentence}. {missing.join(" ")}
      </summary>
      <table className={styles.pairs} aria-label="Units that differ">
        <thead>
          <tr>
            <th scope="col">Unit</th>
            <th scope="col">{faction.ref.name}</th>
            <th scope="col">{other.ref.name}</th>
          </tr>
        </thead>
        <tbody>
          {units.map(({ name, here, there }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{here}</td>
              <td>{there}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
