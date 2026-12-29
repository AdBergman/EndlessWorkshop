import type { MinorFactionAnswer } from "@/game/factionTypes";
import { EffectLines } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";

interface ElderLinesProps {
  elder: MinorFactionAnswer["elder"];
  /** Every Elder does the same as a partner. */
  asEvery: boolean;
}

/** What the Elder of a minor faction does in the Council of its Protector. */
export const ElderLines = ({ elder: { ref, asCouncilor, asPartner, comesWithIt }, asEvery }: ElderLinesProps) => (
  <>
    <strong>
      {ref.name}, {asCouncilor.ref.name}
    </strong>
    <EffectLines effects={asCouncilor.effects} />
    <p className="muted">As a partner{asEvery && ", like every Elder"}:</p>
    <EffectLines effects={asPartner.effects} />
    <p className="muted">
      {comesWithIt ? (
        "Comes with the Protectorate."
      ) : (
        <>
          How you get one: <NotKnown />
        </>
      )}
    </p>
  </>
);
