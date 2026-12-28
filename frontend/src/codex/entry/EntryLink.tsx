import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { entryAddress } from "@/app/addresses";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import type { Ref } from "@/game/types";

/** A link in an entry to another one, which then says where one came from. */
export function EntryLink({ thing, children }: { thing: Ref; children: ReactNode }) {
  const from = useWhereFrom();
  return (
    <Link to={entryAddress(thing)} state={{ thing, from } satisfies StepToThing}>
      {children}
    </Link>
  );
}
