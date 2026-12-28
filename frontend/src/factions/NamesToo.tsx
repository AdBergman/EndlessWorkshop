import { Names } from "@/game/Names";
import type { Ref } from "@/game/types";

/** Links, and then the names that have no page. */
export const NamesToo = ({ things, names }: { things: Ref[]; names: string[] }) => (
  <>
    <Names things={things} />
    {things.length > 0 && names.length > 0 && ", "}
    {names.join(", ")}
  </>
);
