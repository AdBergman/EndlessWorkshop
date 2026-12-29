import { createContext } from "react";

/** For the details of something that has no row in the table: nothing above them says its name, or what the columns say of the others. */
export const StandsAlone = createContext(false);

/**
 * The columns, by their ids, that the row above the details has at the moment: a narrow table and a phone leave some out. What the row says,
 * the details do not say again. None for details that stand alone.
 */
export const RowSays = createContext<ReadonlySet<string>>(new Set());
