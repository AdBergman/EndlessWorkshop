import { createContext } from "react";

/** Nobody sees the title of a cell's column: it stands in the cell of another one, or on a phone, where a text has a title that is only heard. */
export const TitleIsUnseen = createContext(false);
