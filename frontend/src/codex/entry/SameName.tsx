import type { SameName as Other, ThingAnswer } from "@/game/codexTypes";
import { EffectLines } from "@/game/GameText";
import { kindOf } from "@/game/statusWords";
import { ThingLink } from "@/game/ThingLink";
import type { ListKind, Ref } from "@/game/types";
import { SaysNothing } from "../SaysNothing";
import { NamesInLine } from "@/game/NamesByKind";
import { Part } from "./Part";
import { whatBringsIt, whyNobodyHasIt } from "./words";
import styles from "./SameName.module.css";

/** Other things that are called the same, each with what is different about it. */
export function SameName({ thing }: { thing: ThingAnswer }) {
  const { ref, sameName = [], whoHas = [], broughtBy = [], brings = [], neededBy = [] } = thing;
  // An ability is often called like the skill that has it or the status that it brings, and that one stands above already.
  const said = [...whoHas, ...neededBy, ...broughtBy.map(({ by }) => by), ...brings.map(({ ref }) => ref)].map(({ key }) => key);
  // The file has many actions twice, word for word. A second one that looks the same tells a reader nothing.
  const isTwin = (other: Other) => other.saysNothingElse && isAction(ref.kind) && isAction(other.ref.kind);
  const others = sameName.filter((other) => !said.includes(other.ref.key) && !isTwin(other));
  if (others.length === 0) return null;
  return (
    <Part title="The same name" count={others.length}>
      <ul className={styles.others}>
        {others.map((other) => (
          <li key={other.ref.key}>
            <span>
              <ThingLink thing={other.ref}>{kindOf(other)}</ThingLink>
              {other.faction && <small> {other.faction.name}</small>}
            </span>
            <div>
              <WhatIsDifferent {...other} />
            </div>
          </li>
        ))}
      </ul>
    </Part>
  );
}

const isAction = (kind: ListKind) => kind === "action" || kind === "factionAction" || kind === "constructionAction";

function WhatIsDifferent({ ref, says, saysNothingElse, onlyADraft, whoHas, broughtBy, origin }: Other) {
  if (says) return <EffectLines effects={says} />;
  return (
    <>
      {saysNothingElse ? <p className="muted">The game says the same about it.</p> : <SaysNothing onlyADraft={onlyADraft} />}
      {whoHas && <Names title="Who has it" things={whoHas} />}
      {broughtBy && <Names title={whatBringsIt(ref.kind)} things={broughtBy} />}
      {origin && <p>{whyNobodyHasIt(origin)}</p>}
    </>
  );
}

const Names = ({ title, things }: { title: string; things: Ref[] }) => (
  <p>
    <span className="muted">{title}:</span> <NamesInLine things={things.map((ref) => ({ ref }))} />
  </p>
);
