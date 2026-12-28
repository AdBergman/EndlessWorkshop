import { Fragment, type ReactNode } from "react";
import type { CustomFactionAnswer, Lost, TraitForSale } from "@/game/factionTypes";
import { FactionDot } from "@/game/FactionDot";
import { GameText } from "@/game/GameText";
import { allOfKind } from "@/game/kinds";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import rows from "../rows.module.css";
import { AllEffects } from "../Traits";
import { isAmong } from "../words";
import { Brings } from "./Brings";
import type { Affinity } from "./ownFaction";
import { pointsInWords } from "./words";
import styles from "./ChosenAffinity.module.css";

interface ChosenAffinityProps {
  affinity: Affinity;
  /** That a player has taken. */
  traits: TraitForSale[];
  answer: CustomFactionAnswer;
}

/** All that the affinity does which a player has chosen. The table of all eight says only what each is about. */
export function ChosenAffinity({ affinity, traits, answer }: ChosenAffinityProps) {
  const { faction, points, text, effects, brings, opens, closes, remark } = affinity;
  const taken = traits.map(({ trait }) => trait.ref);
  const lacks = remark?.some(({ link }) => link && !isAmong(taken, link));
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
            {lacks && " Take them if you want them."}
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
          <ByKind things={opens.map((thing) => ({ thing }))} />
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

/** Names in a row. One that needs more words has a line of its own. */
function ByKind({ things }: { things: (Pick<Lost, "thing"> & Partial<Lost>)[] }) {
  if (things.length === 0) return "Nothing";
  return [...Map.groupBy(things, ({ thing }) => groupOf(thing))].map(([group, some]) => {
    const told = some.flatMap(({ thing, era, effects = [], unless = [], instead = [] }) =>
      effects.length + unless.length + instead.length > 0 ? { thing, era, effects, unless, instead } : [],
    );
    const names = some.map(({ thing }) => thing).filter((thing) => told.every((one) => one.thing !== thing));
    return (
      <div key={group}>
        <span className="muted">
          {group} {some.length}:
        </span>{" "}
        <Names things={names} />
        {told.map((lost) => (
          <p key={lost.thing.key} className={styles.told}>
            <WhatIsLost {...lost} />
          </p>
        ))}
      </div>
    );
  });
}

const WhatIsLost = ({ thing, era, effects, unless, instead }: Lost) => (
  <>
    <ThingLink thing={thing} />
    {era && `, Era\u00a0${era}`}
    {effects.map(({ text }, index) => (
      <Fragment key={index}>
        {index === 0 ? ": " : ", "}
        <GameText text={text} />
      </Fragment>
    ))}
    {unless.length > 0 && (
      <>
        , unless you take <Names things={unless} between=" or " />
      </>
    )}
    {instead.map(({ treaty, words }) => (
      <Fragment key={treaty.key}>
        . That leaves <ThingLink thing={treaty} />. {words}
      </Fragment>
    ))}
  </>
);
