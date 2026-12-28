import { useEffect, type ComponentProps } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { openPopup } from "@/app/usePopup";
import { erasToChoose, placeOfEra } from "@/game/eras";
import { useMyGame } from "@/game/myGame";
import { nextEra } from "@/game/plan/plan";
import type { OpenPlan } from "@/game/plan/usePlans";
import { Fold, Part } from "@/parts/HowItWorks";
import { thenToCount } from "@/parts/thenToCount";
import { showPlace } from "./eraPlace";
import { MyAmount } from "./MyAmount";
import styles from "./EraLine.module.css";

interface EraLineProps extends Pick<ComponentProps<typeof MyAmount>, "eras"> {
  /** The technologies have come. */
  isThere: boolean;
  /** Undefined without a faction. */
  plan?: OpenPlan;
  /** Changes with the list. */
  filters: string;
}

/** The second line above the table: the way to each Era. It stands before the table, so that a row that a link opens has the last word. */
export function EraLine({ isThere, eras, plan, filters }: EraLineProps) {
  const { params, addressWith, place: placeOfAddress } = useAddress();
  // Until the technologies come, the one in the address counts.
  const hasFaction = isThere ? plan !== undefined : params.has("faction");

  // At the start, after Back, and when a filter has changed the list.
  useEffect(() => {
    if (isThere) showPlace(placeOfAddress.slice(1));
  }, [isThere, filters, placeOfAddress]);

  const goTo = (place: string) => {
    // Also when the address has this place already.
    showPlace(place);
    document.getElementById(place)?.focus({ preventScroll: true });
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
      {plan ? <Link to={addressWith({ view: "plan" })}>{planInWords(plan)}</Link> : hasFaction && <i className={styles.coming} />}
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

function planInWords({ has, eras, total }: OpenPlan): string {
  const next = nextEra(has, eras);
  return next ? `In this plan: ${next.missing} more until Era ${next.era}` : `In this plan: ${total.technologies} technologies, all Eras open`;
}
