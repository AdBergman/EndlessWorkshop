import { listed } from "@/game/listed";
import type { Named } from "@/game/named";
import type { Technology } from "@/game/technologyTypes";

interface StartingProps {
  technologies: Technology[];
  onOpen: (technology: Named) => void;
}

/** They cost nothing and stand in no plan, but they count for the Eras. */
export const Starting = ({ technologies, onOpen }: StartingProps) => (
  <span>
    You start with{" "}
    {listed(
      technologies.map(({ ref }) => (
        <button className="link" onClick={() => onOpen(ref)}>
          {ref.name}
        </button>
      )),
    )}
  </span>
);
