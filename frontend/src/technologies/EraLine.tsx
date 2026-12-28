import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { erasToChoose, placeOfEra } from "@/game/eras";
import { showPlace } from "./eraPlace";
import styles from "./EraLine.module.css";

interface EraLineProps {
  /** The technologies have come. */
  isThere: boolean;
  hasFaction: boolean;
  /** Changes with the list. */
  filters: string;
}

/** The second line above the table: the way to each Era. It stands before the table, so that a row that a link opens has the last word. */
export function EraLine({ isThere, hasFaction, filters }: EraLineProps) {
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
      {isThere && !hasFaction && <span>Choose a faction to plan</span>}
      <small>List prices, at Normal speed, before discounts</small>
    </div>
  );
}
