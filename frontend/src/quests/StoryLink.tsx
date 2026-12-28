import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Ref } from "@/game/types";
import { storyAddress, type StoryState } from "./addresses";

interface StoryLinkProps {
  faction: Ref;
  quest?: Ref;
  className?: string;
  "aria-current"?: "true";
  children: ReactNode;
}

/** Leads to the map of a story, and tells its page whose it is, so that its title is there before the rest. */
export function StoryLink({ faction, quest, children, ...rest }: StoryLinkProps) {
  return (
    <Link to={storyAddress(faction, quest)} state={{ faction } satisfies StoryState} {...rest}>
      {children}
    </Link>
  );
}
