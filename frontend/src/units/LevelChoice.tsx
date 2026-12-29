import { aboutWord } from "@/game/Word";
import { NumberChoice } from "@/parts/NumberChoice";

interface LevelChoiceProps {
  levels: number[];
  chosen: number;
  onChoose: (level: number) => void;
}

/** The level of veterancy that all fight values are those of. 0: none. */
export function LevelChoice({ levels, chosen, onChoose }: LevelChoiceProps) {
  if (levels.length === 0) return null;
  return <NumberChoice label="Veterancy" hint={aboutWord("BattleVeterancy")} numbers={[0, ...levels]} chosen={chosen} hasChanged={chosen > 0} onChoose={onChoose} />;
}
