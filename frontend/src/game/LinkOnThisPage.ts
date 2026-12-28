import { createContext, type ReactNode } from "react";
import type { Ref } from "./types";

/** A page that shows some things itself draws the links to them. Undefined: the link leads where it leads everywhere. */
export const LinkOnThisPage = createContext<(thing: Ref, words: ReactNode) => ReactNode>(() => undefined);
