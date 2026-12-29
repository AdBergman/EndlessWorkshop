import { use, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { PlaceLink } from "@/app/PlaceLink";
import type { FactionTrait, FactionVersion, MajorFactionAnswer } from "@/game/factionTypes";
import { LinkOnThisPage } from "@/game/LinkOnThisPage";
import { load } from "@/game/load";
import { Names } from "@/game/Names";
import { allOf, numberInWords } from "@/game/words";
import { DifferentUnits } from "./DifferentUnits";
import { linksOf } from "./linksOf";
import { WhatItDoes } from "./Traits";
import { isTechnologyFromTheStart } from "./words";
import styles from "./Difference.module.css";

interface DifferenceProps {
  faction: MajorFactionAnswer;
  /** The one that it is a version of. */
  original: FactionVersion;
}

/** What is different in a version of another faction, beside that one. Its traits stand here and nowhere else on the page. */
export function Difference({ faction, original: { faction: { key }, onlyHere, onlyThere, units } }: DifferenceProps) {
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
      <table className={styles.table} aria-labelledby="traits">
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
          {faction.gauges.length + other.gauges.length > 0 && row("Powers", <Gauges faction={faction} />, <Gauges faction={other} />)}
          {row(
            both.length > 0 ? "Unique traits" : "Traits",
            <TraitList traits={faction.traits.filter(isOneOf(onlyHere))} />,
            <TraitList traits={other.traits.filter(isOneOf(onlyThere))} />,
          )}
          {both.length > 0 && (
            <tr>
              <th scope="row">Shared traits</th>
              <td colSpan={2}>
                <TraitList traits={both} />
              </td>
            </tr>
          )}
          {actions.length + otherActions.length > 0 &&
            row(
              "Unique faction powers",
              actions.length > 0 ? <Names things={actions} /> : "–",
              otherActions.length > 0 ? <Names things={otherActions} /> : "–",
            )}
          {row("Not available", <Closed faction={faction} />, <Closed faction={other} />)}
        </tbody>
      </table>
      {units && <DifferentUnits units={units} faction={faction} other={other} />}
      {isNothingShared(faction, other) && (
        <p className={styles.after}>
          <PlaceLink id="population">Population</PlaceLink>, <PlaceLink id="research">Research</PlaceLink> and{" "}
          <PlaceLink id="buildings">Buildings</PlaceLink> have nothing in common.
        </p>
      )}
    </>
  );
}

/** The same power has the same name in both, and it can have a key of its own. */
const onlyIn = (faction: MajorFactionAnswer, other: MajorFactionAnswer) =>
  powersOf(faction).filter(({ name }) => !powersOf(other).some((power) => power.name === name));

const powersOf = ({ actions, otherPowers }: MajorFactionAnswer) => [...actions, ...otherPowers].map(({ ref }) => ref);

/** Of what is special to them. They share what everybody has. */
function isNothingShared(faction: MajorFactionAnswer, other: MajorFactionAnswer) {
  const kinds = ({ populations, technologies, buildings, sharedBuildings }: MajorFactionAnswer) =>
    [populations, technologies, [...buildings, ...sharedBuildings]].map((some) => some.map(({ ref }) => ref.name));
  const others = kinds(other);
  return kinds(faction).every((names, index) => names.length > 0 && !names.some((name) => others[index].includes(name)));
}

function Gauges({ faction: { gauges } }: { faction: MajorFactionAnswer }) {
  if (gauges.length === 0) return "–";
  return gauges.map(({ name, unit, steps }) => (
    <p key={name}>
      <strong>{name}</strong> at {allOf(steps.map(({ at }) => numberInWords(at)))} {unit}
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
  if (things.length + openedByPeoples.length === 0) return "–";
  return (
    <>
      <Names things={things} />
      {openedByPeoples.length > 0 && <small>Buildings unlocked by other Populations: {openedByPeoples.length}</small>}
    </>
  );
}
