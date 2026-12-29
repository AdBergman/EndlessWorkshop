import { useEffect } from "react";
import { isTyping } from "@/parts/isTyping";
import { takeBack } from "./takeBack";
import type { Plans } from "./usePlans";

/**
 * Says to a screen reader what the last action has done to the plan, and takes it back with Ctrl+Z. It is always there, because only then a
 * change of it is heard. Who sees the page sees it at the button that was pressed, or in the PlanMessage.
 */
export function PlanStatus({ plans }: { plans: Plans }) {
  const { done } = plans;
  useEffect(() => {
    if (!done?.canUndo) return;
    const onKey = (event: KeyboardEvent) => {
      // A text has an undo of its own. A choice has none, and the keyboard is there after a plan is deleted.
      if (isTyping(event) && !(event.target instanceof HTMLSelectElement)) return;
      if (event.key.toLowerCase() !== "z" || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
      event.preventDefault();
      takeBack(plans);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [done, plans]);

  return (
    <div role="status" className="heard">
      {done?.words}
    </div>
  );
}
