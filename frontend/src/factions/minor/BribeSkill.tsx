import type { WinningOver } from "@/game/factionTypes";
import { RightLine } from "@/game/GameText";
import { ThingLink } from "@/game/ThingLink";

/** "Haggler, a skill of the Hero Naima Taforean (Consortium): Reduce the Bribe action cost of the Unit's Army by 6% per Intuition." */
export function BribeSkill({ skill, effects, heroes }: WinningOver["bribeSkills"][number]) {
  // The line above it only says when: "When bribing a Village with this Army:".
  const does = effects.filter(({ under }) => under);
  return (
    <li>
      <ThingLink thing={skill} />, a skill of{" "}
      {heroes.map(({ hero, faction }, index) => (
        <span key={hero.key}>
          {index > 0 && ", "}
          {index === 0 && (heroes.length > 1 ? "the Heroes " : "the Hero ")}
          <ThingLink thing={hero} />
          {faction && <span className="muted"> ({faction.name})</span>}
        </span>
      ))}
      :{" "}
      {(does.length > 0 ? does : effects).map((line, index) => (
        <span key={index}>
          {index > 0 && " · "}
          <RightLine line={line} />
        </span>
      ))}
    </li>
  );
}
