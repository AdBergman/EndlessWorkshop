import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import type { QuestStop } from "@/game/questTypes";
import { showInList } from "@/parts/showInList";
import { bookAddress, isBook, type QuestState } from "./addresses";

/** The one that is open comes into view in its list, and the page beside the list stays where it is. On a phone the list lies over the page. */
const show = (link: HTMLAnchorElement | null) =>
  link?.closest("dialog") ? link.scrollIntoView?.({ block: "nearest" }) : showInList(link);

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
