import { Link } from "react-router-dom";
import { activeInWords } from "@/game/activeWords";
import type { SameName as SameNameAs, ThingAnswer } from "@/game/codexTypes";
import { EffectLines, GameText } from "@/game/GameText";
import { yieldsToChoose } from "@/game/helpsWith";
import { oneOf } from "@/game/kinds";
import { ThingLink } from "@/game/ThingLink";
import type { ListKind } from "@/game/types";
import { Brings } from "./Brings";
import { Causes } from "./Causes";
import { Head } from "./Head";
import { NamesByKind } from "./NamesByKind";
import { Part } from "./Part";
import { Together } from "./Together";
import { WhoHasIt } from "./WhoHasIt";
import { howItEnds, originInWords, saysTheSame, whatBringsIt } from "./words";
import styles from "./Entry.module.css";

/** Everything about one thing, always in this order. A part without anything in it is not there. */
export function Entry({ thing }: { thing: ThingAnswer }) {
  const { ref, spreadBy = [], takenAwayBy = [], neededBy = [], lore, status } = thing;
  return (
    <>
      <Head thing={thing} />
      <WhatItSays thing={thing} />
      <WhoHasIt thing={thing} />
      <WhatBringsIt thing={thing} />
      {spreadBy.length > 0 && (
        <Part title="What spreads it" note="Only from a Unit that has it already.">
          <Causes causes={spreadBy} />
        </Part>
      )}
      <Brings thing={thing} />
      {neededBy.length > 0 && (
        <Part title={`Only with this ${oneOf(ref.kind).toLowerCase()}`} count={neededBy.length}>
          <NamesByKind things={neededBy.map((ref) => ({ ref }))} />
        </Part>
      )}
      {takenAwayBy.length > 0 && (
        <Part title="What takes it away" count={takenAwayBy.length}>
          <Causes causes={takenAwayBy} turns={status?.turns} how="from" />
        </Part>
      )}
      <Together thing={thing} />
      <NamedIn thing={thing} />
      <SameName thing={thing} />
      {lore && (
        <p className={styles.lore}>
          <GameText text={lore} />
        </p>
      )}
    </>
  );
}

function WhatItSays({ thing }: { thing: ThingAnswer }) {
  const { text, effects = [], never, active, whoHas, lore, notInTheStandardGame } = thing;
  // A few have the same words twice, as a text and as lines.
  const isTwice = text && saysTheSame(text, effects);
  const isSilent = !text && effects.length === 0 && !never && !lore && !notInTheStandardGame;
  const user = whoHas?.some(({ kind }) => kind === "unit") ? "Unit" : "Hero";
  return (
    <div className={styles.says}>
      {active && <p className={styles.use}>{sentence(activeInWords(active, user))}</p>}
      {text && !isTwice && (
        <p>
          <GameText text={text} />
        </p>
      )}
      {(effects.length > 0 || never) && <EffectLines effects={effects} never={never} />}
      {isSilent && <p className="muted">The game says nothing about it.</p>}
      {notInTheStandardGame && <p>The standard game leaves this way to win out: no player can win by it there.</p>}
      <HowItEnds thing={thing} />
    </div>
  );
}

const sentence = (words: string) => words[0].toUpperCase() + words.slice(1);

/** Directly below what a status does: whoever has it asks this next. */
function HowItEnds({ thing }: { thing: ThingAnswer }) {
  const immuneWith = thing.status?.immuneWith ?? [];
  const sentences = howItEnds(thing);
  if (sentences.length === 0 && immuneWith.length === 0) return null;
  return (
    <p className={styles.ends}>
      {sentences.join(" ")}{" "}
      {immuneWith.map((other) => (
        <span key={other.key}>
          <ThingLink thing={other} /> makes immune.{" "}
        </span>
      ))}
    </p>
  );
}

function WhatBringsIt({ thing }: { thing: ThingAnswer }) {
  const { ref, broughtBy = [], status, origin } = thing;
  const title = whatBringsIt(ref.kind);
  if (broughtBy.length > 0) {
    return (
      <Part title={title} count={broughtBy.length}>
        <Causes causes={broughtBy} turns={status?.turns} />
      </Part>
    );
  }
  if (status?.setByTheGame) return <Part title={title}>The game brings it by a rule of its own.</Part>;
  // Of an ability and a trait the part above says it.
  if (!origin || ref.kind === "ability" || ref.kind === "trait") return null;
  return <Part title={title}>{originInWords(origin, "gives")}</Part>;
}

/** The words for Dust and the like lead to what a City can do for them. */
const cityYields = new Map(yieldsToChoose.map((of) => [`game${of}`, of]));

function NamedIn({ thing: { ref, namedIn = [] } }: { thing: ThingAnswer }) {
  const helps = ref.kind === "term" ? cityYields.get(ref.key.toLowerCase()) : undefined;
  if (namedIn.length === 0 && !helps) return null;
  return (
    <Part title="Named in the text of" count={namedIn.length}>
      <NamesByKind things={namedIn.map((ref) => ({ ref }))} most={8} />
      {helps && (
        <p className={styles.more}>
          <Link to={`/cities?helps=${helps}`}>What helps with {ref.name}, in Cities ›</Link>
        </p>
      )}
    </Part>
  );
}

function SameName({ thing }: { thing: ThingAnswer }) {
  const { ref, text = [], sameName = [], whoHas = [], brings = [], neededBy = [] } = thing;
  // An ability is often called like the skill that has it, and that one stands above already.
  const said = [...whoHas, ...neededBy, ...brings.map(({ ref }) => ref)].map(({ key }) => key);
  // The file has many actions twice, word for word. A second one that looks the same tells a reader nothing.
  const isTwin = ({ ref: other, says = [] }: SameNameAs) => isAction(ref.kind) && isAction(other.kind) && saysTheSame(text, [{ text: says }]);
  const others = sameName.filter((other) => !said.includes(other.ref.key) && !isTwin(other));
  if (others.length === 0) return null;
  return (
    <Part title="The same name" count={others.length}>
      <ul className={styles.sameName}>
        {others.map(({ ref: other, faction, says }) => (
          <li key={other.key}>
            <span>
              <ThingLink thing={other}>{oneOf(other.kind)}</ThingLink>
              {faction && <small> {faction.name}</small>}
            </span>
            <span>{says ? <GameText text={says} /> : <span className="muted">The game says nothing about it.</span>}</span>
          </li>
        ))}
      </ul>
    </Part>
  );
}

const isAction = (kind: ListKind) => kind === "action" || kind === "factionAction" || kind === "constructionAction";
