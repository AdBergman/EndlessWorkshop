import type { ComponentProps } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { openPopup } from "@/app/usePopup";
import { erasToChoose, placeOfEra } from "@/game/eras";
import { useMyGame } from "@/game/myGame";
import { nextEra } from "@/game/plan/plan";
import { technologies } from "@/game/plan/planWords";
import type { OpenPlan } from "@/game/plan/usePlans";
import { headingId, showGroup } from "@/parts/groupPlace";
import { Fold, Part } from "@/parts/HowItWorks";
import { thenToCount } from "@/parts/thenToCount";
import { MyAmount } from "./MyAmount";
import styles from "./EraLine.module.css";

interface EraLineProps extends Pick<ComponentProps<typeof MyAmount>, "eras"> {
  /** The technologies have come. */
  isThere: boolean;
  /** Undefined without a faction. */
  plan?: OpenPlan;
}

/** The second line above the table: the way to each Era. */
export function EraLine({ isThere, eras, plan }: EraLineProps) {
  const { params, addressWith, place: placeOfAddress } = useAddress();
  const [{ era: myEra }] = useMyGame();
  // Until the technologies come, the one in the address counts.
  const hasFaction = isThere ? plan !== undefined : params.has("faction");

  const goTo = (place: string) => {
    // The table goes to a new place by itself, after the browser has kept the old one for the way back.
    if (`#${place}` === placeOfAddress) showGroup(place);
    document.getElementById(headingId(place))?.focus({ preventScroll: true });
  };
  return (
    <div className={styles.line}>
      <nav aria-label="Eras">
        Era
        {Array.from({ length: erasToChoose }, (_, index) => placeOfEra(index + 1)).map((place, index) => (
          <Link key={place} to={addressWith({}, `#${place}`)} aria-label={`Era ${index + 1}`} onClick={() => goTo(place)}>
            {index + 1}
          </Link>
        ))}
      </nav>
      {hasFaction ? <MyAmount eras={eras} /> : <ToPlan />}
      {plan ? <Link to={addressWith({ view: "plan" })}>{planInWords(plan, myEra)}</Link> : hasFaction && <i className={styles.coming} />}
      <Fold title="How research works">
        <Part title="Eras">
          <p>An Era opens once you have so many technologies, your starting ones included.</p>
        </Part>
        <Part title="Prices">
          <p>List prices, at Normal speed, before discounts. They rise with each technology that you have.</p>
        </Part>
      </Fold>
    </div>
  );
}

/** Whoever has said which faction they play plans for it at once. */
function ToPlan() {
  const { adjust } = useAddress();
  const [{ faction }] = useMyGame();
  if (!faction) return <button className={styles.toPlan} onClick={() => openPopup("my-game")}>Choose a faction to plan</button>;
  return (
    <button className={styles.toPlan} onClick={() => thenToCount(() => adjust({ faction: faction.key }))}>
      Plan for the {faction.name}
    </button>
  );
}

function planInWords({ has, eras, total }: OpenPlan, myEra = 1): string {
  const next = nextEra(has, eras);
  // Whoever is in that Era already has nothing to wait for.
  if (next && next.era > myEra) return `In this plan: ${next.missing} more until Era ${next.era}`;
  return `In this plan: ${technologies(total.technologies)}${next ? "" : ", all Eras open"}`;
}
