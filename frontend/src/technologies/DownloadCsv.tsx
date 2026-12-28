import { useState } from "react";
import { useAddress } from "@/app/useAddress";
import type { WorkedOut } from "@/game/plan/plan";
import type { MajorFaction } from "@/game/types";
import { readList, type PlanList } from "./planLists";

interface DownloadCsvProps {
  plan: WorkedOut;
  factions: MajorFaction[];
  className?: string;
}

/** Saves the list on the screen as a file for a spreadsheet. */
export function DownloadCsv({ plan, factions, className }: DownloadCsvProps) {
  const list = readList(useAddress().params);
  const [failed, setFailed] = useState<PlanList>();
  const download = async () => {
    setFailed(undefined);
    try {
      // Loaded at the press: most visitors never save a file.
      const { fileOf } = await import("./planCsv");
      const { name, text } = await fileOf(list, plan, factions.find(({ key }) => key === plan.faction.key));
      saveAs(name, text);
    } catch (error) {
      console.error(error);
      setFailed(list);
    }
  };
  return (
    <span>
      <button className={className} onClick={download}>
        Download CSV
      </button>
      <span role="status">{failed === list && " The file could not be made, because its values could not be loaded."}</span>
    </span>
  );
}

function saveAs(name: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  link.download = name;
  link.click();
  // Not at once: the browser is still reading it.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
