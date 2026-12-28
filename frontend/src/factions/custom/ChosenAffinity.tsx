import type { ReactNode } from "react";
import type { CustomFactionAnswer } from "@/game/factionTypes";
import { FactionDot } from "@/game/FactionDot";
import { GameText } from "@/game/GameText";
import { allOfKind } from "@/game/kinds";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import rows from "../rows.module.css";
import { AllEffects } from "../Traits";
import { Brings } from "./Brings";
import type { Affinity } from "./ownFaction";
import { pointsInWords } from "./words";
import styles from "./ChosenAffinity.module.css";

/** All that the affinity does which a player has chosen. The table of all eight says only what each is about. */
export function ChosenAffinity({ affinity, answer }: { affinity: Affinity; answer: CustomFactionAnswer }) {
  const { faction, points, text, effects, brings, opens, closes, remark } = affinity;
  return (
    <section className={styles.chosen} aria-label="Your affinity">
      <div>
        <h2>
          <FactionDot faction={faction} /> <ThingLink thing={faction} /> <small>{pointsInWords(points)} points</small>
        </h2>
        {text && (
          <p>
            <GameText text={text} />
          </p>
        )}
        <AllEffects effects={effects} />
        {remark && (
          <p className={styles.remark}>
            <GameText text={remark} />
          </p>
        )}
      </div>
      <dl className={rows.rows}>
        {brings.length > 0 && (
          <Row name="Brings">
            <Brings affinity={affinity} answer={answer} />
          </Row>
        )}
        <Row name="Opens">
          <ByKind things={opens} />
        </Row>
        <Row name="Closes">
          <ByKind things={closes} />
        </Row>
      </dl>
    </section>
  );
}

const Row = ({ name, children }: { name: string; children: ReactNode }) => (
  <div>
    <dt>{name}</dt>
    <dd>{children}</dd>
  </div>
);

/** A District and an Improvement are both something that a City builds. */
const groupOf = ({ kind }: Ref) => (kind === "district" || kind === "improvement" ? "Buildings" : allOfKind(kind));

const ByKind = ({ things }: { things: Ref[] }) =>
  things.length === 0
    ? "Nothing"
    : [...Map.groupBy(things, groupOf)].map(([group, some]) => (
        <p key={group}>
          <span className="muted">
            {group} {some.length}:
          </span>{" "}
          <Names things={some} />
        </p>
      ));
