import type { ThingAnswer } from "@/game/codexTypes";
import { NamesByKind } from "./NamesByKind";
import { Part } from "./Part";
import { originInWords } from "./words";
import styles from "./Entry.module.css";

export function WhoHasIt({ thing }: { thing: ThingAnswer }) {
  const { ref, faction, whoHas = [], broughtBy = [], points, origin, ruleOfBattle } = thing;
  // The head names its faction, and what gives it stands in the next part.
  const said = [faction?.key, ...broughtBy.map(({ by }) => by.key)];
  const others = whoHas.filter(({ key }) => !said.includes(key));
  const isUnknown = origin && (ref.kind === "ability" || ref.kind === "trait");
  if (others.length === 0 && points === undefined && !ruleOfBattle && !isUnknown) return null;
  return (
    <Part title="Who has it" count={others.length}>
      {others.length > 0 && <NamesByKind things={others.map((ref) => ({ ref }))} of={ref.name} />}
      {points !== undefined && (
        <p className={others.length > 0 ? styles.more : undefined}>
          {faction || others.length > 0 ? "Also a" : "A"} faction of your own can have it, for {`${points}`.replace("-", "−")} points.
        </p>
      )}
      {ruleOfBattle && <p>It is a rule of battle: the game applies it to every Unit.</p>}
      {isUnknown && points === undefined && <p>{originInWords(origin, "has")}</p>}
    </Part>
  );
}
