import { Fragment, type ReactNode } from "react";
import type { MajorFactionAnswer } from "@/game/factionTypes";
import { EffectLines } from "@/game/GameText";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { NamesToo } from "./Buildings";
import { isTechnologyFromTheStart, lineInWords } from "./words";
import styles from "./rows.module.css";

/** What is there on the first turn, and when the story asks for the first time. */
export function StartsWith({ faction }: { faction: MajorFactionAnswer }) {
  const { startsWith, units, heroes, traits, technologies, story } = faction;
  const heroRow = ({ key }: Ref) => heroes.find(({ ref }) => ref.key === key);
  const army = startsWith.filter(({ kind }) => kind !== "hero");
  const unitsOnce = army.filter(({ key }, index) => army.findIndex((other) => other.key === key) === index);
  return (
    <dl className={styles.rows}>
      {startsWith
        .filter(({ kind }) => kind === "hero")
        .map((hero) => (
          <Row key={hero.key} name="Hero">
            <ThingLink thing={hero} />{" "}
            <span className="muted">{[heroRow(hero)?.heroClass, heroRow(hero)?.unitClass.name].filter(Boolean).join(", ")}</span>
          </Row>
        ))}
      <Row name="Units">
        {unitsOnce.map((unit, index) => {
          const amount = army.filter(({ key }) => key === unit.key).length;
          const row = units.find(({ ref }) => ref.key === unit.key);
          return (
            <Fragment key={unit.key}>
              {index > 0 && " · "}
              {amount > 1 && `${amount} `}
              <ThingLink thing={unit} />
              {row && (
                <span className="muted">
                  {" "}
                  {row.unitClass.name}, {row.health === null ? "Health not known" : `${row.health} Health`}
                </span>
              )}
            </Fragment>
          );
        })}
      </Row>
      {traits.filter(isTechnologyFromTheStart).map(({ ref, gives, effects }) => {
        // Its own answer can know more than the trait of the same name.
        const own = technologies.find((technology) => gives.some(({ key }) => key === technology.ref.key));
        const said = new Set(effects.map(lineInWords));
        const lines = [...effects, ...(own?.effects.filter((line) => !said.has(lineInWords(line))) ?? [])];
        return (
          <Row key={ref.key} name={<Names things={gives} />} note="Technology">
            <EffectLines effects={lines} />
            {lines.length === 0 && own && own.opens.length + own.opensToo.length > 0 && (
              <>
                Opens <NamesToo things={own.opens} names={own.opensToo} />
              </>
            )}
          </Row>
        );
      })}
      {story.starts.length > 0 && (
        <Row name="Story">
          The first choice, by the speed of the game:{" "}
          {story.starts.map(({ speed, turn }) => `${speed} ${turn ? `turn ${turn}` : "with the first City"}`).join(" · ")}
        </Row>
      )}
    </dl>
  );
}

function Row({ name, note, children }: { name: ReactNode; note?: string; children: ReactNode }) {
  return (
    <div>
      <dt>
        {name} {note && <small>{note}</small>}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}
