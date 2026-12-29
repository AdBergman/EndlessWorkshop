import type { MinorFactionAnswer } from "@/game/factionTypes";
import { EffectLines } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";

/** What the Elder of a minor faction does in the Council of its Protector. */
export const ElderLines = ({ elder: { ref, asCouncilor, asPartner, comesWithIt } }: Pick<MinorFactionAnswer, "elder">) => (
  <>
    <strong>
      {ref.name}, {asCouncilor.ref.name}
    </strong>
    <EffectLines effects={asCouncilor.effects} />
    <p className="muted">As a partner:</p>
    <EffectLines effects={asPartner.effects} />
    <p className="muted">
      {comesWithIt ? (
        "Comes with the Protectorate."
      ) : (
        <>
          Source: <NotKnown />
        </>
      )}
    </p>
  </>
);
