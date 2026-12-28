import type { HeroRow } from "@/game/factionTypes";
import { forWhom } from "@/game/forWhom";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { Ways } from "../Ways";

/** @param factions all that a player can choose */
export function HeroLine({ hero: { ref, heroClass, unitClass, sources }, factions }: { hero: HeroRow; factions: Ref[] }) {
  // Everybody can meet the others.
  const only = sources.every(({ onlyFor }) => onlyFor.length > 0) ? sources.at(0)?.onlyFor : undefined;
  return (
    <p>
      <ThingLink thing={ref} />
      <span className="muted">
        , {heroClass}, {unitClass.name}
        {only && (
          <>
            , {forWhom(only, factions)}, <Ways sources={sources} />
          </>
        )}
      </span>
    </p>
  );
}
