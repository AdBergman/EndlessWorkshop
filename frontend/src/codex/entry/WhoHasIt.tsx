import { Link } from "react-router-dom";
import type { CouncilPeople, RandomNotables, ThingAnswer } from "@/game/codexTypes";
import { ThingLink } from "@/game/ThingLink";
import { NamesByKind } from "@/game/NamesByKind";
import { Part } from "./Part";
import { useIsNamed } from "./rowAbove";
import { originInWords } from "./words";
import styles from "./Entry.module.css";

export function WhoHasIt({ thing }: { thing: ThingAnswer }) {
  const { ref, faction, whoHas = [], broughtBy = [], points, origin, ruleOfBattle, council } = thing;
  // The head names its faction, and what gives it stands in the next part.
  const said = [faction?.key, ...broughtBy.map(({ by }) => by.key)];
  const isNamed = useIsNamed();
  const left = whoHas.filter(({ key }) => !said.includes(key));
  const others = isNamed(left) ? [] : left;
  const isUnknown = origin && (ref.kind === "ability" || ref.kind === "trait");
  if (others.length === 0 && points === undefined && !ruleOfBattle && !isUnknown && !council) return null;
  return (
    <Part title="Who has it" count={others.length + (council?.heroes.length ?? 0)}>
      {others.length > 0 && <NamesByKind things={others.map((ref) => ({ ref }))} of={ref.name} />}
      {council && <WithoutAPage {...council} />}
      {points !== undefined && (
        <p className={others.length > 0 ? styles.more : undefined}>
          {faction || others.length > 0 ? "Also a" : "A"} faction of your own can have it, for{" "}
          <Link to={`/factions?view=custom&open=${encodeURIComponent(ref.key)}`}>{`${points}`.replace("-", "−")} points</Link>.
        </p>
      )}
      {ruleOfBattle && <p>It is a rule of battle: the game applies it to every Unit.</p>}
      {isUnknown && points === undefined && <p>{originInWords(origin, "has")}</p>}
    </Part>
  );
}

/** The encyclopedia says the same: `EntryWords.withoutAPage` in the backend. */
function WithoutAPage({ random, heroes }: CouncilPeople) {
  return (
    <>
      {random.map((notables, index) => (
        <p key={index}>
          <Random {...notables} />
        </p>
      ))}
      {heroes.map(({ name, quest, answer }, index) => (
        <p key={index}>
          {name} has it, a Hero from the quest <ThingLink thing={quest} />
          {answer && ` (answer “${answer}”)`}.
        </p>
      ))}
    </>
  );
}

function Random({ era, of, notOf }: RandomNotables) {
  const from = `can have it from Era ${era} on`;
  if (of) {
    return (
      <>
        A random Notable of the <ThingLink thing={of} /> {from}, but only in an empire with their affinity.
      </>
    );
  }
  return (
    <>
      A random Notable {from}
      {notOf && (
        <>
          , but not one of the <ThingLink thing={notOf} /> in an empire with their affinity
        </>
      )}
      .
    </>
  );
}
