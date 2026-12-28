import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import type { QuestStop } from "@/game/questTypes";
import { bookAddress, isBook, type QuestState } from "./addresses";

/** In a list that scrolls by itself, the one that is open comes into view. */
const show = (link: HTMLAnchorElement | null) => link?.scrollIntoView?.({ block: "nearest" });

interface StepLinkProps {
  stop: QuestStop;
  id?: string;
  className?: string;
  "aria-current"?: "page";
  /** The name of a row, which opens it: see RowButton. */
  "data-opens"?: true;
  children: ReactNode;
}

/**
 * Leads to a quest or an event, and tells its page the name and the place, so that they are there before the rest. Who reads the
 * dialogue goes on reading.
 */
export function StepLink({ stop: { quest, place }, children, ...rest }: StepLinkProps) {
  const [params] = useSearchParams();
  return (
    <Link
      ref={rest["aria-current"] && show}
      to={isBook(params) ? bookAddress(quest) : (addressOf(quest) ?? "")}
      state={{ quest, place } satisfies QuestState}
      {...rest}
    >
      {children}
    </Link>
  );
}
