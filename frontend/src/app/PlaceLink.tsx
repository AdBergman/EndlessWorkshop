import type { AriaAttributes, ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { showPlace } from "./place";

interface PlaceLinkProps {
  id: string;
  "aria-current"?: AriaAttributes["aria-current"];
  className?: string;
  children: ReactNode;
}

/** Leads to a place on the same page, and leaves alone what is chosen there. */
export function PlaceLink({ id, children, ...rest }: PlaceLinkProps) {
  // The page itself goes to a new place of the address. Only the one that is there already needs a push.
  const { search, hash } = useLocation();
  return (
    <Link to={{ search, hash: id }} onClick={() => hash === `#${id}` && showPlace(id)} {...rest}>
      {children}
    </Link>
  );
}
