import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { Answer } from "@/game/Answer";
import type { FactionTrait, FactionVersion, MajorFactionAnswer } from "@/game/factionTypes";
import { Difference } from "./Difference";
import { Traits } from "./Traits";
import styles from "./Versions.module.css";

interface ComparedProps {
  faction: MajorFactionAnswer;
  original: FactionVersion;
  /** What stands there when the original cannot be loaded. */
  traits: FactionTrait[];
}

/** A version of another faction, beside that one. */
export function Compared({ faction, original, traits }: ComparedProps) {
  const { name } = original.faction;
  return (
    <Answer
      of={name}
      failed={(tryAgain) => (
        <>
          <p role="alert" className={styles.note}>
            The {name} could not be loaded, so only the traits of the {faction.ref.name} stand here.{" "}
            <button onClick={tryAgain}>Try again</button>
          </p>
          <Traits traits={traits} />
        </>
      )}
    >
      <Difference faction={faction} original={original} />
    </Answer>
  );
}

/** Leads from a faction to its versions, each of which says what is different in it. */
export function Versions({ of: { versions } }: { of: MajorFactionAnswer }) {
  return versions.map(({ faction }) => (
    <p key={faction.key} className={styles.note}>
      There is a version of this faction, the {faction.name}: <Link to={`${addressOf(faction)}#traits`}>what is different there</Link>
    </p>
  ));
}
