import { use } from "react";
import type { District } from "@/game/cityTypes";
import { EffectLines } from "@/game/GameText";
import type { MajorFaction } from "@/game/types";
import { OpenedSection } from "@/parts/Opened";
import { StandsAlone } from "@/parts/standsAlone";
import { traitsFor } from "./cityList";
import { traitsOfInWords } from "./words";

/** What the traits of a faction change about a District. Of a chosen faction only what the row does not say, and of nobody chosen all of them. */
export function WithTraits({ district, faction }: { district: District; faction?: MajorFaction }) {
  const isAlone = use(StandsAlone);
  if (faction) {
    const { lines = [], general = [] } = traitsFor(district, faction) ?? {};
    const more = isAlone ? [...lines, ...general] : general;
    return (
      more.length > 0 && (
        <OpenedSection title={traitsOfInWords(faction)}>
          <EffectLines effects={more} />
        </OpenedSection>
      )
    );
  }
  return (
    district.traits.length > 0 && (
      <OpenedSection title="Faction traits">
        {district.traits.map(({ faction: who, lines, general }) => (
          <div key={who.key}>
            <span className="muted">{who.name}:</span>
            <EffectLines effects={[...lines, ...general]} />
          </div>
        ))}
      </OpenedSection>
    )
  );
}
