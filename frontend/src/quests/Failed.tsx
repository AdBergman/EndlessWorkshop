import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface FailedProps {
  /** What was asked for: "quest". */
  of: string;
  status?: number;
  tryAgain: () => void;
  /** Where all of them are. */
  all?: ReactNode;
}

/** What stands on the page of a quest, a story or an event that does not come. */
export const Failed = ({ of, status, tryAgain, all = <Link to="/quests">All quests</Link> }: FailedProps) =>
  status === 404 ? (
    <p role="alert">
      No {of} has this address. {all}
    </p>
  ) : (
    <p role="alert">
      The {of} could not be loaded. <button onClick={tryAgain}>Try again</button>
    </p>
  );
