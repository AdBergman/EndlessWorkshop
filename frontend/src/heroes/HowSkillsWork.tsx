import { GameText } from "@/game/GameText";
import type { HeroClass } from "@/game/heroTypes";
import { Part } from "@/parts/HowItWorks";

/** What is the same for all skills, said once, and what the game says of the chosen class. */
export function HowSkillsWork({ heroClass }: { heroClass?: HeroClass }) {
  return (
    <>
      <Part title="Hero Points">
        <p>Each level gives one Hero Point: for one skill, or to raise an attribute.</p>
        <p>Here stands the level that opens a skill. The game's window counts Hero Points spent instead.</p>
      </Part>
      {heroClass?.text && (
        <Part title={heroClass.name}>
          <p>
            The game says: <GameText text={heroClass.text} />
          </p>
        </Part>
      )}
    </>
  );
}
