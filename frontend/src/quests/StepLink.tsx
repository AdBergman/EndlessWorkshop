import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import type { QuestStop } from "@/game/questTypes";

interface StepLinkProps {
  stop: QuestStop;
  id?: string;
  className?: string;
  "aria-current"?: "page";
  children: ReactNode;
}

/** Leads to a quest, and tells its page the name and the place, so that they are there before the rest. */
export function StepLink({ stop: { quest, place }, children, ...rest }: StepLinkProps) {
  return (
    <Link to={addressOf(quest) ?? ""} state={{ quest, place } satisfies QuestStop} {...rest}>
      {children}
    </Link>
  );
}
