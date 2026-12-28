import { useEffect, useState } from "react";
import { useExtra } from "@/game/load";
import type { Approval } from "@/game/types";

let code: typeof import("./ApprovalParts") | undefined;

/**
 * The answer about Approval with the text that shows it, the longest of its kind. The list does not wait for them. They come
 * together, so that the list below moves once and not twice. Undefined until then, when one of them has failed, and when nobody
 * wants them.
 */
export function useApproval(isWanted: boolean) {
  const answer = useExtra<Approval>(isWanted ? "/approval" : undefined);
  const [text, setText] = useState(code);
  useEffect(() => {
    if (isWanted && !code) void import("./ApprovalParts").then((loaded) => setText((code = loaded)), () => undefined);
  }, [isWanted]);
  return answer && text && { ...answer, Text: text.ApprovalParts };
}

export type ApprovalWithText = NonNullable<ReturnType<typeof useApproval>>;
