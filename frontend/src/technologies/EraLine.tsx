import { useEffect, type ComponentProps } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { erasToChoose, placeOfEra } from "@/game/eras";
import { nextEra } from "@/game/plan/plan";
import type { OpenPlan } from "@/game/plan/usePlans";
import { Fold, Part } from "@/parts/HowItWorks";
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
  const { addressWith, place: placeOfAddress } = useAddress();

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
      <MyAmount eras={eras} />
      {isThere && (plan ? <Link to={addressWith({ view: "plan" })}>{planInWords(plan)}</Link> : <span>Choose a faction to plan</span>)}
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

function planInWords({ has, eras, total }: OpenPlan): string {
  const next = nextEra(has, eras);
  return next ? `In this plan: ${next.missing} more until Era ${next.era}` : `In this plan: ${total.technologies} technologies, all Eras open`;
}
