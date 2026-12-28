import { Fragment } from "react";
import { ThingLink } from "./ThingLink";
import type { Ref } from "./types";

/** Links in a row, with commas between them. */
export function Names({ things, between = ", " }: { things: Ref[]; between?: string }) {
  return things.map((thing, index) => (
    <Fragment key={thing.key}>
      {index > 0 && between}
      <ThingLink thing={thing} />
    </Fragment>
  ));
}
