import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { arriveAt } from "./eraPlace";

interface EraLinkProps {
  /** Of the group in the table: "era-2". */
  place: string;
  /** What a screen reader says, where the words alone say too little. */
  label?: string;
  children: ReactNode;
}

/** The way to the rows of an Era, whose heading stays in view while they go by. */
export function EraLink({ place, label, children }: EraLinkProps) {
  const { addressWith, place: placeOfAddress } = useAddress();
  return (
    <Link to={addressWith({}, `#${place}`)} aria-label={label} onClick={() => arriveAt(place, placeOfAddress)}>
      {children}
    </Link>
  );
}
