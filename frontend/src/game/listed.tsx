import { Fragment, type ReactNode } from "react";

/** "Cavalry, Flying and Swarm", of things that are more than words. */
export const listed = (things: ReactNode[]): ReactNode =>
  things.map((thing, index) => (
    <Fragment key={index}>
      {index > 0 && (index === things.length - 1 ? " and " : ", ")}
      {thing}
    </Fragment>
  ));
