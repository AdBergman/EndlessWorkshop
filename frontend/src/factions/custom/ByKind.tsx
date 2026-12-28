import { Fragment } from "react";
import type { Lost } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { allOfKind } from "@/game/kinds";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import styles from "./ByKind.module.css";

/** A District and an Improvement are both something that a City builds. */
const groupOf = ({ kind }: Ref) => (kind === "district" || kind === "improvement" ? "Buildings" : allOfKind(kind));

/** Names in a row. One that needs more words has a line of its own. */
export function ByKind({ things }: { things: (Pick<Lost, "thing"> & Partial<Lost>)[] }) {
  if (things.length === 0) return <p>Nothing</p>;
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
