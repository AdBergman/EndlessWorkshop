import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import type { QuestStop } from "@/game/questTypes";
import { bookAddress, isBook, type QuestState } from "./addresses";

interface StepLinkProps {
  stop: QuestStop;
  id?: string;
  className?: string;
  "aria-current"?: "page";
  children: ReactNode;
}

/**
 * Leads to a quest, and tells its page the name and the place, so that they are there before the rest. Who reads the
 * dialogue goes on reading.
 */
export function StepLink({ stop: { quest, place }, children, ...rest }: StepLinkProps) {
  const [params] = useSearchParams();
  return (
    <Link to={isBook(params) ? bookAddress(quest) : (addressOf(quest) ?? "")} state={{ quest, place } satisfies QuestState} {...rest}>
      {children}
    </Link>
  );
}
