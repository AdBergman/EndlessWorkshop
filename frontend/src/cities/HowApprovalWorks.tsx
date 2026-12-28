import { useState } from "react";
import { flushSync } from "react-dom";
import { useAddress } from "@/app/useAddress";
import { HowItWorks } from "@/parts/HowItWorks";
import { countPlace } from "@/parts/thenToCount";
import type { ApprovalPartsProps } from "./ApprovalParts";
import type { ApprovalWithText } from "./useApproval";

interface HowApprovalWorksProps extends Omit<ApprovalPartsProps, "approval" | "onWhatRaisesIt"> {
  /** Undefined while it is on the way. */
  approval?: ApprovalWithText;
  /** The list below has what raises it. */
  isAskedFor: boolean;
}

/** What go() leaves for the list: then it stands right under the filters. */
const toTheList = "list";

/** "Why is my Approval falling?" Whoever asks what helps with it reads this first. */
export function HowApprovalWorks({ approval, isAskedFor, ...cities }: HowApprovalWorksProps) {
  const { go, stepState } = useAddress();
  const [timesLeft, setTimesLeft] = useState(0);
  const startsOpen = isAskedFor && stepState !== toTheList;
  const showWhatRaisesIt = () => {
    flushSync(() => {
      // Also closes what the reader has opened, or the list would stand below the window.
      setTimesLeft(timesLeft + 1);
      go({ view: null, open: null, helps: "approval" }, toTheList);
    });
    document.getElementById(countPlace.id)?.focus();
  };
  return (
    <HowItWorks
      key={`${startsOpen} ${timesLeft}`}
      sentence={approval && approval.start !== null && `Every City starts with ${approval.start} Approval`}
      title="How Approval works"
      startsOpen={startsOpen}
    >
      {approval && <approval.Text approval={approval} onWhatRaisesIt={showWhatRaisesIt} {...cities} />}
    </HowItWorks>
  );
}
