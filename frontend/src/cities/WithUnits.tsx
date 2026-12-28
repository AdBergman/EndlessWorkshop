import type { ReactNode } from "react";
import { Answer } from "@/game/Answer";
import { useAnswer } from "@/game/load";
import type { Unit, UnitsAnswer } from "@/game/unitTypes";

type Drawn = (units?: Unit[]) => ReactNode;

/** For what says more once the units are known: it stands there without them while they are on the way, and when they fail. */
export function WithUnits({ children }: { children: Drawn }) {
  return (
    <Answer of="units" failed={children()}>
      <Asked>{children}</Asked>
    </Answer>
  );
}

const Asked = ({ children }: { children: Drawn }) => children(useAnswer<UnitsAnswer>("/units")?.units);
