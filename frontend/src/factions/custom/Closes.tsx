import { Fragment } from "react";
import type { TraitForSale } from "@/game/factionTypes";
import { ThingLink } from "@/game/ThingLink";
import { allOf } from "@/game/words";
import { the } from "./words";

/** What a faction with the trait can never have. */
export const Closes = ({ closes }: Pick<TraitForSale, "closes">) => (
  <p>
    Not available for the whole game:{" "}
    {closes.map(({ thing, onlyFor }, index) => (
      <Fragment key={thing.key}>
        {index > 0 && ", "}
        <ThingLink thing={thing} />
        {onlyFor.length > 0 && ` (only ${allOf(onlyFor.map(the))} have it)`}
      </Fragment>
    ))}
  </p>
);
