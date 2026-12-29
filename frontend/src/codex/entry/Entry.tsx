import { use } from "react";
import { Link } from "react-router-dom";
import { activeInWords } from "@/game/activeWords";
import type { ThingAnswer } from "@/game/codexTypes";
import { EffectLines, GameText } from "@/game/GameText";
import { yieldsToChoose } from "@/game/helpsWith";
import { oneOf } from "@/game/kinds";
import { ThingLink } from "@/game/ThingLink";
import { SaysNothing } from "../SaysNothing";
import { AskedFor } from "./AskedFor";
import { Brings } from "./Brings";
import { Causes } from "./Causes";
import { Head } from "./Head";
import { howItEnds } from "./ends";
import { NamesByKind } from "@/game/NamesByKind";
import { WhatEnoughOfThemBring, WhatTheyNeed } from "./OfAPopulation";
import { Part } from "./Part";
import { RowAbove, useIsNamed } from "./rowAbove";
import { SameName } from "./SameName";
import { Together } from "./Together";
import { WhoHasIt } from "./WhoHasIt";
import { originInWords, saysTheSame, whatBringsIt } from "./words";
import styles from "./Entry.module.css";

/** Everything about one thing, always in this order. A part without anything in it is not there. */
export const Entry = ({ thing }: { thing: ThingAnswer }) => (
  <>
    <Head thing={thing} />
    <WhatItSays thing={thing} />
    <WhatItDoes thing={thing} />
    <WhatBelongsToIt thing={thing} />
    <Lore thing={thing} />
  </>
);

/** Who has it, what brings it and what it brings, and what takes it away. */
export function WhatItDoes({ thing }: { thing: ThingAnswer }) {
  const { ref, spreadBy = [], takenAwayBy = [], neededBy = [], notWith = [], askedForBy = [], status, people } = thing;
  return (
    <>
      {people && <WhatEnoughOfThemBring people={people} />}
      <WhoHasIt thing={thing} />
      <WhatBringsIt thing={thing} />
      {spreadBy.length > 0 && (
        <Part title="What spreads it" note="Only from a Unit that has it already.">
          <Causes causes={spreadBy} status={status} />
        </Part>
      )}
      {/* What enough of a population open stands above, each with its number. */}
      {!people?.of.collection.length && <Brings thing={thing} />}
      {neededBy.length > 0 && (
        <Part title={`Only with this ${oneOf(ref.kind).toLowerCase()}`} count={neededBy.length}>
          <NamesByKind things={neededBy.map((ref) => ({ ref }))} />
        </Part>
      )}
      {notWith.length > 0 && (
        <Part title={`Not with this ${oneOf(ref.kind).toLowerCase()}`} count={notWith.length}>
          <NamesByKind things={notWith.map((ref) => ({ ref }))} />
        </Part>
      )}
      {takenAwayBy.length > 0 && (
        <Part title="What takes it away" count={takenAwayBy.length}>
          <Causes causes={takenAwayBy} status={status} how="from" />
        </Part>
      )}
      {askedForBy.length > 0 && (
        <Part title="What depends on it" count={askedForBy.flatMap(({ by }) => by).length}>
          <AskedFor askedForBy={askedForBy} />
        </Part>
      )}
    </>
  );
}

/** What else has to do with it. */
export const WhatBelongsToIt = ({ thing }: { thing: ThingAnswer }) => (
  <>
    <Together thing={thing} />
    <NamedIn thing={thing} />
    <SameName thing={thing} />
  </>
);

/** The tale of it. */
export const Lore = ({ thing: { lore } }: { thing: ThingAnswer }) =>
  lore && (
    <p className={styles.lore}>
      <GameText text={lore} />
    </p>
  );

/** In a row only what that does not say: how it is used, what it counts with, and when it ends. */
export function WhatItSays({ thing }: { thing: ThingAnswer }) {
  const { text, effects = [], never, active, whoHas, lore, notInTheStandardGame } = thing;
  const formulas = new Set(effects.flatMap(({ formula }) => formula ?? []));
  // A few have the same words twice, as a text and as lines.
  const isTwice = text && saysTheSame(text, effects);
  const isSilent = !text && effects.length === 0 && !never && !lore && !notInTheStandardGame;
  const row = use(RowAbove);
  const lines = row?.saysLines ? [] : effects;
  const words = row?.saysLines ? row.rest : !isTwice && text;
  const inVain = row?.saysNever ? undefined : never;
  const user = whoHas?.some(({ kind }) => kind === "unit") ? "Unit" : "Hero";
  return (
    <div className={row ? styles.saysMore : styles.says}>
      {active && <p className={styles.use}>{sentence(activeInWords(active, user))}</p>}
      {words && (
        <p>
          <GameText text={words} />
        </p>
      )}
      {(lines.length > 0 || inVain) && <EffectLines effects={lines} never={inVain} />}
      {[...formulas].map((formula) => (
        <small key={formula} className={styles.formula}>
          The game counts: {formula}
        </small>
      ))}
      {!row?.saysLines && isSilent && <SaysNothing onlyADraft={thing.onlyADraft} />}
      {notInTheStandardGame && <p>The standard game leaves this way to win out: no player can win by it there.</p>}
      {thing.people && <WhatTheyNeed people={thing.people} />}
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
  const isNamed = useIsNamed();
  if (broughtBy.length > 0) {
    // The row has the names, and nothing more is known about how.
    if (broughtBy.every((cause) => Object.keys(cause).length === 1) && isNamed(broughtBy.map(({ by }) => by))) return null;
    return (
      <Part title={title} count={broughtBy.length}>
        <Causes causes={broughtBy} status={status} />
      </Part>
    );
  }
  if (status?.fromMonsoons) return <Part title={title}>Some Monsoons give it to the armies of Minor Factions.</Part>;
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
          <Link to={`/cities?helps=${helps}`}>What helps with {ref.name}, in Cities</Link>
        </p>
      )}
    </Part>
  );
}
