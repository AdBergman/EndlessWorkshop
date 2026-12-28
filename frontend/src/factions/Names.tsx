import { Fragment } from "react";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";

/** Links with commas between them. */
export function Names({ things }: { things: Ref[] }) {
  return things.map((thing, index) => (
    <Fragment key={thing.key}>
      {index > 0 && ", "}
      <ThingLink thing={thing} />
    </Fragment>
  ));
}
