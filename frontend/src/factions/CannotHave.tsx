import type { MajorFactionAnswer } from "@/game/factionTypes";
import { Names } from "@/game/Names";
import type { Ref } from "@/game/types";
import { Rows } from "./Rows";

/** What most factions can have and this one cannot. */
export function CannotHave({ cannotHave: { technologies, buildings, openedByPeoples } }: { cannotHave: MajorFactionAnswer["cannotHave"] }) {
  const row = (title: string, things: Ref[]) => (things.length > 0 ? [{ title, content: <Names things={things} /> }] : []);
  const rows = [
    ...row("Technologies", technologies),
    ...row("Buildings", buildings),
    ...row(`${openedByPeoples.length} unlocked by other Populations`, openedByPeoples),
  ];
  return rows.length > 0 ? <Rows rows={rows} /> : <p>–</p>;
}
